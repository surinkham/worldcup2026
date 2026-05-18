const express = require('express');
const { getDb } = require('../db');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);
router.use(adminMiddleware);

function calculatePoints(homeScore, awayScore, homePred, awayPred) {
  // Exact score: 5 points
  if (homeScore === homePred && awayScore === awayPred) return 5;

  // Correct outcome (win/draw): 2 points
  const actualOutcome = Math.sign(homeScore - awayScore);
  const predOutcome = Math.sign(homePred - awayPred);
  if (actualOutcome === predOutcome) return 2;

  return 0;
}

// PUT /api/admin/matches/:id/score
router.put('/matches/:id/score', (req, res) => {
  const { home_score, away_score } = req.body;

  if (home_score == null || away_score == null) {
    return res.status(400).json({ error: 'home_score and away_score are required' });
  }

  if (home_score < 0 || away_score < 0) {
    return res.status(400).json({ error: 'Scores must be non-negative' });
  }

  const db = getDb();

  const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(req.params.id);
  if (!match) {
    return res.status(404).json({ error: 'Match not found' });
  }

  // Update match result
  db.prepare(`
    UPDATE matches
    SET home_score = ?, away_score = ?, status = 'finished'
    WHERE id = ?
  `).run(home_score, away_score, req.params.id);

  // Calculate points for all predictions on this match
  const predictions = db.prepare('SELECT * FROM predictions WHERE match_id = ?').all(req.params.id);
  const updatePoints = db.prepare('UPDATE predictions SET points = ? WHERE id = ?');

  for (const pred of predictions) {
    const pts = calculatePoints(home_score, away_score, pred.home_score_pred, pred.away_score_pred);
    updatePoints.run(pts, pred.id);
  }

  return res.json({
    message: `Match updated. ${predictions.length} predictions scored.`,
    match_id: req.params.id,
    home_score,
    away_score,
    predictions_updated: predictions.length,
  });
});

// GET /api/admin/matches — all matches for admin panel
router.get('/matches', (req, res) => {
  const db = getDb();
  const rows = db.prepare(`
    SELECT
      m.id,
      m.stage,
      m.group_name,
      m.match_date,
      m.venue,
      m.home_score,
      m.away_score,
      m.status,
      ht.name AS home_team_name,
      ht.flag AS home_team_flag,
      at.name AS away_team_name,
      at.flag AS away_team_flag
    FROM matches m
    LEFT JOIN teams ht ON m.home_team_id = ht.id
    LEFT JOIN teams at ON m.away_team_id = at.id
    ORDER BY m.stage, m.group_name, m.match_date, m.id
  `).all();

  return res.json(rows);
});

module.exports = router;
