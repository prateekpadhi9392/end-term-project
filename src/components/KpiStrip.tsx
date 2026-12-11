import React from 'react';
import { OverallKpis } from '../types/supplyChain';
import { formatCurrency } from '../utils/analytics';

interface KpiStripProps {
  kpis: OverallKpis;
}

type StatusTone = 'healthy' | 'watch' | 'critical' | 'primary';

const TONE_CLASSES: Record<
  StatusTone,
  {
    topBar: string;
    badgeBg: string;
    barFill: string;
    deltaText: string;
  }
> = {
  healthy: {
    topBar: 'bg-[#059669]',
    badgeBg: 'bg-emerald-50 text-[#059669] border-emerald-200',
    barFill: 'bg-[#059669]',
    deltaText: 'text-[#059669]',
  },
  watch: {
    topBar: 'bg-[#D97706]',
    badgeBg: 'bg-amber-50 text-[#D97706] border-amber-200',
    barFill: 'bg-[#D97706]',
    deltaText: 'text-[#D97706]',
  },
  critical: {
    topBar: 'bg-[#DC2626]',
    badgeBg: 'bg-red-50 text-[#DC2626] border-red-200',
    barFill: 'bg-[#DC2626]',
    deltaText: 'text-[#DC2626]',
  },
  primary: {
    topBar: 'bg-[#1E3A8A]',
    badgeBg: 'bg-indigo-50 text-[#1E3A8A] border-indigo-200',
    barFill: 'bg-[#2563EB]',
    deltaText: 'text-[#1E3A8A]',
  },
};

export const KpiStrip: React.FC<KpiStripProps> = ({ kpis }) => {
  // 1. OTIF % (Target >= 85%)
  const otifTone: StatusTone =
    kpis.otifRate >= 85 ? 'healthy' : kpis.otifRate >= 75 ? 'watch' : 'critical';
  const otifLabel =
    kpis.otifRate >= 85 ? 'On Track' : kpis.otifRate >= 75 ? 'Needs Attention' : 'Critical';
  const otifDelta = kpis.otifRate - 85;

  // 2. On-Time % (Target >= 88%)
  const onTimeTone: StatusTone =
    kpis.onTimeRate >= 88 ? 'healthy' : kpis.onTimeRate >= 78 ? 'watch' : 'critical';
  const onTimeLabel =
    kpis.onTimeRate >= 88 ? 'On Track' : kpis.onTimeRate >= 78 ? 'Needs Attention' : 'Critical';
  const onTimeDelta = kpis.onTimeRate - 88;

  // 3. In-Full % (Target >= 92%)
  const inFullTone: StatusTone =
    kpis.inFullRate >= 92 ? 'healthy' : kpis.inFullRate >= 85 ? 'watch' : 'critical';
  const inFullLabel =
    kpis.inFullRate >= 92 ? 'On Track' : kpis.inFullRate >= 85 ? 'Needs Attention' : 'Critical';
  const inFullDelta = kpis.inFullRate - 92;

  // 4. Defect Rate % (Cap <= 1.5%)
  const defectTone: StatusTone =
    kpis.defectRate <= 1.5 ? 'healthy' : kpis.defectRate <= 2.5 ? 'watch' : 'critical';
  const defectLabel =
    kpis.defectRate <= 1.5 ? 'On Track' : kpis.defectRate <= 2.5 ? 'Needs Attention' : 'Critical';
  const defectDelta = kpis.defectRate - 1.5;

  // 5. Order & Freight Value (Freight <= 7.5% of order value)
  const freightTone: StatusTone =
    kpis.freightPctOfValue <= 7.5
      ? kpis.belowSafetyCount > 0
        ? 'watch'
        : 'primary'
      : 'critical';
  const freightLabel =
    kpis.belowSafetyCount > 0
      ? `${kpis.belowSafetyCount} Stock Critical`
      : kpis.freightPctOfValue <= 7.5
        ? 'On Track'
        : 'Freight High';

  return (
    <section
      id="kpis"
      aria-label="Key supply chain performance indicators"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
    >
      {/* 1. OTIF % */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col justify-between">
        <div className={`h-1 w-full ${TONE_CLASSES[otifTone].topBar}`} />
        <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">OTIF %</span>
            <span
              className={`px-2 py-0.5 text-[11px] font-semibold rounded-full border ${TONE_CLASSES[otifTone].badgeBg}`}
            >
              {otifLabel}
            </span>
          </div>

          <div>
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {kpis.otifRate.toFixed(1)}%
            </div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              {kpis.otifCount.toLocaleString()} / {kpis.totalOrders.toLocaleString()} orders
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${TONE_CLASSES[otifTone].barFill}`}
                style={{ width: `${Math.min(100, Math.max(2, kpis.otifRate))}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] tabular-nums">
              <span className="text-slate-400">Target 85.0%</span>
              <span className={`font-semibold ${TONE_CLASSES[otifTone].deltaText}`}>
                {otifDelta >= 0 ? '+' : ''}
                {otifDelta.toFixed(1)} pts
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. On-Time % */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col justify-between">
        <div className={`h-1 w-full ${TONE_CLASSES[onTimeTone].topBar}`} />
        <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">On-Time %</span>
            <span
              className={`px-2 py-0.5 text-[11px] font-semibold rounded-full border ${TONE_CLASSES[onTimeTone].badgeBg}`}
            >
              {onTimeLabel}
            </span>
          </div>

          <div>
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {kpis.onTimeRate.toFixed(1)}%
            </div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              {kpis.lateOrderCount.toLocaleString()} late · {kpis.avgDelayDaysLateOrders.toFixed(1)}d avg delay
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${TONE_CLASSES[onTimeTone].barFill}`}
                style={{ width: `${Math.min(100, Math.max(2, kpis.onTimeRate))}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] tabular-nums">
              <span className="text-slate-400">Target 88.0%</span>
              <span className={`font-semibold ${TONE_CLASSES[onTimeTone].deltaText}`}>
                {onTimeDelta >= 0 ? '+' : ''}
                {onTimeDelta.toFixed(1)} pts
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. In-Full % */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col justify-between">
        <div className={`h-1 w-full ${TONE_CLASSES[inFullTone].topBar}`} />
        <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">In-Full %</span>
            <span
              className={`px-2 py-0.5 text-[11px] font-semibold rounded-full border ${TONE_CLASSES[inFullTone].badgeBg}`}
            >
              {inFullLabel}
            </span>
          </div>

          <div>
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {kpis.inFullRate.toFixed(1)}%
            </div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              {kpis.inFullCount.toLocaleString()} / {kpis.totalOrders.toLocaleString()} complete POs
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${TONE_CLASSES[inFullTone].barFill}`}
                style={{ width: `${Math.min(100, Math.max(2, kpis.inFullRate))}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] tabular-nums">
              <span className="text-slate-400">Target 92.0%</span>
              <span className={`font-semibold ${TONE_CLASSES[inFullTone].deltaText}`}>
                {inFullDelta >= 0 ? '+' : ''}
                {inFullDelta.toFixed(1)} pts
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Defect Rate % */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col justify-between">
        <div className={`h-1 w-full ${TONE_CLASSES[defectTone].topBar}`} />
        <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">Defect Rate %</span>
            <span
              className={`px-2 py-0.5 text-[11px] font-semibold rounded-full border ${TONE_CLASSES[defectTone].badgeBg}`}
            >
              {defectLabel}
            </span>
          </div>

          <div>
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {kpis.defectRate.toFixed(2)}%
            </div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              {kpis.totalDefectiveUnits.toLocaleString()} of {kpis.totalReceivedUnits.toLocaleString()} units
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${TONE_CLASSES[defectTone].barFill}`}
                style={{ width: `${Math.min(100, Math.max(4, (kpis.defectRate / 5) * 100))}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] tabular-nums">
              <span className="text-slate-400">Cap &lt;= 1.50%</span>
              <span className={`font-semibold ${TONE_CLASSES[defectTone].deltaText}`}>
                {defectDelta >= 0 ? '+' : ''}
                {defectDelta.toFixed(2)} pts
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Order & Freight Value */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col justify-between">
        <div className={`h-1 w-full ${TONE_CLASSES[freightTone].topBar}`} />
        <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-600">Order &amp; Freight</span>
            <span
              className={`px-2 py-0.5 text-[11px] font-semibold rounded-full border ${TONE_CLASSES[freightTone].badgeBg}`}
            >
              {freightLabel}
            </span>
          </div>

          <div>
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
              {formatCurrency(kpis.totalOrderValue)}
            </div>
            <div className="mt-1 text-xs text-slate-500 tabular-nums">
              Freight {formatCurrency(kpis.totalFreightCost)} ({kpis.freightPctOfValue.toFixed(1)}%)
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${TONE_CLASSES[freightTone].barFill}`}
                style={{ width: `${Math.min(100, Math.max(4, (kpis.freightPctOfValue / 15) * 100))}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] tabular-nums">
              <span className="text-slate-400">Freight Cap 7.5%</span>
              <span className="font-semibold text-slate-700">
                {kpis.belowReorderCount} Below ROP
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
