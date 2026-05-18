const { initDb, getDb } = require('./db');
const bcrypt = require('bcryptjs');

const groups = {
  A: [
    { name: 'USA', flag: '🇺🇸', conf: 'CONCACAF' },
    { name: 'Brazil', flag: '🇧🇷', conf: 'CONMEBOL' },
    { name: 'Morocco', flag: '🇲🇦', conf: 'CAF' },
    { name: 'New Zealand', flag: '🇳🇿', conf: 'OFC' },
  ],
  B: [
    { name: 'Mexico', flag: '🇲🇽', conf: 'CONCACAF' },
    { name: 'France', flag: '🇫🇷', conf: 'UEFA' },
    { name: 'Australia', flag: '🇦🇺', conf: 'AFC' },
    { name: 'Tunisia', flag: '🇹🇳', conf: 'CAF' },
  ],
  C: [
    { name: 'Canada', flag: '🇨🇦', conf: 'CONCACAF' },
    { name: 'England', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', conf: 'UEFA' },
    { name: 'Japan', flag: '🇯🇵', conf: 'AFC' },
    { name: 'Panama', flag: '🇵🇦', conf: 'CONCACAF' },
  ],
  D: [
    { name: 'Argentina', flag: '🇦🇷', conf: 'CONMEBOL' },
    { name: 'Spain', flag: '🇪🇸', conf: 'UEFA' },
    { name: 'South Korea', flag: '🇰🇷', conf: 'AFC' },
    { name: 'Egypt', flag: '🇪🇬', conf: 'CAF' },
  ],
  E: [
    { name: 'Germany', flag: '🇩🇪', conf: 'UEFA' },
    { name: 'Portugal', flag: '🇵🇹', conf: 'UEFA' },
    { name: 'Senegal', flag: '🇸🇳', conf: 'CAF' },
    { name: 'Honduras', flag: '🇭🇳', conf: 'CONCACAF' },
  ],
  F: [
    { name: 'Netherlands', flag: '🇳🇱', conf: 'UEFA' },
    { name: 'Belgium', flag: '🇧🇪', conf: 'UEFA' },
    { name: 'Iran', flag: '🇮🇷', conf: 'AFC' },
    { name: 'Jamaica', flag: '🇯🇲', conf: 'CONCACAF' },
  ],
  G: [
    { name: 'Italy', flag: '🇮🇹', conf: 'UEFA' },
    { name: 'Uruguay', flag: '🇺🇾', conf: 'CONMEBOL' },
    { name: 'Nigeria', flag: '🇳🇬', conf: 'CAF' },
    { name: 'Vietnam', flag: '🇻🇳', conf: 'AFC' },
  ],
  H: [
    { name: 'Switzerland', flag: '🇨🇭', conf: 'UEFA' },
    { name: 'Colombia', flag: '🇨🇴', conf: 'CONMEBOL' },
    { name: 'Saudi Arabia', flag: '🇸🇦', conf: 'AFC' },
    { name: 'Costa Rica', flag: '🇨🇷', conf: 'CONCACAF' },
  ],
  I: [
    { name: 'Denmark', flag: '🇩🇰', conf: 'UEFA' },
    { name: 'Ecuador', flag: '🇪🇨', conf: 'CONMEBOL' },
    { name: 'Ghana', flag: '🇬🇭', conf: 'CAF' },
    { name: 'Iraq', flag: '🇮🇶', conf: 'AFC' },
  ],
  J: [
    { name: 'Croatia', flag: '🇭🇷', conf: 'UEFA' },
    { name: 'Chile', flag: '🇨🇱', conf: 'CONMEBOL' },
    { name: 'Cameroon', flag: '🇨🇲', conf: 'CAF' },
    { name: 'Qatar', flag: '🇶🇦', conf: 'AFC' },
  ],
  K: [
    { name: 'Poland', flag: '🇵🇱', conf: 'UEFA' },
    { name: 'Peru', flag: '🇵🇪', conf: 'CONMEBOL' },
    { name: 'Ivory Coast', flag: '🇨🇮', conf: 'CAF' },
    { name: 'Uzbekistan', flag: '🇺🇿', conf: 'AFC' },
  ],
  L: [
    { name: 'Turkey', flag: '🇹🇷', conf: 'UEFA' },
    { name: 'Venezuela', flag: '🇻🇪', conf: 'CONMEBOL' },
    { name: 'Algeria', flag: '🇩🇿', conf: 'CAF' },
    { name: 'Indonesia', flag: '🇮🇩', conf: 'AFC' },
  ],
};

const venues = [
  'SoFi Stadium, Los Angeles',
  'MetLife Stadium, New York',
  'AT&T Stadium, Dallas',
  'Arrowhead Stadium, Kansas City',
  'Levi\'s Stadium, San Francisco',
  'Hard Rock Stadium, Miami',
  'Gillette Stadium, Boston',
  'Lincoln Financial Field, Philadelphia',
  'Lumen Field, Seattle',
  'Mercedes-Benz Stadium, Atlanta',
  'Estadio Azteca, Mexico City',
  'BC Place, Vancouver',
];

function getMatchDates() {
  // Group stage starts June 11, 2026 and runs through June 30
  const dates = [];
  const start = new Date('2026-06-11');
  for (let i = 0; i < 72; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + Math.floor(i / 8));
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

function generateGroupMatches(groupName, teams) {
  const matches = [];
  for (let i = 0; i < teams.length; i++) {
    for (let j = i + 1; j < teams.length; j++) {
      matches.push({ home: teams[i], away: teams[j] });
    }
  }
  return matches;
}

function seed() {
  initDb();
  const db = getDb();

  // Clear existing data
  db.exec(`
    DELETE FROM predictions;
    DELETE FROM matches;
    DELETE FROM teams;
    DELETE FROM users;
  `);

  console.log('Cleared existing data.');

  // Seed admin user
  const adminHash = bcrypt.hashSync('admin123', 10);
  db.prepare(`
    INSERT INTO users (username, email, password_hash, is_admin)
    VALUES (?, ?, ?, 1)
  `).run('admin', 'admin@wc2026.com', adminHash);
  console.log('Created admin user: admin / admin123');

  // Seed teams
  const teamIds = {};
  const insertTeam = db.prepare(`
    INSERT INTO teams (name, flag, group_name, confederation)
    VALUES (?, ?, ?, ?)
  `);

  for (const [groupName, teams] of Object.entries(groups)) {
    for (const team of teams) {
      const result = insertTeam.run(team.name, team.flag, groupName, team.conf);
      teamIds[team.name] = result.lastInsertRowid;
    }
  }
  console.log('Seeded 48 teams.');

  // Seed group stage matches
  const insertMatch = db.prepare(`
    INSERT INTO matches (stage, group_name, home_team_id, away_team_id, match_date, venue, status)
    VALUES (?, ?, ?, ?, ?, ?, 'scheduled')
  `);

  const dates = getMatchDates();
  let matchIndex = 0;

  for (const [groupName, teams] of Object.entries(groups)) {
    const groupMatches = generateGroupMatches(groupName, teams);
    for (const match of groupMatches) {
      const venue = venues[matchIndex % venues.length];
      const date = dates[matchIndex] || '2026-06-30';
      insertMatch.run(
        'group',
        groupName,
        teamIds[match.home.name],
        teamIds[match.away.name],
        date,
        venue
      );
      matchIndex++;
    }
  }

  console.log(`Seeded ${matchIndex} group stage matches.`);
  console.log('Seed complete!');
  process.exit(0);
}

seed();
