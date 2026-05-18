/**
 * Re-seed database from football-data.org API
 * Usage: node src/reseed.js
 */
require('dotenv').config();
const Database = require('better-sqlite3');
const path = require('path');
const { getCompetitionMatches, mapStage, mapStatus, parseGroupName } = require('./footballApi');

const DB_PATH = path.join(__dirname, '..', 'worldcup.db');

const FLAG_MAP = {
  'Algeria': '🇩🇿',
  'Argentina': '🇦🇷',
  'Australia': '🇦🇺',
  'Austria': '🇦🇹',
  'Belgium': '🇧🇪',
  'Bosnia-Herzegovina': '🇧🇦',
  'Brazil': '🇧🇷',
  'Canada': '🇨🇦',
  'Cape Verde Islands': '🇨🇻',
  'Colombia': '🇨🇴',
  'Congo DR': '🇨🇩',
  'Croatia': '🇭🇷',
  'Curaçao': '🇨🇼',
  'Czechia': '🇨🇿',
  'Ecuador': '🇪🇨',
  'Egypt': '🇪🇬',
  'England': '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  'France': '🇫🇷',
  'Germany': '🇩🇪',
  'Ghana': '🇬🇭',
  'Haiti': '🇭🇹',
  'Iran': '🇮🇷',
  'Iraq': '🇮🇶',
  'Ivory Coast': '🇨🇮',
  'Japan': '🇯🇵',
  'Jordan': '🇯🇴',
  'Mexico': '🇲🇽',
  'Morocco': '🇲🇦',
  'Netherlands': '🇳🇱',
  'New Zealand': '🇳🇿',
  'Norway': '🇳🇴',
  'Panama': '🇵🇦',
  'Paraguay': '🇵🇾',
  'Portugal': '🇵🇹',
  'Qatar': '🇶🇦',
  'Saudi Arabia': '🇸🇦',
  'Scotland': '🏴󠁧󠁢󠁳󠁣󠁴󠁿',
  'Senegal': '🇸🇳',
  'South Africa': '🇿🇦',
  'South Korea': '🇰🇷',
  'Spain': '🇪🇸',
  'Sweden': '🇸🇪',
  'Switzerland': '🇨🇭',
  'Tunisia': '🇹🇳',
  'Turkey': '🇹🇷',
  'United States': '🇺🇸',
  'Uruguay': '🇺🇾',
  'Uzbekistan': '🇺🇿',
};

const CONFEDERATION_MAP = {
  'Mexico': 'CONCACAF', 'United States': 'CONCACAF', 'Canada': 'CONCACAF',
  'Panama': 'CONCACAF', 'Haiti': 'CONCACAF', 'Curaçao': 'CONCACAF',
  'Argentina': 'CONMEBOL', 'Brazil': 'CONMEBOL', 'Colombia': 'CONMEBOL',
  'Ecuador': 'CONMEBOL', 'Paraguay': 'CONMEBOL', 'Uruguay': 'CONMEBOL',
  'Germany': 'UEFA', 'France': 'UEFA', 'Spain': 'UEFA', 'England': 'UEFA',
  'Portugal': 'UEFA', 'Netherlands': 'UEFA', 'Belgium': 'UEFA', 'Croatia': 'UEFA',
  'Switzerland': 'UEFA', 'Austria': 'UEFA', 'Norway': 'UEFA', 'Sweden': 'UEFA',
  'Czechia': 'UEFA', 'Scotland': 'UEFA', 'Bosnia-Herzegovina': 'UEFA',
  'Turkey': 'UEFA',
  'Japan': 'AFC', 'South Korea': 'AFC', 'Iran': 'AFC', 'Australia': 'AFC',
  'Saudi Arabia': 'AFC', 'Qatar': 'AFC', 'Iraq': 'AFC', 'Jordan': 'AFC',
  'Uzbekistan': 'AFC',
  'Morocco': 'CAF', 'Senegal': 'CAF', 'Ghana': 'CAF', 'Egypt': 'CAF',
  'Ivory Coast': 'CAF', 'Algeria': 'CAF', 'Tunisia': 'CAF', 'Congo DR': 'CAF',
  'South Africa': 'CAF', 'Cape Verde Islands': 'CAF',
  'New Zealand': 'OFC',
};

async function seedFromApi() {
  console.log('Fetching WC2026 fixtures from football-data.org...');
  const data = await getCompetitionMatches('WC');
  const apiMatches = data.matches || [];
  console.log(`Got ${apiMatches.length} matches`);

  // Extract unique teams from group stage
  const teamsMap = new Map(); // name → { name, group }
  for (const m of apiMatches) {
    if (m.stage !== 'GROUP_STAGE') continue;
    const group = parseGroupName(m.group);
    if (m.homeTeam?.name) teamsMap.set(m.homeTeam.name, { name: m.homeTeam.name, externalId: String(m.homeTeam.id), group });
    if (m.awayTeam?.name) teamsMap.set(m.awayTeam.name, { name: m.awayTeam.name, externalId: String(m.awayTeam.id), group });
  }
  console.log(`Found ${teamsMap.size} teams`);

  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // Clear existing data (preserve users + predictions)
  console.log('Clearing old matches and teams...');
  db.exec('DELETE FROM predictions');
  db.exec('DELETE FROM matches');
  db.exec('DELETE FROM teams');

  // Insert teams
  const insertTeam = db.prepare(
    'INSERT INTO teams (external_id, name, flag, group_name, confederation) VALUES (?, ?, ?, ?, ?)'
  );
  const teamIdMap = new Map(); // API name → local id

  for (const [name, info] of teamsMap) {
    const flag = FLAG_MAP[name] || '🏳️';
    const confederation = CONFEDERATION_MAP[name] || 'FIFA';
    const result = insertTeam.run(info.externalId, name, flag, info.group, confederation);
    teamIdMap.set(name, result.lastInsertRowid);
  }
  console.log(`Inserted ${teamsMap.size} teams`);

  // Insert matches
  const insertMatch = db.prepare(`
    INSERT INTO matches (external_id, stage, group_name, home_team_id, away_team_id,
      match_date, venue, home_score, away_score, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  let matchCount = 0;
  for (const m of apiMatches) {
    const stage = mapStage(m.stage);
    const status = mapStatus(m.status);
    const group = parseGroupName(m.group);
    const matchDate = m.utcDate ? m.utcDate.substring(0, 10) : null;
    const matchTime = m.utcDate ? m.utcDate.substring(0, 16).replace('T', ' ') : null;
    const venue = m.venue || null;
    const homeScore = m.score?.fullTime?.home ?? null;
    const awayScore = m.score?.fullTime?.away ?? null;
    const externalId = String(m.id);

    const homeId = m.homeTeam?.name ? teamIdMap.get(m.homeTeam.name) ?? null : null;
    const awayId = m.awayTeam?.name ? teamIdMap.get(m.awayTeam.name) ?? null : null;

    insertMatch.run(externalId, stage, group, homeId, awayId,
      matchTime || matchDate, venue, homeScore, awayScore, status);
    matchCount++;
  }
  console.log(`Inserted ${matchCount} matches`);
  console.log('\nDone! Re-seed complete.');
  db.close();
}

module.exports = { seedFromApi };

// Run directly: node src/reseed.js
if (require.main === module) {
  seedFromApi().catch((e) => { console.error('Error:', e.message); process.exit(1); });
}
