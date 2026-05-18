import React, { useEffect, useState } from 'react';
import api from '../api';
import { useAuth } from '../App';

const RANK_STYLES = [
  { bg: 'bg-yellow-500/20 border-yellow-500/50', text: 'text-yellow-400', medal: '🥇' },
  { bg: 'bg-slate-400/20 border-slate-400/50', text: 'text-slate-300', medal: '🥈' },
  { bg: 'bg-amber-700/20 border-amber-700/50', text: 'text-amber-600', medal: '🥉' },
];

export default function Leaderboard() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/leaderboard')
      .then((res) => setRows(res.data))
      .catch(() => setError('ไม่สามารถโหลดคะแนนได้'))
      .finally(() => setLoading(false));
  }, []);

  const currentUserRank = user
    ? rows.findIndex((r) => r.username === user.username) + 1
    : 0;

  return (
    <div>
      {/* Header */}
      <div className="mb-8 text-center">
        <div className="text-5xl mb-3">🏆</div>
        <h1 className="text-3xl font-bold text-yellow-400">ตารางคะแนน</h1>
        <p className="text-slate-400 mt-1">จัดอันดับผู้ทายผลสูงสุด</p>
      </div>

      {/* Current user banner */}
      {user && currentUserRank > 0 && (
        <div className="mb-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl flex items-center justify-between">
          <div>
            <span className="text-yellow-400 font-bold">คุณ ({user.username})</span>
            <span className="text-slate-300 ml-2">อยู่อันดับที่ #{currentUserRank}</span>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-yellow-400">
              {rows[currentUserRank - 1]?.total_points ?? 0}
            </div>
            <div className="text-xs text-slate-400">คะแนน</div>
          </div>
        </div>
      )}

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
        <div className="space-y-2">
          {rows.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <div className="text-4xl mb-2">📊</div>
              <p>ยังไม่มีข้อมูลคะแนน</p>
            </div>
          ) : (
            rows.map((row, idx) => {
              const rank = idx + 1;
              const isCurrentUser = user && row.username === user.username;
              const rankStyle = rank <= 3 ? RANK_STYLES[rank - 1] : null;

              return (
                <div
                  key={row.id}
                  className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
                    isCurrentUser
                      ? 'bg-yellow-500/10 border-yellow-500/40 ring-1 ring-yellow-500/30'
                      : rankStyle
                      ? `${rankStyle.bg} border`
                      : 'bg-slate-800 border-slate-700 hover:border-slate-600'
                  }`}
                >
                  {/* Rank */}
                  <div className="w-10 text-center">
                    {rank <= 3 ? (
                      <span className="text-2xl">{rankStyle.medal}</span>
                    ) : (
                      <span className={`text-lg font-bold ${isCurrentUser ? 'text-yellow-400' : 'text-slate-400'}`}>
                        #{rank}
                      </span>
                    )}
                  </div>

                  {/* User avatar placeholder */}
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold ${
                    isCurrentUser ? 'bg-yellow-500 text-slate-900' : 'bg-slate-700 text-slate-300'
                  }`}>
                    {row.username.charAt(0).toUpperCase()}
                  </div>

                  {/* Username */}
                  <div className="flex-1">
                    <div className={`font-semibold ${isCurrentUser ? 'text-yellow-400' : 'text-white'}`}>
                      {row.username}
                      {isCurrentUser && (
                        <span className="ml-2 text-xs bg-yellow-500 text-slate-900 px-1.5 py-0.5 rounded font-bold">
                          คุณ
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400">
                      {row.predictions_count} การทาย
                    </div>
                  </div>

                  {/* Points */}
                  <div className="text-right">
                    <div className={`text-2xl font-bold ${
                      rank === 1 ? 'text-yellow-400' :
                      rank === 2 ? 'text-slate-300' :
                      rank === 3 ? 'text-amber-600' :
                      isCurrentUser ? 'text-yellow-300' : 'text-white'
                    }`}>
                      {row.total_points}
                    </div>
                    <div className="text-xs text-slate-400">คะแนน</div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Scoring guide */}
      <div className="mt-8 p-4 bg-slate-800 rounded-xl border border-slate-700">
        <h3 className="text-sm font-bold text-yellow-400 mb-3">ระบบการให้คะแนน</h3>
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-3 bg-yellow-500/10 rounded-lg">
            <div className="text-2xl font-bold text-yellow-400">5</div>
            <div className="text-xs text-slate-300 mt-1">ทายสกอร์ถูกต้องแน่นอน</div>
          </div>
          <div className="p-3 bg-green-500/10 rounded-lg">
            <div className="text-2xl font-bold text-green-400">2</div>
            <div className="text-xs text-slate-300 mt-1">ทายผลถูก (ชนะ/แพ้/เสมอ)</div>
          </div>
          <div className="p-3 bg-slate-700/50 rounded-lg">
            <div className="text-2xl font-bold text-slate-400">0</div>
            <div className="text-xs text-slate-300 mt-1">ทายผลผิด</div>
          </div>
        </div>
      </div>
    </div>
  );
}
