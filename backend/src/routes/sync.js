const express = require('express');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const { syncFixtures, syncLiveScores, syncTeams, getLastSyncLog } = require('../sync');

const router = express.Router();
router.use(authMiddleware);
router.use(adminMiddleware);

// GET /api/sync/status — last sync times
router.get('/status', (req, res) => {
  res.json({
    fixtures: getLastSyncLog('fixtures'),
    live: getLastSyncLog('live'),
    teams: getLastSyncLog('teams'),
  });
});

// POST /api/sync/fixtures — full fixture sync
router.post('/fixtures', async (req, res) => {
  try {
    const result = await syncFixtures();
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// POST /api/sync/live — quick live score sync
router.post('/live', async (req, res) => {
  try {
    const result = await syncLiveScores();
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// POST /api/sync/teams — sync team metadata
router.post('/teams', async (req, res) => {
  try {
    const result = await syncTeams();
    res.json({ ok: true, ...result });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

module.exports = router;
