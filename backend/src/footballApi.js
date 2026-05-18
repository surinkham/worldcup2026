const https = require('https');

const BASE_HOST = 'api.football-data.org';

// football-data.org stage → our stage code
const STAGE_MAP = {
  GROUP_STAGE: 'group',
  LAST_16: 'r16',
  ROUND_OF_32: 'r32',
  QUARTER_FINALS: 'qf',
  SEMI_FINALS: 'sf',
  THIRD_PLACE: '3rd',
  FINAL: 'final',
};

// football-data.org status → our status
const STATUS_MAP = {
  SCHEDULED: 'scheduled',
  TIMED: 'scheduled',
  IN_PLAY: 'live',
  PAUSED: 'live',
  FINISHED: 'finished',
  POSTPONED: 'scheduled',
  CANCELLED: 'scheduled',
  SUSPENDED: 'scheduled',
};

// Team name mismatches: football-data.org name → our DB name
const TEAM_NAME_MAP = {
  'United States': 'USA',
  'Korea Republic': 'South Korea',
  'IR Iran': 'Iran',
  "Côte d'Ivoire": 'Ivory Coast',
  'Bosnia and Herzegovina': 'Bosnia',
  'Republic of Ireland': 'Ireland',
  'North Macedonia': 'N. Macedonia',
};

function fetchApi(path) {
  const apiKey = process.env.FOOTBALL_API_KEY;
  if (!apiKey || apiKey === 'your_api_key_here') {
    return Promise.reject(new Error('FOOTBALL_API_KEY ยังไม่ได้ตั้งค่าใน .env'));
  }

  return new Promise((resolve, reject) => {
    const options = {
      hostname: BASE_HOST,
      path: `/v4${path}`,
      headers: { 'X-Auth-Token': apiKey },
    };

    const req = https.get(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (res.statusCode >= 400) {
            reject(new Error(parsed.message || `HTTP ${res.statusCode}`));
          } else {
            resolve(parsed);
          }
        } catch (e) {
          reject(new Error('Invalid JSON response'));
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(15000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
  });
}

async function getCompetitionMatches(competitionCode) {
  return fetchApi(`/competitions/${competitionCode}/matches`);
}

async function getCompetitionTeams(competitionCode) {
  return fetchApi(`/competitions/${competitionCode}/teams`);
}

function mapStage(apiStage) {
  return STAGE_MAP[apiStage] || 'group';
}

function mapStatus(apiStatus) {
  return STATUS_MAP[apiStatus] || 'scheduled';
}

function normalizeTeamName(apiName) {
  return TEAM_NAME_MAP[apiName] || apiName;
}

function parseGroupName(apiGroup) {
  // "GROUP_A" → "A"
  if (!apiGroup) return null;
  return apiGroup.replace('GROUP_', '');
}

module.exports = {
  getCompetitionMatches,
  getCompetitionTeams,
  mapStage,
  mapStatus,
  normalizeTeamName,
  parseGroupName,
};
