require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initDb } = require('./db');
const { syncLiveScores } = require('./sync');

const authRoutes = require('./routes/auth');
const matchesRoutes = require('./routes/matches');
const predictionsRoutes = require('./routes/predictions');
const leaderboardRoutes = require('./routes/leaderboard');
const adminRoutes = require('./routes/admin');
const syncRoutes = require('./routes/sync');

const app = express();
const PORT = process.env.PORT || 3001;

const CORS_ORIGINS = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',').map((s) => s.trim());

app.use(cors({
  origin: (origin, cb) => {
    if (!origin || CORS_ORIGINS.includes(origin) || CORS_ORIGINS.includes('*')) {
      cb(null, true);
    } else {
      cb(new Error(`CORS: ${origin} not allowed`));
    }
  },
  credentials: true,
}));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/matches', matchesRoutes);
app.use('/api/predictions', predictionsRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/sync', syncRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'World Cup 2026 API running' });
});

// Initialize DB and start server
initDb();

app.listen(PORT, async () => {
  console.log(`World Cup 2026 backend running on http://localhost:${PORT}`);
  await autoInit();
  startLivePolling();
});

async function autoInit() {
  const { getDb } = require('./db');
  const bcrypt = require('bcryptjs');
  const db = getDb();

  // Create admin if not exists
  const adminExists = db.prepare('SELECT id FROM users WHERE is_admin = 1').get();
  if (!adminExists) {
    const password = process.env.ADMIN_PASSWORD || 'admin123';
    const hash = bcrypt.hashSync(password, 10);
    db.prepare('INSERT INTO users (username, email, password_hash, is_admin) VALUES (?, ?, ?, 1)')
      .run('admin', process.env.ADMIN_EMAIL || 'admin@wc2026.com', hash);
    console.log('[init] Admin user created');
  }

  // Auto-seed from API if DB is empty
  const teamCount = db.prepare('SELECT COUNT(*) as c FROM teams').get().c;
  if (teamCount === 0) {
    const apiKey = process.env.FOOTBALL_API_KEY;
    if (apiKey && apiKey !== 'your_api_key_here') {
      console.log('[init] Empty DB — seeding from football-data.org...');
      try {
        const { seedFromApi } = require('./reseed');
        await seedFromApi();
        console.log('[init] Seed complete');
      } catch (e) {
        console.error('[init] Seed failed:', e.message);
      }
    } else {
      console.log('[init] DB empty — set FOOTBALL_API_KEY and run reseed manually');
    }
  }
}

// Poll live scores every 60s (only runs when API key is configured)
function startLivePolling() {
  const apiKey = process.env.FOOTBALL_API_KEY;
  if (!apiKey || apiKey === 'your_api_key_here') {
    console.log('[sync] Live polling paused — set FOOTBALL_API_KEY in .env to enable');
    return;
  }
  console.log('[sync] Live polling started (every 60s)');
  setInterval(async () => {
    try {
      const result = await syncLiveScores();
      if (result.updated > 0) {
        console.log(`[sync] Live: อัปเดต ${result.updated} แมตช์`);
      }
    } catch (e) {
      console.error('[sync] Live poll error:', e.message);
    }
  }, 60 * 1000);
}
