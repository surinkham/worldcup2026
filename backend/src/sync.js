const { getDb } = require('./db');
const {
  getCompetitionMatches,
  getCompetitionTeams,
  mapStage,
  mapStatus,
  normalizeTeamName,
  parseGroupName,
} = require('./footballApi');

const COMPETITION_CODE = () => process.env.COMPETITION_CODE || 'WC';

function calculatePoints(homeScore, awayScore, homePred, awayPred) {
  if (homeScore === homePred && awayScore === awayPred) return 5;
  const actualOutcome = Math.sign(homeScore - awayScore);
  const predOutcome = Math.sign(homePred - awayPred);
  if (actualOutcome === predOutcome) return 2;
  return 0;
}

function logSync(type, status, message, recordsUpdated = 0) {
  try {
    const db = getDb();
    db.prepare(`
      INSERT INTO sync_log (type, status, message, records_updated)
      VALUES (?, ?, ?, ?)
    `).run(type, status, message, recordsUpdated);
  } catch (e) {
    console.error('sync_log write error:', e.message);
  }
}

function updateMatchPredictions(db, matchId, homeScore, awayScore) {
  const preds = db.prepare('SELECT * FROM predictions WHERE match_id = ?').all(matchId);
  const updatePts = db.prepare('UPDATE predictions SET points = ? WHERE id = ?');
  for (const p of preds) {
    const pts = calculatePoints(homeScore, awayScore, p.home_score_pred, p.away_score_pred);
    updatePts.run(pts, p.id);
  }
  return preds.length;
}

// Sync all fixtures + teams info
async function syncFixtures() {
  const db = getDb();
  let updatedCount = 0;
  let newCount = 0;

  const data = await getCompetitionMatches(COMPETITION_CODE());
  const apiMatches = data.matches || [];

  const getTeamByName = db.prepare('SELECT id FROM teams WHERE LOWER(name) = LOWER(?)');
  const getMatchByExtId = db.prepare('SELECT id, status, home_score, away_score FROM matches WHERE external_id = ?');
  const insertMatch = db.prepare(`
    INSERT INTO matches (external_id, stage, group_name, home_team_id, away_team_id,
      match_date, venue, home_score, away_score, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const updateMatch = db.prepare(`
    UPDATE matches SET stage=?, group_name=?, match_date=?, venue=?,
      home_score=?, away_score=?, status=?
    WHERE external_id=?
  `);

  const syncTx = db.transaction(() => {
    for (const m of apiMatches) {
      const homeName = normalizeTeamName(m.homeTeam?.name || '');
      const awayName = normalizeTeamName(m.awayTeam?.name || '');

      const homeTeam = getTeamByName.get(homeName);
      const awayTeam = getTeamByName.get(awayName);

      if (!homeTeam || !awayTeam) continue;

      const stage = mapStage(m.stage);
      const status = mapStatus(m.status);
      const groupName = parseGroupName(m.group);
      const matchDate = m.utcDate ? m.utcDate.substring(0, 10) : null;
      const venue = m.venue || null;
      const homeScore = m.score?.fullTime?.home ?? null;
      const awayScore = m.score?.fullTime?.away ?? null;
      const externalId = String(m.id);

      const existing = getMatchByExtId.get(externalId);

      if (!existing) {
        insertMatch.run(externalId, stage, groupName, homeTeam.id, awayTeam.id,
          matchDate, venue, homeScore, awayScore, status);
        newCount++;
      } else {
        updateMatch.run(stage, groupName, matchDate, venue, homeScore, awayScore, status, externalId);
        // Recalculate points if match just finished
        if (status === 'finished' && existing.status !== 'finished' &&
            homeScore !== null && awayScore !== null) {
          updateMatchPredictions(db, existing.id, homeScore, awayScore);
        }
        updatedCount++;
      }
    }
  });

  syncTx();

  const msg = `sync fixtures: ${newCount} ใหม่, ${updatedCount} อัปเดต จาก ${apiMatches.length} แมตช์`;
  logSync('fixtures', 'success', msg, newCount + updatedCount);
  return { new: newCount, updated: updatedCount, total: apiMatches.length };
}

// Sync only live/today matches (lightweight, for polling)
async function syncLiveScores() {
  const db = getDb();
  let updatedCount = 0;

  const data = await getCompetitionMatches(COMPETITION_CODE());
  const apiMatches = data.matches || [];

  // Only process matches that are live, paused, or just finished
  const relevant = apiMatches.filter((m) =>
    ['IN_PLAY', 'PAUSED', 'FINISHED'].includes(m.status)
  );

  if (relevant.length === 0) {
    logSync('live', 'success', 'ไม่มีแมตช์ live ในขณะนี้', 0);
    return { updated: 0 };
  }

  const getMatchByExtId = db.prepare('SELECT id, status, home_score, away_score FROM matches WHERE external_id = ?');
  const updateMatch = db.prepare(`
    UPDATE matches SET home_score = ?, away_score = ?, status = ?
    WHERE external_id = ?
  `);

  const syncTx = db.transaction(() => {
    for (const m of relevant) {
      const externalId = String(m.id);
      const existing = getMatchByExtId.get(externalId);
      if (!existing) continue;

      const newStatus = mapStatus(m.status);
      const homeScore = m.score?.fullTime?.home ?? null;
      const awayScore = m.score?.fullTime?.away ?? null;

      updateMatch.run(homeScore, awayScore, newStatus, externalId);

      // Calculate points when match finishes
      if (newStatus === 'finished' && existing.status !== 'finished' &&
          homeScore !== null && awayScore !== null) {
        updateMatchPredictions(db, existing.id, homeScore, awayScore);
      }

      updatedCount++;
    }
  });

  syncTx();

  const msg = `sync live: อัปเดต ${updatedCount} แมตช์`;
  logSync('live', 'success', msg, updatedCount);
  return { updated: updatedCount };
}

// Sync team info (update flags/names from API teams endpoint)
async function syncTeams() {
  const db = getDb();
  let updatedCount = 0;

  const data = await getCompetitionTeams(COMPETITION_CODE());
  const apiTeams = data.teams || [];

  const getTeamByName = db.prepare('SELECT id FROM teams WHERE LOWER(name) = LOWER(?)');
  const updateTeam = db.prepare('UPDATE teams SET external_id = ? WHERE id = ?');

  for (const t of apiTeams) {
    const normalizedName = normalizeTeamName(t.name || '');
    const team = getTeamByName.get(normalizedName);
    if (team) {
      updateTeam.run(String(t.id), team.id);
      updatedCount++;
    }
  }

  const msg = `sync teams: จับคู่ ${updatedCount}/${apiTeams.length} ทีม`;
  logSync('teams', 'success', msg, updatedCount);
  return { matched: updatedCount, total: apiTeams.length };
}

function getLastSyncLog(type) {
  const db = getDb();
  return db.prepare(`
    SELECT * FROM sync_log WHERE type = ? ORDER BY synced_at DESC LIMIT 1
  `).get(type);
}

module.exports = { syncFixtures, syncLiveScores, syncTeams, getLastSyncLog };
