import React, { useMemo, useState } from 'react';
import { RotateCcw, Sliders } from 'lucide-react';
import { OverallKpis, PurchaseOrder, SupplierMetric } from '../types/supplyChain';
import { formatCurrency } from '../utils/analytics';

interface WhatIfSimulatorProps {
  orders: PurchaseOrder[];
  kpis: OverallKpis;
  suppliers: SupplierMetric[];
}

export const WhatIfSimulator: React.FC<WhatIfSimulatorProps> = ({
  orders,
  kpis,
  suppliers,
}) => {
  const [shiftVolumePct, setShiftVolumePct] = useState(25);
  const [delayReductionDays, setDelayReductionDays] = useState(2);
  const [defectCapPct, setDefectCapPct] = useState(1.5);

  const weakestSupplier = suppliers[0] || null;
  const bestSupplier = suppliers.length > 1 ? suppliers[suppliers.length - 1] : null;

  const projection = useMemo(() => {
    if (orders.length === 0) {
      return {
        projectedOtifRate: 0,
        otifGainPts: 0,
        recoveredOrders: 0,
        projectedDefectRate: 0,
        defectsPrevented: 0,
        estimatedSavings: 0,
      };
    }

    let projectedOtifCount = 0;
    let projectedDefects = 0;
    let estimatedSavings = 0;

    const weakestName = weakestSupplier?.supplier;
    const bestOtifProb = bestSupplier ? bestSupplier.otifRate / 100 : 0.9;

    orders.forEach((o, idx) => {
      let nowOnTime = o.onTime;
      let nowInFull = o.inFull;

      // 1. Delay reduction simulation on late orders
      if (!nowOnTime && o.delayDays > 0 && o.delayDays <= delayReductionDays) {
        nowOnTime = true;
        // Expedite / penalty avoidance (~12% of freight on recovered late orders)
        estimatedSavings += o.freightCost * 0.12;
      }

      // 2. Volume shift from weakest supplier (deterministic modulo selection)
      if (
        weakestName &&
        o.supplier === weakestName &&
        shiftVolumePct > 0 &&
        idx % 100 < shiftVolumePct
      ) {
        if (!nowOnTime || !nowInFull) {
          // Shift to top-tier supplier reliability
          const wouldSucceed = (idx % 100) / 100 < bestOtifProb || bestOtifProb >= 0.85;
          if (wouldSucceed) {
            nowOnTime = true;
            nowInFull = true;
          }
        }
      }

      if (nowOnTime && nowInFull) {
        projectedOtifCount++;
      }

      // 3. Defect cap simulation
      const maxAllowedDefects = Math.round(o.receivedQty * (defectCapPct / 100));
      const cappedDefects = Math.min(o.defectiveUnits, maxAllowedDefects);
      const prevented = Math.max(0, o.defectiveUnits - cappedDefects);
      projectedDefects += cappedDefects;
      estimatedSavings += prevented * o.unitCost * 0.65;
    });

    const projectedOtifRate = (projectedOtifCount / orders.length) * 100;
    const otifGainPts = Math.max(0, projectedOtifRate - kpis.otifRate);
    const recoveredOrders = Math.max(0, projectedOtifCount - kpis.otifCount);
    const projectedDefectRate =
      kpis.totalReceivedUnits > 0 ? (projectedDefects / kpis.totalReceivedUnits) * 100 : 0;
    const defectsPrevented = Math.max(0, kpis.totalDefectiveUnits - projectedDefects);

    return {
      projectedOtifRate,
      otifGainPts,
      recoveredOrders,
      projectedDefectRate,
      defectsPrevented,
      estimatedSavings,
    };
  }, [
    orders,
    kpis,
    weakestSupplier,
    bestSupplier,
    shiftVolumePct,
    delayReductionDays,
    defectCapPct,
  ]);

  return (
    <section
      aria-label="What-If Recovery Simulator"
      className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0 mt-0.5">
            <Sliders className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Action Impact Simulator (What-If Scenario)
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Model how reallocating volume from{' '}
              <span className="font-semibold text-slate-700">
                {weakestSupplier?.supplier ?? 'underperforming suppliers'}
              </span>
              , cutting transit delays, and tightening QA gates lifts OTIF and reduces cost.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setShiftVolumePct(25);
            setDelayReductionDays(2);
            setDefectCapPct(1.5);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset Scenario</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Controls */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sim-shift" className="font-semibold text-slate-700">
                Reallocate Weakest Supplier
              </label>
              <span className="font-mono font-bold text-[#1E3A8A] tabular-nums">
                {shiftVolumePct}%
              </span>
            </div>
            <input
              id="sim-shift"
              type="range"
              min={0}
              max={60}
              step={5}
              value={shiftVolumePct}
              onChange={(e) => setShiftVolumePct(Number(e.target.value))}
              className="w-full accent-[#1E3A8A] cursor-pointer"
            />
            <p className="text-[11px] text-slate-500 leading-snug">
              Shift orders from {weakestSupplier?.supplier ?? 'lowest OTIF vendor'} to top-tier partners.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sim-delay" className="font-semibold text-slate-700">
                Trim Transit / Customs Delay
              </label>
              <span className="font-mono font-bold text-[#1E3A8A] tabular-nums">
                -{delayReductionDays}d
              </span>
            </div>
            <input
              id="sim-delay"
              type="range"
              min={0}
              max={5}
              step={1}
              value={delayReductionDays}
              onChange={(e) => setDelayReductionDays(Number(e.target.value))}
              className="w-full accent-[#1E3A8A] cursor-pointer"
            />
            <p className="text-[11px] text-slate-500 leading-snug">
              Pre-clear customs &amp; schedule buffer days on late routes.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sim-defect" className="font-semibold text-slate-700">
                Pre-Dispatch Defect Cap
              </label>
              <span className="font-mono font-bold text-[#1E3A8A] tabular-nums">
                {defectCapPct.toFixed(1)}%
              </span>
            </div>
            <input
              id="sim-defect"
              type="range"
              min={0.5}
              max={4.0}
              step={0.5}
              value={defectCapPct}
              onChange={(e) => setDefectCapPct(Number(e.target.value))}
              className="w-full accent-[#1E3A8A] cursor-pointer"
            />
            <p className="text-[11px] text-slate-500 leading-snug">
              Enforce source inspection gate before carrier pickup.
            </p>
          </div>
        </div>

        {/* Projected Outcomes */}
        <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 gap-3">
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 space-y-1">
            <div className="text-[11px] font-semibold text-[#059669]">Projected OTIF</div>
            <div className="text-xl font-bold text-slate-900 tabular-nums">
              {projection.projectedOtifRate.toFixed(1)}%
            </div>
            <div className="text-[11px] font-semibold text-[#059669] tabular-nums">
              +{projection.otifGainPts.toFixed(1)} pts ({projection.recoveredOrders} POs)
            </div>
          </div>

          <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3.5 space-y-1">
            <div className="text-[11px] font-semibold text-[#2563EB]">Projected Defects</div>
            <div className="text-xl font-bold text-slate-900 tabular-nums">
              {projection.projectedDefectRate.toFixed(2)}%
            </div>
            <div className="text-[11px] font-semibold text-[#2563EB] tabular-nums">
              -{projection.defectsPrevented.toLocaleString()} units saved
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 bg-indigo-50/70 border border-indigo-200 rounded-xl p-3.5 space-y-1">
            <div className="text-[11px] font-semibold text-[#1E3A8A]">Est. Cost Saved</div>
            <div className="text-xl font-bold text-slate-900 tabular-nums">
              {formatCurrency(projection.estimatedSavings)}
            </div>
            <div className="text-[11px] text-slate-600">Rework &amp; expedite</div>
          </div>
        </div>
      </div>
    </section>
  );
};
