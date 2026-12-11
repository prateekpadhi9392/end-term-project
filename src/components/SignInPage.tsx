import React from 'react';
import { BarChart3, ShieldCheck, TrendingUp } from 'lucide-react';

interface SignInPageProps {
  loading: boolean;
  error: string | null;
  onSignInGoogle: () => void;
  onContinueGuest: () => void;
  onDismissError: () => void;
}

export const SignInPage: React.FC<SignInPageProps> = ({
  loading,
  error,
  onSignInGoogle,
  onContinueGuest,
  onDismissError,
}) => {
  return (
    <div className="relative min-h-screen bg-[#F8FAFC] flex flex-col justify-between px-4 sm:px-6 lg:px-8 py-8 overflow-hidden">
      <div className="fixed inset-0 z-0 pointer-events-none bg-[#F8FAFC]" aria-hidden="true">
        <img
          src="/src/assets/images/supply_chain_backdrop_1796972425726.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-65"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#F8FAFC]/65 via-[#F8FAFC]/40 to-[#F8FAFC]/75" />
      </div>

      <div className="relative z-10 max-w-[1120px] w-full mx-auto flex-1 flex items-center justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-2xl shadow-md overflow-hidden">
          {/* Left Executive Overview Panel */}
          <div className="lg:col-span-7 bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#1E40AF] text-white p-8 sm:p-10 flex flex-col justify-between gap-8">
            <div className="space-y-4">
              <div className="inline-flex items-center px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-medium text-indigo-100">
                Executive Supply Chain Control Tower
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance leading-tight">
                Turn purchase order &amp; warehouse data into Context, Insight, and Action.
              </h1>
              <p className="text-sm sm:text-[15px] text-indigo-100/90 leading-relaxed max-w-xl">
                Monitor composite OTIF, supplier quality exposure, transport mode freight costs, and critical SKU reorder alerts across every hub in one interactive story desk.
              </p>
            </div>

            <div className="space-y-4 pt-4 border-t border-white/15">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  <TrendingUp className="w-4 h-4 text-emerald-300" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">
                    Live KPI &amp; Monthly Trajectory
                  </div>
                  <p className="text-xs text-indigo-100/80 mt-0.5">
                    Track On-Time, In-Full, OTIF %, and Defect Rate across 2,000+ purchase orders or your own uploaded Excel dataset.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  <BarChart3 className="w-4 h-4 text-amber-300" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">
                    Dynamic Story Spotlight &amp; Alerts
                  </div>
                  <p className="text-xs text-indigo-100/80 mt-0.5">
                    Every filter update recalculates your executive narrative, top 3 manager priorities, and below-reorder SKU alerts.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4 text-sky-300" aria-hidden="true" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">
                    Saved Story Views Across Sessions
                  </div>
                  <p className="text-xs text-indigo-100/80 mt-0.5">
                    Bookmark high-risk supplier slices and export executive story briefs or filtered CSV reports.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Sign-In Card */}
          <div className="lg:col-span-5 p-8 sm:p-10 flex flex-col justify-center bg-white">
            <div className="w-full max-w-sm mx-auto space-y-6">
              <div className="flex flex-col items-center text-center space-y-3">
                <img
                  src="/assets/aistudio/image_e141108a.png"
                  alt="ChainPulse: Supply Chain Story Desk"
                  referrerPolicy="no-referrer"
                  className="h-24 w-auto object-contain mix-blend-multiply"
                />
                <div className="space-y-1">
                  <h2 className="text-xl font-bold tracking-tight text-slate-900">
                    Sign in to ChainPulse
                  </h2>
                  <p className="text-sm text-slate-500">
                    Use your Google account to enter the Supply Chain Story Desk.
                  </p>
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#DC2626] flex items-start justify-between gap-2">
                  <span>{error}</span>
                  <button
                    type="button"
                    onClick={onDismissError}
                    className="font-semibold underline shrink-0 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={onSignInGoogle}
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-3 px-4 py-3 text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 hover:border-slate-400 shadow-xs transition-all min-h-[48px] cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#2563EB]"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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
                <span>{loading ? 'Signing in with Google...' : 'Sign in with Google'}</span>
              </button>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200" />
                <span className="shrink mx-3 text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                  or
                </span>
                <div className="flex-grow border-t border-slate-200" />
              </div>

              <button
                type="button"
                onClick={onContinueGuest}
                className="w-full inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 hover:text-slate-900 transition-colors min-h-[44px] cursor-pointer"
              >
                Continue as Guest (Evaluator Preview)
              </button>

              <p className="text-[11px] text-center text-slate-400 leading-relaxed">
                Secured with Google Authentication. Your uploaded Excel files are processed locally in your browser.
              </p>
            </div>
          </div>
        </div>
      </div>

      <footer className="relative z-10 max-w-[1120px] w-full mx-auto pt-6 text-center text-xs text-slate-500 font-medium">
        ChainPulse: Supply Chain Story Desk · Context, Insight, Action
      </footer>
    </div>
  );
};
