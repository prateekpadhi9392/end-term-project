import React, { useState } from 'react';
import { BookOpen, Check, Copy, X } from 'lucide-react';
import { OverallKpis, ReorderAlertItem, StoryNarrative } from '../types/supplyChain';
import { formatCurrency } from '../utils/analytics';

interface DataDictionaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  story: StoryNarrative;
  kpis: OverallKpis;
  alerts: ReorderAlertItem[];
}

export const DataDictionaryModal: React.FC<DataDictionaryModalProps> = ({
  isOpen,
  onClose,
  story,
  kpis,
  alerts,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const belowReorderCount = alerts.filter((a) => a.isBelowReorder).length;

  const handleCopyOnePageSummary = async () => {
    const summaryText = [
      `HEADLINE: ${story.headline}`,
      '',
      `KEY METRICS (${kpis.totalOrders.toLocaleString()} POs | ${formatCurrency(kpis.totalOrderValue)} Order Value):`,
      `- OTIF %: ${kpis.otifRate.toFixed(1)}% | On-Time %: ${kpis.onTimeRate.toFixed(1)}% | In-Full %: ${kpis.inFullRate.toFixed(1)}%`,
      `- Defect Rate %: ${kpis.defectRate.toFixed(2)}% (${kpis.totalDefectiveUnits.toLocaleString()} defective units)`,
      `- Freight Spend: ${formatCurrency(kpis.totalFreightCost)} (${kpis.freightPctOfValue.toFixed(1)}% of order value)`,
      `- Inventory Alerts: ${belowReorderCount} items below Reorder Point (${kpis.belowSafetyCount} below Safety Stock)`,
      '',
      `CONTEXT: ${story.context}`,
      '',
      `INSIGHT: ${story.insight}`,
      '',
      'TOP 3 ACTIONS:',
      ...story.actions.map(
        (a) =>
          `${a.priority}. ${a.focusArea}: ${a.action} (Success KPI: ${a.successKpi} -> ${a.targetValue})`
      ),
    ].join('\n');

    await navigator.clipboard.writeText(summaryText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dictionary-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 space-y-5 shadow-lg max-h-[85vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
            </div>
            <div>
              <h2 id="dictionary-modal-title" className="text-lg font-semibold text-slate-900">
                KPI Formulas &amp; Data Dictionary
              </h2>
              <p className="text-xs text-slate-500">
                Verified definitions used across ChainPulse cards, charts, and story briefs
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close data dictionary"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-3.5">Metric / Rule</th>
                <th className="py-2.5 px-3.5">Formula &amp; Threshold</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="py-2.5 px-3.5 font-semibold text-slate-900 whitespace-nowrap">
                  OTIF %
                </td>
                <td className="py-2.5 px-3.5">
                  (Orders delivered On Time AND In Full ÷ All Orders) × 100 · Target ≥ 85.0%
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3.5 font-semibold text-slate-900 whitespace-nowrap">
                  On-Time %
                </td>
                <td className="py-2.5 px-3.5">
                  (Orders where Actual_Date ≤ Promised_Date ÷ All Orders) × 100 · Target ≥ 88.0%
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3.5 font-semibold text-slate-900 whitespace-nowrap">
                  In-Full %
                </td>
                <td className="py-2.5 px-3.5">
                  (Orders where Received_Qty ≥ Ordered_Qty ÷ All Orders) × 100 · Target ≥ 92.0%
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3.5 font-semibold text-slate-900 whitespace-nowrap">
                  Defect Rate %
                </td>
                <td className="py-2.5 px-3.5">
                  (Defective_Units ÷ Received_Qty) × 100 · Quality Cap ≤ 1.50%
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3.5 font-semibold text-slate-900 whitespace-nowrap">
                  Reorder Alert
                </td>
                <td className="py-2.5 px-3.5">
                  Flagged when Stock_On_Hand &lt; Reorder_Point; Critical when Stock_On_Hand &lt; Safety_Stock
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-3.5 font-semibold text-slate-900 whitespace-nowrap">
                  Days of Cover
                </td>
                <td className="py-2.5 px-3.5">
                  Stock_On_Hand ÷ Daily_Demand · Red pill (&lt; 5d), Amber pill (5–10d), Green (&gt; 10d)
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-slate-900">
              Need text for your 1-Page Project PDF?
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Copy the current Headline, KPIs, Context, Insight, and Top 3 Actions in one click.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyOnePageSummary()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1e40af] transition-colors whitespace-nowrap min-h-[40px] cursor-pointer shrink-0"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied Summary' : 'Copy Story Summary'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
