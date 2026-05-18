const express = require('express');
const { getDb } = require('../db');

const router = express.Router();

// GET /api/leaderboard
router.get('/', (req, res) => {
  const db = getDb();

  const rows = db.prepare(`
    SELECT
      u.id,
      u.username,
      COALESCE(SUM(p.points), 0) AS total_points,
      COUNT(p.id) AS predictions_count
    FROM users u
    LEFT JOIN predictions p ON u.id = p.user_id
    WHERE u.is_admin = 0
    GROUP BY u.id, u.username
    ORDER BY total_points DESC, predictions_count DESC, u.username ASC
  `).all();

  return res.json(rows);
});

module.exports = router;
