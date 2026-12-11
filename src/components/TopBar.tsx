import React from 'react';
import { User } from 'firebase/auth';
import { BookOpen, Bookmark, Database, Download, FileSpreadsheet, FileText, LogOut, Upload } from 'lucide-react';
import { DatasetMetadata } from '../types/supplyChain';

interface TopBarProps {
  metadata: DatasetMetadata;
  filteredCount: number;
  user: User | null;
  authReady: boolean;
  authLoading: boolean;
  savedViewsCount: number;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onOpenSavedViews: () => void;
  onOpenUpload: () => void;
  onOpenDictionary: () => void;
  onExportCsv: () => void;
  onExportStory: () => void;
  onDownloadSample: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  metadata,
  filteredCount,
  user,
  authReady,
  authLoading,
  savedViewsCount,
  onSignInGoogle,
  onSignOut,
  onOpenSavedViews,
  onOpenUpload,
  onOpenDictionary,
  onExportCsv,
  onExportStory,
  onDownloadSample,
}) => {
  const initials =
    user?.displayName
      ?.split(' ')
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() ||
    user?.email?.[0]?.toUpperCase() ||
    'U';

  return (
    <header className="bg-white border-b border-slate-200 no-print">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        {/* Left: Brand Logo + Live Dataset Badge */}
        <div className="flex flex-wrap items-center gap-4">
          <a
            href="#kpis"
            className="flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg"
          >
            <img
              src="/assets/aistudio/image_e141108a.png"
              alt="ChainPulse: Supply Chain Story Desk"
              referrerPolicy="no-referrer"
              className="h-14 sm:h-16 w-auto object-contain mix-blend-multiply"
            />
            <h1 className="sr-only">ChainPulse: Supply Chain Story Desk</h1>
          </a>

          <div className="hidden sm:block h-8 w-px bg-slate-200" aria-hidden="true" />

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-[#1E3A8A] border border-indigo-200/80 tabular-nums">
            <Database className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
            <span>
              {metadata.isBuiltIn ? 'Built-in Sample Dataset' : metadata.sourceName} ·{' '}
              {filteredCount.toLocaleString()}/{metadata.poCount.toLocaleString()} POs
            </span>
          </span>
        </div>

        {/* Right: Quick Actions + Upload + Sign in with Google */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenDictionary}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors min-h-[40px] cursor-pointer whitespace-nowrap"
            title="View KPI definitions & copy story summary"
          >
            <BookOpen className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            <span>Formulas</span>
          </button>

          <button
            type="button"
            onClick={onDownloadSample}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors min-h-[40px] cursor-pointer whitespace-nowrap"
            title="Download sample Supply_Chain_Dataset.xlsx"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            <span>Sample .xlsx</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 transition-colors min-h-[40px] cursor-pointer whitespace-nowrap shadow-2xs"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={onExportStory}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 transition-colors min-h-[40px] cursor-pointer whitespace-nowrap shadow-2xs"
          >
            <FileText className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            <span>Export Story</span>
          </button>

          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1e40af] shadow-sm transition-all min-h-[40px] cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#2563EB]"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Upload Supply_Chain_Dataset.xlsx</span>
          </button>

          {!authReady ? (
            <div className="h-[40px] w-36 rounded-lg bg-slate-100 animate-pulse" />
          ) : user ? (
            <div className="flex items-center gap-2 pl-1">
              <button
                type="button"
                onClick={onOpenSavedViews}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1E3A8A] bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-colors min-h-[40px] cursor-pointer whitespace-nowrap"
              >
                <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Saved ({savedViewsCount})</span>
              </button>

              <div className="inline-flex items-center gap-2 pl-2 pr-1.5 py-1 bg-slate-50 border border-slate-200 rounded-lg min-h-[40px]">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'Google user'}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[#1E3A8A] text-white text-xs font-bold flex items-center justify-center">
                    {initials}
                  </div>
                )}
                <span className="text-xs font-medium text-slate-800 max-w-[120px] truncate hidden sm:inline">
                  {user.displayName || user.email}
                </span>
                <button
                  type="button"
                  onClick={onSignOut}
                  title="Sign out"
                  aria-label="Sign out"
                  className="p-1.5 text-slate-500 hover:text-[#DC2626] rounded-md hover:bg-slate-200/70 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignInGoogle}
              disabled={authLoading}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:border-slate-400 shadow-2xs transition-colors min-h-[40px] cursor-pointer whitespace-nowrap disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#2563EB]"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>{authLoading ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
