import React from 'react';
import { Bookmark, CheckCircle2, Compass, Lightbulb, Mail, Printer, Target } from 'lucide-react';
import { StoryNarrative, SupplierMetric } from '../types/supplyChain';

interface StoryPanelProps {
  story: StoryNarrative;
  onOpenFollowUp: (supplier: SupplierMetric) => void;
  onSaveStoryView: () => void;
}

export const StoryPanel: React.FC<StoryPanelProps> = ({
  story,
  onOpenFollowUp,
  onSaveStoryView,
}) => {
  return (
    <section
      id="story"
      aria-label="Supply Chain Executive Story Desk"
      className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden"
    >
      {/* Executive Headline Banner */}
      <div className="bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#1E40AF] text-white px-6 py-5 sm:px-8 sm:py-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5 max-w-4xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide uppercase text-indigo-200">
            <span>Story Desk Spotlight · Context, Insight, Action</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white text-balance leading-snug">
            {story.headline}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 no-print">
          {story.topRiskSupplier && (
            <button
              type="button"
              onClick={() => onOpenFollowUp(story.topRiskSupplier!)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-[#0F172A] bg-white rounded-lg hover:bg-indigo-50 transition-colors whitespace-nowrap min-h-[40px] cursor-pointer shadow-xs"
            >
              <Mail className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
              <span>Draft Supplier Follow-Up</span>
            </button>
          )}
          <button
            type="button"
            onClick={onSaveStoryView}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-white/10 border border-white/25 rounded-lg hover:bg-white/20 transition-colors whitespace-nowrap min-h-[40px] cursor-pointer"
          >
            <Bookmark className="w-4 h-4" aria-hidden="true" />
            <span>Save Story View</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-white/10 border border-white/25 rounded-lg hover:bg-white/20 transition-colors whitespace-nowrap min-h-[40px] cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Print Brief</span>
          </button>
        </div>
      </div>

      {/* Three Color-Coded Structured Columns: Context (Blue), Insight (Amber), Action (Emerald) */}
      <div className="p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* 01. Context — Blue Accent */}
          <div className="bg-slate-50/70 border border-slate-200 border-t-[3px] border-t-[#2563EB] rounded-xl p-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-blue-100 text-[#2563EB]">
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <h3 className="text-sm font-bold text-slate-900">01. Context</h3>
              <span className="ml-auto text-[11px] font-semibold text-[#2563EB] bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                Baseline Scope
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-700">{story.context}</p>
          </div>

          {/* 02. Insight — Amber Accent */}
          <div className="bg-slate-50/70 border border-slate-200 border-t-[3px] border-t-[#D97706] rounded-xl p-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-amber-100 text-[#D97706]">
                <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <h3 className="text-sm font-bold text-slate-900">02. Insight</h3>
              <span className="ml-auto text-[11px] font-semibold text-[#D97706] bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                Root Risk
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-700">{story.insight}</p>
          </div>

          {/* 03. Action Summary — Emerald Accent */}
          <div className="bg-slate-50/70 border border-slate-200 border-t-[3px] border-t-[#059669] rounded-xl p-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-emerald-100 text-[#059669]">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
              <h3 className="text-sm font-bold text-slate-900">03. Action Plan</h3>
              <span className="ml-auto text-[11px] font-semibold text-[#059669] bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                Next 3 Moves
              </span>
            </div>
            <p className="text-sm leading-relaxed text-slate-700">
              {story.actions.length > 0
                ? `Prioritize ${story.actions.length} immediate interventions below: isolate ${story.topRiskSupplier?.supplier ?? 'weakest supplier'} delivery/quality gaps, replenish below-ROP stock before lead-time depletion, and shift vulnerable routes ahead of peak delays.`
                : story.actionSummary}
            </p>
          </div>
        </div>

        {/* Numbered Action Badges Paired With Target Success KPI */}
        {story.actions.length > 0 && (
          <div className="space-y-3 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Prioritized Manager Actions &amp; Target Success KPIs
              </h3>
              <span className="text-xs text-slate-500">
                Every action pairs a concrete step with the metric that proves execution
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {story.actions.map((item) => (
                <div
                  key={item.priority}
                  className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3 hover:border-emerald-300 hover:shadow-xs transition-all"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#059669] text-white text-xs font-bold tabular-nums shrink-0">
                        #{item.priority}
                      </span>
                      <span className="text-xs font-bold text-slate-900 leading-snug">
                        {item.focusArea}
                      </span>
                    </div>

                    <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                      {item.action}
                    </p>
                    <p className="text-xs text-slate-500">{item.expectedImpact}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                      <Target className="w-3.5 h-3.5 text-[#059669]" aria-hidden="true" />
                      <span>{item.successKpi}</span>
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-[#059669] border border-emerald-200 font-semibold font-mono text-[11px] tabular-nums whitespace-nowrap">
                      {item.targetValue}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
