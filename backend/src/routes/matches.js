const express = require('express');
const { getDb } = require('../db');

const router = express.Router();

const MATCH_QUERY = `
  SELECT
    m.id,
    m.stage,
    m.group_name,
    m.match_date,
    m.venue,
    m.home_score,
    m.away_score,
    m.status,
    ht.id AS home_team_id,
    ht.name AS home_team_name,
    ht.flag AS home_team_flag,
    ht.confederation AS home_team_conf,
    at.id AS away_team_id,
    at.name AS away_team_name,
    at.flag AS away_team_flag,
    at.confederation AS away_team_conf
  FROM matches m
  LEFT JOIN teams ht ON m.home_team_id = ht.id
  LEFT JOIN teams at ON m.away_team_id = at.id
`;

function formatMatch(row) {
  return {
    id: row.id,
    stage: row.stage,
    group_name: row.group_name,
    match_date: row.match_date,
    venue: row.venue,
    home_score: row.home_score,
    away_score: row.away_score,
    status: row.status,
    home_team: {
      id: row.home_team_id,
      name: row.home_team_name,
      flag: row.home_team_flag,
      confederation: row.home_team_conf,
    },
    away_team: {
      id: row.away_team_id,
      name: row.away_team_name,
      flag: row.away_team_flag,
      confederation: row.away_team_conf,
    },
  };
}

// GET /api/matches
router.get('/', (req, res) => {
  const db = getDb();
  const rows = db.prepare(MATCH_QUERY + ' ORDER BY m.stage, m.group_name, m.match_date, m.id').all();
  const matches = rows.map(formatMatch);

  // Group by stage
  const grouped = {};
  for (const match of matches) {
    const stage = match.stage;
    if (!grouped[stage]) grouped[stage] = [];
    grouped[stage].push(match);
  }

  return res.json({ matches, grouped });
});

// GET /api/matches/:id
router.get('/:id', (req, res) => {
  const db = getDb();
  const row = db.prepare(MATCH_QUERY + ' WHERE m.id = ?').get(req.params.id);

  if (!row) {
    return res.status(404).json({ error: 'Match not found' });
  }

  return res.json(formatMatch(row));
});

module.exports = router;
