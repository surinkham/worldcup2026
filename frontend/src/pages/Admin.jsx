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

const STAGE_ORDER = ['group', 'r32', 'r16', 'qf', 'sf', '3rd', 'final'];

function AdminMatchRow({ match, onUpdated }) {
  const [homeScore, setHomeScore] = useState(match.home_score ?? '');
  const [awayScore, setAwayScore] = useState(match.away_score ?? '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  async function handleSetScore() {
    if (homeScore === '' || awayScore === '') {
      setError('กรุณากรอกสกอร์ทั้งสองฝั่ง');
      return;
    }
    setSaving(true);
    setError('');
    setMsg('');
    try {
      const res = await api.put(`/admin/matches/${match.id}/score`, {
        home_score: parseInt(homeScore),
        away_score: parseInt(awayScore),
      });
      setMsg(`✓ อัปเดตแล้ว! ${res.data.predictions_updated} การทายถูกคำนวณคะแนน`);
      onUpdated && onUpdated();
    } catch (err) {
      setError(err.response?.data?.error || 'เกิดข้อผิดพลาด');
    } finally {
      setSaving(false);
    }
  }

  const isFinished = match.status === 'finished';

  return (
    <tr className={`border-b border-slate-700 hover:bg-slate-750 transition-colors ${isFinished ? 'opacity-70' : ''}`}>
      <td className="px-4 py-3 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-xs bg-slate-700 px-2 py-0.5 rounded text-slate-300">
            {match.group_name ? `Group ${match.group_name}` : STAGE_LABELS[match.stage] || match.stage}
          </span>
          {isFinished && (
            <span className="text-xs bg-blue-700 px-2 py-0.5 rounded text-blue-200">จบแล้ว</span>
          )}
        </div>
        <div className="text-xs text-slate-500 mt-0.5">{match.match_date}</div>
      </td>

      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{match.home_team_flag}</span>
          <span className="text-sm text-white font-medium">{match.home_team_name}</span>
        </div>
      </td>

      <td className="px-4 py-3 text-center text-slate-400 font-bold">VS</td>

      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{match.away_team_flag}</span>
          <span className="text-sm text-white font-medium">{match.away_team_name}</span>
        </div>
      </td>

      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <input
            type="number"
            min="0"
            max="20"
            value={homeScore}
            onChange={(e) => { setHomeScore(e.target.value); setMsg(''); setError(''); }}
            placeholder="H"
            className="w-14 text-center bg-slate-700 border border-slate-600 rounded text-white py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-yellow-500"
          />
          <span className="text-slate-400 font-bold">:</span>
          <input
            type="number"
            min="0"
            max="20"
            value={awayScore}
            onChange={(e) => { setAwayScore(e.target.value); setMsg(''); setError(''); }}
            placeholder="A"
            className="w-14 text-center bg-slate-700 border border-slate-600 rounded text-white py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-yellow-500"
          />
          <button
            onClick={handleSetScore}
            disabled={saving}
            className="px-3 py-1.5 bg-yellow-500 hover:bg-yellow-400 disabled:opacity-50 text-slate-900 font-bold rounded text-sm transition-colors"
          >
            {saving ? '...' : 'บันทึก'}
          </button>
        </div>
        {msg && <p className="text-green-400 text-xs mt-1">{msg}</p>}
        {error && <p className="text-red-400 text-xs mt-1">{error}</p>}
      </td>
    </tr>
  );
}

function SyncPanel({ onSynced }) {
  const [syncStatus, setSyncStatus] = useState(null);
  const [syncing, setSyncing] = useState({});
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    api.get('/sync/status').then((r) => setSyncStatus(r.data)).catch(() => {});
  }, []);

  async function runSync(type) {
    setSyncing((s) => ({ ...s, [type]: true }));
    setMsg('');
    setErr('');
    try {
      const res = await api.post(`/sync/${type}`);
      const d = res.data;
      if (type === 'fixtures') setMsg(`✓ Fixtures: เพิ่ม ${d.new} นัด, อัปเดต ${d.updated} นัด (จาก ${d.total} นัด)`);
      else if (type === 'live') setMsg(`✓ Live: อัปเดต ${d.updated} แมตช์`);
      else if (type === 'teams') setMsg(`✓ Teams: จับคู่ ${d.matched}/${d.total} ทีม`);
      const sr = await api.get('/sync/status');
      setSyncStatus(sr.data);
      onSynced && onSynced();
    } catch (e) {
      setErr(e.response?.data?.error || e.message);
    } finally {
      setSyncing((s) => ({ ...s, [type]: false }));
    }
  }

  function fmtTime(log) {
    if (!log) return 'ยังไม่เคย sync';
    return new Date(log.synced_at).toLocaleString('th-TH');
  }

  return (
    <div className="bg-slate-800 rounded-xl border border-yellow-500/30 p-5 mb-6">
      <h2 className="text-yellow-400 font-bold text-lg mb-4">🔄 Sync จาก football-data.org</h2>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        {[
          { key: 'fixtures', label: '📅 Sync Fixtures', desc: 'ดึงตารางการแข่งขัน + ผลทั้งหมด' },
          { key: 'live', label: '🔴 Sync Live', desc: 'อัปเดตสกอร์แมตช์ที่กำลังแข่ง' },
          { key: 'teams', label: '🏳️ Sync Teams', desc: 'จับคู่ทีมกับ API' },
        ].map(({ key, label, desc }) => (
          <div key={key} className="bg-slate-700/50 rounded-lg p-3">
            <button
              onClick={() => runSync(key)}
              disabled={!!syncing[key]}
              className="w-full py-2 px-3 bg-yellow-500 hover:bg-yellow-400 disabled:opacity-50 text-slate-900 font-bold rounded text-sm transition-colors mb-2"
            >
              {syncing[key] ? '⏳ กำลัง sync...' : label}
            </button>
            <p className="text-xs text-slate-400">{desc}</p>
            {syncStatus?.[key] && (
              <p className="text-xs text-slate-500 mt-1">
                ล่าสุด: {fmtTime(syncStatus[key])}
              </p>
            )}
          </div>
        ))}
      </div>

      {msg && <div className="p-3 bg-green-900/40 border border-green-700 rounded text-green-300 text-sm">{msg}</div>}
      {err && (
        <div className="p-3 bg-red-900/40 border border-red-700 rounded text-red-300 text-sm">
          <strong>Error:</strong> {err}
          {err.includes('API_KEY') && (
            <p className="mt-1 text-xs text-red-400">
              ตั้งค่า FOOTBALL_API_KEY ใน <code className="bg-red-900/50 px-1 rounded">backend/.env</code> แล้ว restart server
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function Admin() {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeStage, setActiveStage] = useState('group');
  const [filterStatus, setFilterStatus] = useState('all');

  const loadMatches = useCallback(async () => {
    try {
      const res = await api.get('/admin/matches');
      setMatches(res.data);
    } catch (err) {
      setError('ไม่สามารถโหลดข้อมูลได้');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  const stageMatches = matches.filter((m) => m.stage === activeStage);
  const filteredMatches = filterStatus === 'all'
    ? stageMatches
    : stageMatches.filter((m) => m.status === filterStatus);

  const availableStages = STAGE_ORDER.filter((s) => matches.some((m) => m.stage === s));

  const stats = {
    total: matches.length,
    scheduled: matches.filter((m) => m.status === 'scheduled').length,
    finished: matches.filter((m) => m.status === 'finished').length,
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-yellow-400">⚙️ Admin Panel</h1>
        <p className="text-slate-400 text-sm mt-1">จัดการผลการแข่งขันและคะแนน</p>
      </div>

      <SyncPanel onSynced={loadMatches} />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 text-center">
          <div className="text-3xl font-bold text-white">{stats.total}</div>
          <div className="text-xs text-slate-400 mt-1">แมตช์ทั้งหมด</div>
        </div>
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 text-center">
          <div className="text-3xl font-bold text-slate-400">{stats.scheduled}</div>
          <div className="text-xs text-slate-400 mt-1">ยังไม่แข่ง</div>
        </div>
        <div className="bg-slate-800 rounded-xl p-4 border border-blue-700/50 text-center">
          <div className="text-3xl font-bold text-blue-400">{stats.finished}</div>
          <div className="text-xs text-slate-400 mt-1">จบแล้ว</div>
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
                onClick={() => setActiveStage(stage)}
                className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  activeStage === stage
                    ? 'bg-yellow-500 text-slate-900 font-bold'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                {STAGE_LABELS[stage] || stage}
                <span className="ml-1.5 text-xs opacity-70">
                  ({matches.filter((m) => m.stage === stage).length})
                </span>
              </button>
            ))}
          </div>

          {/* Filter */}
          <div className="flex gap-2 mb-4">
            {['all', 'scheduled', 'finished'].map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                  filterStatus === status
                    ? 'bg-slate-500 text-white'
                    : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                }`}
              >
                {status === 'all' ? 'ทั้งหมด' : status === 'scheduled' ? 'ยังไม่แข่ง' : 'จบแล้ว'}
              </button>
            ))}
          </div>

          {/* Matches table */}
          <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-700 bg-slate-750">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">รอบ/วันที่</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">ทีมเหย้า</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-slate-400 uppercase"></th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">ทีมเยือน</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-slate-400 uppercase">ผลการแข่งขัน</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMatches.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                        ไม่มีแมตช์
                      </td>
                    </tr>
                  ) : (
                    filteredMatches.map((match) => (
                      <AdminMatchRow
                        key={match.id}
                        match={match}
                        onUpdated={loadMatches}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
