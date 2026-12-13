import React from 'react';
import { useAuth } from '../context/AuthContext';
import AiModeBanner from './AiModeBanner';
import { Code, Menu } from 'lucide-react';

export default function Header({ title, subtitle, onMenuClick }) {
  const { user } = useAuth();

  return (
    <header className="h-16 bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30 gap-4">
      <div className="flex items-center gap-3 min-w-0">
        {onMenuClick && (
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open navigation menu"
            className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 lg:hidden shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-navy-900 tracking-tight leading-tight truncate">
            {title}
          </h1>
          {subtitle && (
            <p className="text-xs text-slate-500 font-medium truncate">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        <AiModeBanner />

        <a
          href="/docs"
          target="_blank"
          rel="noreferrer"
          title="Open Swagger REST API Docs"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200/80 transition-colors"
        >
          <Code className="w-3.5 h-3.5 text-brand-600" />
          <span>API Docs</span>
        </a>

        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-brand-600 to-violet-600 text-white flex items-center justify-center font-bold text-xs uppercase shadow-sm">
            {user?.full_name ? user.full_name.charAt(0) : 'U'}
          </div>
          <span className="hidden md:inline text-xs font-bold text-slate-700 max-w-[140px] truncate">
            {user?.full_name || 'User'}
          </span>
        </div>
      </div>
    </header>
  );
}
