import React, { useEffect, useState, useCallback } from 'react';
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

function ScoreInput({ value, onChange, disabled }) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => onChange(Math.max(0, value - 1))}
        disabled={disabled || value <= 0}
        className="w-7 h-7 rounded bg-slate-600 hover:bg-slate-500 disabled:opacity-30 text-white font-bold text-lg leading-none transition-colors"
      >
        −
      </button>
      <input
        type="number"
        min="0"
        max="20"
        value={value}
        onChange={(e) => onChange(Math.max(0, parseInt(e.target.value) || 0))}
        disabled={disabled}
        className="w-10 text-center bg-slate-700 border border-slate-600 rounded text-white font-bold text-lg py-1 focus:outline-none focus:ring-1 focus:ring-yellow-500 disabled:opacity-50"
      />
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={disabled}
        className="w-7 h-7 rounded bg-slate-600 hover:bg-slate-500 disabled:opacity-30 text-white font-bold text-lg leading-none transition-colors"
      >
        +
      </button>
    </div>
  );
}

function PredictCard({ match, existingPrediction, onSaved }) {
  const [homeScore, setHomeScore] = useState(
    existingPrediction?.home_score_pred ?? 0
  );
  const [awayScore, setAwayScore] = useState(
    existingPrediction?.away_score_pred ?? 0
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const isFinished = match.status === 'finished';
  const isLocked = match.status !== 'scheduled';
  const hasPrediction = !!existingPrediction;

  async function handleSave() {
    setSaving(true);
    setError('');
    try {
      await api.post('/predictions', {
        match_id: match.id,
        home_score_pred: homeScore,
        away_score_pred: awayScore,
      });
      setSaved(true);
      onSaved && onSaved();
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'บันทึกไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  }

  const dateStr = match.match_date
    ? new Date(match.match_date).toLocaleDateString('th-TH', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '-';

  return (
    <div className={`bg-slate-800 rounded-xl border p-4 ${isLocked ? 'border-slate-700 opacity-80' : 'border-slate-600 hover:border-yellow-500/50'} transition-colors`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {match.group_name && (
            <span className="text-xs text-yellow-400 font-bold">Group {match.group_name}</span>
          )}
          <span className="text-xs text-slate-400">{dateStr}</span>
        </div>
        {isLocked ? (
          <span className="text-xs px-2 py-0.5 bg-slate-700 text-slate-400 rounded-full flex items-center gap-1">
            🔒 {isFinished ? 'จบแล้ว' : 'ล็อกแล้ว'}
          </span>
        ) : hasPrediction ? (
          <span className="text-xs px-2 py-0.5 bg-green-900/50 border border-green-700 text-green-400 rounded-full">
            ✓ บันทึกแล้ว
          </span>
        ) : (
          <span className="text-xs px-2 py-0.5 bg-slate-700 text-slate-400 rounded-full">
            ยังไม่ได้ทาย
          </span>
        )}
      </div>

      {/* Teams + Score input */}
      <div className="flex items-center gap-2">
        <div className="flex-1 flex flex-col items-center">
          <span className="text-2xl">{match.home_team?.flag}</span>
          <span className="text-xs text-white text-center mt-1 leading-tight">{match.home_team?.name}</span>
        </div>

        <div className="flex flex-col items-center gap-2 min-w-[140px]">
          {isFinished ? (
            <>
              <div className="text-xl font-bold text-blue-400">
                {match.home_score} - {match.away_score}
              </div>
              {existingPrediction && (
                <div className="text-xs text-slate-400">
                  คุณทาย: {existingPrediction.home_score_pred} - {existingPrediction.away_score_pred}
                  {' '}
                  <span className={`font-bold ${existingPrediction.points >= 5 ? 'text-yellow-400' : existingPrediction.points >= 2 ? 'text-green-400' : 'text-red-400'}`}>
                    (+{existingPrediction.points}pts)
                  </span>
                </div>
              )}
            </>
          ) : (
            <div className="flex items-center gap-1">
              <ScoreInput value={homeScore} onChange={setHomeScore} disabled={isLocked} />
              <span className="text-slate-400 font-bold px-1">:</span>
              <ScoreInput value={awayScore} onChange={setAwayScore} disabled={isLocked} />
            </div>
          )}
        </div>

        <div className="flex-1 flex flex-col items-center">
          <span className="text-2xl">{match.away_team?.flag}</span>
          <span className="text-xs text-white text-center mt-1 leading-tight">{match.away_team?.name}</span>
        </div>
      </div>

      {/* Save button */}
      {!isLocked && (
        <div className="mt-3">
          {error && (
            <p className="text-red-400 text-xs text-center mb-2">{error}</p>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            className={`w-full py-2 rounded-lg text-sm font-bold transition-colors ${
              saved
                ? 'bg-green-600 text-white'
                : 'bg-yellow-500 hover:bg-yellow-400 text-slate-900'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {saved ? '✓ บันทึกสำเร็จ!' : saving ? 'กำลังบันทึก...' : 'บันทึกการทาย'}
          </button>
        </div>
      )}
    </div>
  );
}

export default function Predict() {
  const [matches, setMatches] = useState([]);
  const [predictions, setPredictions] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeStage, setActiveStage] = useState('group');
  const [activeGroup, setActiveGroup] = useState('A');

  const loadData = useCallback(async () => {
    try {
      const [matchRes, predRes] = await Promise.all([
        api.get('/matches'),
        api.get('/predictions'),
      ]);

      setMatches(matchRes.data.matches || []);

      // Index predictions by match_id
      const predMap = {};
      for (const p of predRes.data) {
        predMap[p.match_id] = p;
      }
      setPredictions(predMap);
    } catch (err) {
      setError('ไม่สามารถโหลดข้อมูลได้');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const STAGE_ORDER = ['group', 'r32', 'r16', 'qf', 'sf', '3rd', 'final'];

  const stageGroups = {};
  for (const m of matches) {
    if (!stageGroups[m.stage]) stageGroups[m.stage] = {};
    const key = m.group_name || 'all';
    if (!stageGroups[m.stage][key]) stageGroups[m.stage][key] = [];
    stageGroups[m.stage][key].push(m);
  }

  const availableStages = STAGE_ORDER.filter((s) => stageGroups[s]);
  const groups = activeStage === 'group'
    ? Object.keys(stageGroups['group'] || {}).sort()
    : [];

  const displayMatches = activeStage === 'group'
    ? stageGroups['group']?.[activeGroup] || []
    : stageGroups[activeStage]?.['all'] || [];

  // Count stats
  const totalScheduled = matches.filter((m) => m.status === 'scheduled').length;
  const totalPredicted = Object.keys(predictions).length;

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-yellow-400">🎯 ทายผลการแข่งขัน</h1>
        <p className="text-slate-400 text-sm mt-1">
          ทายผลได้ก่อนแมตช์เริ่ม • คะแนน: ทายถูกสกอร์แน่นอน = 5 คะแนน, ทายถูกผล = 2 คะแนน
        </p>
        <div className="mt-3 flex gap-4 text-sm">
          <span className="text-slate-300">
            ทายแล้ว:{' '}
            <span className="text-yellow-400 font-bold">{totalPredicted}</span>
            {' '}/ {totalScheduled} แมตช์
          </span>
          <div className="flex-1 bg-slate-700 rounded-full h-2 self-center overflow-hidden">
            <div
              className="bg-yellow-500 h-2 rounded-full transition-all"
              style={{ width: `${totalScheduled > 0 ? (totalPredicted / totalScheduled) * 100 : 0}%` }}
            />
          </div>
        </div>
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
        <>
          {/* Stage tabs */}
          <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
            {availableStages.map((stage) => (
              <button
                key={stage}
                onClick={() => {
                  setActiveStage(stage);
                  if (stage === 'group') setActiveGroup('A');
                }}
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

          {/* Group tabs (only for group stage) */}
          {activeStage === 'group' && (
            <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
              {groups.map((g) => (
                <button
                  key={g}
                  onClick={() => setActiveGroup(g)}
                  className={`flex-shrink-0 w-10 h-10 rounded-lg text-sm font-bold transition-colors ${
                    activeGroup === g
                      ? 'bg-green-600 text-white'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          )}

          {/* Match cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayMatches.map((match) => (
              <PredictCard
                key={match.id}
                match={match}
                existingPrediction={predictions[match.id]}
                onSaved={loadData}
              />
            ))}
            {displayMatches.length === 0 && (
              <div className="col-span-3 text-center py-12 text-slate-400">
                <div className="text-4xl mb-2">🔜</div>
                <p>ยังไม่มีแมตช์</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
