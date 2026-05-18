import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../App';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
      isActive
        ? 'bg-yellow-500 text-slate-900 font-bold'
        : 'text-slate-300 hover:text-white hover:bg-slate-700'
    }`;

  return (
    <nav className="bg-slate-800 border-b border-slate-700 shadow-lg">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/matches" className="flex items-center gap-2">
            <span className="text-2xl">⚽</span>
            <span className="text-yellow-400 font-bold text-lg hidden sm:block">
              WC 2026
            </span>
            <span className="text-slate-300 text-sm hidden md:block">Prediction</span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            <NavLink to="/matches" className={navLinkClass}>
              🏟️ แมตช์
            </NavLink>
            {user && (
              <NavLink to="/predict" className={navLinkClass}>
                🎯 ทายผล
              </NavLink>
            )}
            <NavLink to="/leaderboard" className={navLinkClass}>
              🏆 คะแนน
            </NavLink>
            {user?.is_admin === 1 && (
              <NavLink to="/admin" className={navLinkClass}>
                ⚙️ Admin
              </NavLink>
            )}
          </div>

          {/* Auth buttons */}
          <div className="hidden md:flex items-center gap-2">
            {user ? (
              <div className="flex items-center gap-3">
                <span className="text-yellow-400 text-sm font-medium">
                  👤 {user.username}
                  {user.is_admin === 1 && (
                    <span className="ml-1 text-xs bg-yellow-500 text-slate-900 px-1.5 py-0.5 rounded font-bold">
                      ADMIN
                    </span>
                  )}
                </span>
                <button
                  onClick={handleLogout}
                  className="px-3 py-1.5 text-sm bg-slate-700 hover:bg-red-600 text-slate-300 hover:text-white rounded-md transition-colors"
                >
                  ออกจากระบบ
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-1.5 text-sm text-slate-300 hover:text-white border border-slate-600 hover:border-slate-400 rounded-md transition-colors"
                >
                  เข้าสู่ระบบ
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-1.5 text-sm bg-yellow-500 hover:bg-yellow-400 text-slate-900 font-bold rounded-md transition-colors"
                >
                  สมัครสมาชิก
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            className="md:hidden p-2 text-slate-400 hover:text-white"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden py-3 border-t border-slate-700 space-y-1">
            <NavLink to="/matches" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              🏟️ แมตช์
            </NavLink>
            {user && (
              <NavLink to="/predict" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                🎯 ทายผล
              </NavLink>
            )}
            <NavLink to="/leaderboard" className={navLinkClass} onClick={() => setMenuOpen(false)}>
              🏆 คะแนน
            </NavLink>
            {user?.is_admin === 1 && (
              <NavLink to="/admin" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                ⚙️ Admin
              </NavLink>
            )}
            <div className="pt-2 border-t border-slate-700">
              {user ? (
                <div className="flex items-center justify-between px-3 py-2">
                  <span className="text-yellow-400 text-sm">👤 {user.username}</span>
                  <button
                    onClick={handleLogout}
                    className="text-sm text-red-400 hover:text-red-300"
                  >
                    ออกจากระบบ
                  </button>
                </div>
              ) : (
                <div className="flex gap-2 px-3">
                  <Link
                    to="/login"
                    className="flex-1 text-center py-2 text-sm border border-slate-600 rounded-md text-slate-300"
                    onClick={() => setMenuOpen(false)}
                  >
                    เข้าสู่ระบบ
                  </Link>
                  <Link
                    to="/register"
                    className="flex-1 text-center py-2 text-sm bg-yellow-500 text-slate-900 font-bold rounded-md"
                    onClick={() => setMenuOpen(false)}
                  >
                    สมัครสมาชิก
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
