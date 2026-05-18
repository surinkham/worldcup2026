import React, { useEffect, useState } from 'react';
import api from '../api';

const STAGE_LABELS = {
  group: 'Group Stage',
  r32: 'Round of 32',
  r16: 'Round of 16',
  qf: 'Quarter Finals',
  sf: 'Semi Finals',
  '3rd': 'Third Place',
  final: 'Final',
};

const STAGE_ORDER = ['group', 'r32', 'r16', 'qf', 'sf', '3rd', 'final'];

function StatusBadge({ status }) {
  if (status === 'scheduled') {
    return (
      <span className="text-xs px-2 py-0.5 bg-slate-600 text-slate-300 rounded-full">
        กำหนดการ
      </span>
    );
  }
  if (status === 'live') {
    return (
      <span className="text-xs px-2 py-0.5 bg-green-600 text-white rounded-full animate-pulse">
        LIVE
      </span>
    );
  }
  return (
    <span className="text-xs px-2 py-0.5 bg-blue-600 text-white rounded-full">
      จบแล้ว
    </span>
  );
}

function MatchCard({ match }) {
  const isFinished = match.status === 'finished';
  const isLive = match.status === 'live';

  const borderColor = isLive
    ? 'border-green-500'
    : isFinished
    ? 'border-blue-600'
    : 'border-slate-600';

  const dateStr = match.match_date
    ? new Date(match.match_date).toLocaleDateString('th-TH', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '-';

  return (
    <div className={`bg-slate-800 rounded-xl border ${borderColor} p-4 hover:border-yellow-500/50 transition-colors`}>
      <div className="flex items-center justify-between mb-3">
        <StatusBadge status={match.status} />
        <span className="text-xs text-slate-400">{dateStr}</span>
      </div>

      <div className="flex items-center gap-3">
        {/* Home team */}
        <div className="flex-1 flex flex-col items-center gap-1">
          <span className="text-3xl">{match.home_team?.flag}</span>
          <span className="text-sm font-medium text-white text-center leading-tight">
            {match.home_team?.name}
          </span>
        </div>

        {/* Score / VS */}
        <div className="flex flex-col items-center min-w-[60px]">
          {isFinished || isLive ? (
            <div className="text-2xl font-bold text-yellow-400">
              {match.home_score} - {match.away_score}
            </div>
          ) : (
            <div className="text-lg font-bold text-slate-400">VS</div>
          )}
          {isLive && (
            <span className="text-xs text-green-400 animate-pulse">LIVE</span>
          )}
        </div>

        {/* Away team */}
        <div className="flex-1 flex flex-col items-center gap-1">
          <span className="text-3xl">{match.away_team?.flag}</span>
          <span className="text-sm font-medium text-white text-center leading-tight">
            {match.away_team?.name}
          </span>
        </div>
      </div>

      {match.venue && (
        <div className="mt-3 text-xs text-slate-500 text-center truncate">
          📍 {match.venue}
        </div>
      )}
    </div>
  );
}

function GroupSection({ groupName, matches }) {
  return (
    <div className="mb-6">
      <h3 className="text-sm font-bold text-yellow-400 uppercase tracking-wider mb-3">
        Group {groupName}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {matches.map((m) => (
          <MatchCard key={m.id} match={m} />
        ))}
      </div>
    </div>
  );
}

export default function Matches() {
  const [grouped, setGrouped] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeStage, setActiveStage] = useState('group');
  const [hasLive, setHasLive] = useState(false);
  const [lastRefresh, setLastRefresh] = useState(null);

  function loadMatches(isRefresh = false) {
    if (!isRefresh) setLoading(true);
    api.get('/matches')
      .then((res) => {
        const g = res.data.grouped || {};
        setGrouped(g);
        const allMatches = Object.values(g).flat();
        setHasLive(allMatches.some((m) => m.status === 'live'));
        if (isRefresh) setLastRefresh(new Date());
        const available = STAGE_ORDER.find((s) => g[s]);
        if (available && !isRefresh) setActiveStage(available);
      })
      .catch(() => setError('ไม่สามารถโหลดข้อมูลแมตช์ได้'))
      .finally(() => { if (!isRefresh) setLoading(false); });
  }

  useEffect(() => {
    loadMatches();
  }, []);

  // Auto-refresh every 30s when there are live matches
  useEffect(() => {
    if (!hasLive) return;
    const id = setInterval(() => loadMatches(true), 30000);
    return () => clearInterval(id);
  }, [hasLive]);

  const availableStages = STAGE_ORDER.filter((s) => grouped[s]);

  const stageMatches = grouped[activeStage] || [];

  // For group stage, further group by group_name
  const groupStageByGroup = {};
  if (activeStage === 'group') {
    for (const m of stageMatches) {
      const g = m.group_name || 'Unknown';
      if (!groupStageByGroup[g]) groupStageByGroup[g] = [];
      groupStageByGroup[g].push(m);
    }
  }

  return (
    <div>
      {/* Hero Banner */}
      <div
        className="relative rounded-2xl overflow-hidden mb-8 p-8 text-center"
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1a3a5c 40%, #0f4c2a 70%, #0f172a 100%)',
          boxShadow: '0 0 60px rgba(251,191,36,0.15)',
        }}
      >
        {/* Stadium arch lines */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `
              repeating-linear-gradient(
                0deg,
                transparent,
                transparent 30px,
                rgba(255,255,255,0.1) 30px,
                rgba(255,255,255,0.1) 31px
              )
            `,
          }}
        />
        <div className="relative z-10">
          <div className="text-5xl mb-2">🏆</div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-yellow-400 drop-shadow-lg">
            FIFA World Cup 2026
          </h1>
          <p className="text-slate-300 mt-2 text-lg">
            USA · Canada · Mexico &nbsp;|&nbsp; June 11 – July 19, 2026
          </p>
          <div className="flex items-center justify-center gap-4 mt-4 text-sm text-slate-400">
            <span>🌎 3 ประเทศเจ้าภาพ</span>
            <span>⚽ 48 ทีม</span>
            <span>🥅 104 นัด</span>
          </div>
          {hasLive && (
            <div className="mt-3 flex items-center justify-center gap-2 text-green-400 text-sm">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse inline-block" />
              กำลังแข่งขัน — อัปเดตอัตโนมัติทุก 30 วินาที
              {lastRefresh && (
                <span className="text-xs text-slate-500">
                  (ล่าสุด {lastRefresh.toLocaleTimeString('th-TH')})
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Stage tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6 scrollbar-none">
        {availableStages.map((stage) => (
          <button
            key={stage}
            onClick={() => setActiveStage(stage)}
            className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              activeStage === stage
                ? 'bg-yellow-500 text-slate-900 font-bold'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            {STAGE_LABELS[stage] || stage}
          </button>
        ))}
      </div>

      {loading && (
        <div className="flex items-center justify-center py-20">
          <div className="text-yellow-400 text-xl animate-spin mr-3">⚽</div>
          <span className="text-slate-300">กำลังโหลด...</span>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-900/50 border border-red-700 rounded-lg text-red-300">
          {error}
        </div>
      )}

      {!loading && !error && (
        <div>
          {activeStage === 'group' ? (
            <>
              {Object.keys(groupStageByGroup).sort().map((g) => (
                <GroupSection key={g} groupName={g} matches={groupStageByGroup[g]} />
              ))}
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {stageMatches.map((m) => (
                <MatchCard key={m.id} match={m} />
              ))}
              {stageMatches.length === 0 && (
                <div className="col-span-3 text-center py-12 text-slate-400">
                  <div className="text-4xl mb-2">🔜</div>
                  <p>ยังไม่มีแมตช์ในรอบนี้</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
