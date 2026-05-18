const express = require('express');
const { getDb } = require('../db');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// All prediction routes require auth
router.use(authMiddleware);

// GET /api/predictions — current user's predictions
router.get('/', (req, res) => {
  const db = getDb();
  const predictions = db.prepare(`
    SELECT
      p.id,
      p.match_id,
      p.home_score_pred,
      p.away_score_pred,
      p.points,
      p.created_at,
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
    FROM predictions p
    JOIN matches m ON p.match_id = m.id
    LEFT JOIN teams ht ON m.home_team_id = ht.id
    LEFT JOIN teams at ON m.away_team_id = at.id
    WHERE p.user_id = ?
    ORDER BY m.match_date, m.id
  `).all(req.user.id);

  return res.json(predictions);
});

// POST /api/predictions — upsert a prediction
router.post('/', (req, res) => {
  const { match_id, home_score_pred, away_score_pred } = req.body;

  if (match_id == null || home_score_pred == null || away_score_pred == null) {
    return res.status(400).json({ error: 'match_id, home_score_pred, and away_score_pred are required' });
  }

  if (home_score_pred < 0 || away_score_pred < 0) {
    return res.status(400).json({ error: 'Scores must be non-negative' });
  }

  const db = getDb();

  // Check match exists and is still schedulable
  const match = db.prepare('SELECT id, status FROM matches WHERE id = ?').get(match_id);
  if (!match) {
    return res.status(404).json({ error: 'Match not found' });
  }
  if (match.status !== 'scheduled') {
    return res.status(400).json({ error: 'Cannot predict on a match that is not scheduled' });
  }

  try {
    db.prepare(`
      INSERT INTO predictions (user_id, match_id, home_score_pred, away_score_pred, points)
      VALUES (?, ?, ?, ?, 0)
      ON CONFLICT(user_id, match_id) DO UPDATE SET
        home_score_pred = excluded.home_score_pred,
        away_score_pred = excluded.away_score_pred,
        points = 0
    `).run(req.user.id, match_id, home_score_pred, away_score_pred);

    const prediction = db.prepare('SELECT * FROM predictions WHERE user_id = ? AND match_id = ?')
      .get(req.user.id, match_id);

    return res.json(prediction);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to save prediction' });
  }
});

module.exports = router;
