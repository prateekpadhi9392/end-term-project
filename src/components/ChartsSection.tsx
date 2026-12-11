import React, { useEffect, useMemo, useState } from 'react';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  ChartData,
  ChartOptions,
  DoughnutController,
  Filler,
  Legend,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Chart, Doughnut, Line } from 'react-chartjs-2';
import {
  BreakdownMetric,
  DelayReasonMetric,
  MonthlyMetric,
  SupplierMetric,
} from '../types/supplyChain';
import { formatCurrency } from '../utils/analytics';

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  BarController,
  DoughnutController,
  PointElement,
  LineElement,
  LineController,
  Filler,
  Tooltip,
  Legend
);

interface ChartsSectionProps {
  monthly: MonthlyMetric[];
  suppliers: SupplierMetric[];
  modes: BreakdownMetric[];
  seasons: BreakdownMetric[];
  delayReasons: DelayReasonMetric[];
  selectedSupplier: string;
  onSelectSupplier: (supplier: string) => void;
  selectedMonth: string;
  onSelectMonth: (monthKey: string) => void;
}

const FONT_FAMILY = 'Inter, system-ui, -apple-system, sans-serif';

export const ChartsSection: React.FC<ChartsSectionProps> = ({
  monthly,
  suppliers,
  modes,
  seasons,
  delayReasons,
  selectedSupplier,
  onSelectSupplier,
  selectedMonth,
  onSelectMonth,
}) => {
  const [costView, setCostView] = useState<'mode' | 'season'>('mode');
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 639px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Takeaways computed directly from chart data
  const worstMonth =
    monthly.length > 0 ? [...monthly].sort((a, b) => a.otifRate - b.otifRate)[0] : null;
  const bestMonth =
    monthly.length > 0 ? [...monthly].sort((a, b) => b.otifRate - a.otifRate)[0] : null;
  const monthlyTakeaway =
    worstMonth && bestMonth && monthly.length > 1
      ? `OTIF dips to ${worstMonth.otifRate.toFixed(1)}% (${worstMonth.otifCount}/${worstMonth.orders} POs) in ${worstMonth.monthLabel} (${worstMonth.season}) vs ${bestMonth.otifRate.toFixed(1)}% peak in ${bestMonth.monthLabel}, while defect rate peaks at ${Math.max(...monthly.map((m) => m.defectRate)).toFixed(2)}%.`
      : monthly[0]
        ? `${monthly[0].monthLabel} records ${monthly[0].otifRate.toFixed(1)}% OTIF (${monthly[0].otifCount}/${monthly[0].orders} POs) and ${monthly[0].defectRate.toFixed(2)}% defect rate.`
        : 'No monthly order records match the current filter.';

  const weakestDelivery = suppliers[0];
  const weakestQuality =
    suppliers.length > 0
      ? [...suppliers].sort((a, b) => b.defectRate - a.defectRate)[0]
      : null;
  const supplierTakeaway =
    weakestDelivery && weakestQuality
      ? `${weakestDelivery.supplier} trails on delivery at ${weakestDelivery.otifRate.toFixed(1)}% OTIF (${weakestDelivery.otifCount}/${weakestDelivery.orders} POs), while ${weakestQuality.supplier} shows the highest defect rate at ${weakestQuality.defectRate.toFixed(2)}% (${weakestQuality.defectiveUnits.toLocaleString()} defective units).`
      : 'No supplier records match the current filter.';

  const activeCostRows = costView === 'mode' ? modes : seasons;
  const costliestRow =
    activeCostRows.length > 0
      ? [...activeCostRows].sort((a, b) => b.freightPctOfValue - a.freightPctOfValue)[0]
      : null;
  const lowestOtifRow =
    activeCostRows.length > 0
      ? [...activeCostRows].sort((a, b) => a.otifRate - b.otifRate)[0]
      : null;
  const modeSeasonTakeaway =
    costliestRow && lowestOtifRow
      ? `${costliestRow.label} carries the highest freight ratio (${costliestRow.freightPctOfValue.toFixed(1)}% of value across ${costliestRow.orders} POs), while ${lowestOtifRow.label} delivers the lowest OTIF at ${lowestOtifRow.otifRate.toFixed(1)}%.`
      : 'No transport or seasonal records available.';

  const topReason = delayReasons[0];
  const secondReason = delayReasons[1];
  const delayTakeaway = topReason
    ? `${topReason.reason} is associated with ${topReason.sharePct.toFixed(1)}% of delayed orders (${topReason.count} POs, averaging ${topReason.avgDelayDays.toFixed(1)}d late)${secondReason ? `, followed by ${secondReason.reason} (${secondReason.sharePct.toFixed(1)}%, ${secondReason.count} POs)` : ''}.`
    : 'Zero delayed shipments recorded in the selected filter slice.';

  // 1. Monthly Trend Line Chart
  const monthlyData: ChartData<'line'> = useMemo(
    () => ({
      labels: monthly.map((m) => m.monthLabel),
      datasets: [
        {
          label: 'OTIF %',
          data: monthly.map((m) => Number(m.otifRate.toFixed(1))),
          borderColor: '#1E3A8A',
          backgroundColor: 'rgba(37, 99, 235, 0.08)',
          fill: true,
          tension: 0.32,
          pointRadius: monthly.map((m) => (selectedMonth === m.monthKey ? 6 : 3.5)),
          pointHoverRadius: 6,
          pointBackgroundColor: monthly.map((m) =>
            selectedMonth === m.monthKey ? '#2563EB' : '#1E3A8A'
          ),
          pointBorderColor: '#FFFFFF',
          pointBorderWidth: 1.5,
          borderWidth: 2.5,
          yAxisID: 'y',
        },
        {
          label: 'On-Time %',
          data: monthly.map((m) => Number(m.onTimeRate.toFixed(1))),
          borderColor: '#059669',
          backgroundColor: 'transparent',
          fill: false,
          tension: 0.32,
          pointRadius: 3,
          pointHoverRadius: 5,
          pointBackgroundColor: '#059669',
          pointBorderColor: '#FFFFFF',
          pointBorderWidth: 1.5,
          borderWidth: 2,
          yAxisID: 'y',
        },
        {
          label: 'Defect Rate %',
          data: monthly.map((m) => Number(m.defectRate.toFixed(2))),
          borderColor: '#DC2626',
          backgroundColor: 'transparent',
          borderDash: [4, 4],
          fill: false,
          tension: 0.32,
          pointRadius: 3,
          pointHoverRadius: 5,
          pointBackgroundColor: '#DC2626',
          pointBorderColor: '#FFFFFF',
          pointBorderWidth: 1.5,
          borderWidth: 2,
          yAxisID: 'y1',
        },
      ],
    }),
    [monthly, selectedMonth]
  );

  const monthlyOptions: ChartOptions<'line'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      onClick: (_evt, elements) => {
        if (elements.length > 0) {
          const idx = elements[0].index;
          const clicked = monthly[idx];
          if (clicked) {
            onSelectMonth(selectedMonth === clicked.monthKey ? 'All' : clicked.monthKey);
          }
        }
      },
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: {
            boxWidth: 10,
            boxHeight: 10,
            usePointStyle: true,
            pointStyle: 'circle',
            padding: 14,
            color: '#475569',
            font: { family: FONT_FAMILY, size: 11, weight: 500 },
          },
        },
        tooltip: {
          backgroundColor: '#0F172A',
          titleColor: '#F8FAFC',
          bodyColor: '#E2E8F0',
          padding: 10,
          cornerRadius: 8,
          titleFont: { family: FONT_FAMILY, size: 12, weight: 600 },
          bodyFont: { family: FONT_FAMILY, size: 11 },
          callbacks: {
            title: (items) => {
              const idx = items[0]?.dataIndex ?? 0;
              const m = monthly[idx];
              return m ? `${m.monthLabel} (${m.season}) · ${m.orders} POs` : '';
            },
            label: (ctx) => {
              const m = monthly[ctx.dataIndex];
              if (!m) return '';
              if (ctx.datasetIndex === 0) {
                return ` OTIF: ${m.otifRate.toFixed(1)}% (${m.otifCount} of ${m.orders} orders)`;
              }
              if (ctx.datasetIndex === 1) {
                return ` On-Time: ${m.onTimeRate.toFixed(1)}% (${m.onTimeCount} of ${m.orders} orders)`;
              }
              return ` Defect Rate: ${m.defectRate.toFixed(2)}% (${m.defectiveUnits.toLocaleString()} of ${m.receivedUnits.toLocaleString()} units)`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: '#64748B',
            font: { family: FONT_FAMILY, size: 11 },
            maxRotation: 0,
            callback: (_val, index) => monthly[index]?.monthLabel.split(' ')[0] ?? '',
          },
        },
        y: {
          min: 40,
          max: 100,
          border: { display: false, dash: [4, 4] },
          grid: { color: '#E2E8F0' },
          ticks: {
            color: '#64748B',
            font: { family: FONT_FAMILY, size: 11 },
            callback: (val) => `${val}%`,
          },
        },
        y1: {
          position: 'right',
          min: 0,
          suggestedMax: 6,
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: '#DC2626',
            font: { family: FONT_FAMILY, size: 11 },
            callback: (val) => `${val}%`,
          },
        },
      },
    }),
    [monthly, selectedMonth, onSelectMonth]
  );

  // 2. Supplier Horizontal Grouped Bar Chart
  const supplierData: ChartData<'bar'> = useMemo(
    () => ({
      labels: suppliers.map((s) => s.supplier),
      datasets: [
        {
          label: 'OTIF %',
          data: suppliers.map((s) => Number(s.otifRate.toFixed(1))),
          backgroundColor: suppliers.map((s) => {
            if (selectedSupplier === s.supplier) return '#1E3A8A';
            if (s.otifRate < 70) return '#DC2626';
            if (s.otifRate < 80) return '#D97706';
            return '#2563EB';
          }),
          borderRadius: 6,
          barPercentage: 0.72,
          categoryPercentage: 0.78,
          xAxisID: 'x',
        },
        {
          label: 'Defect Rate % (×10 scale)',
          data: suppliers.map((s) => Number((s.defectRate * 10).toFixed(1))),
          backgroundColor: '#FCA5A5',
          borderColor: '#DC2626',
          borderWidth: 1,
          borderRadius: 6,
          barPercentage: 0.72,
          categoryPercentage: 0.78,
          xAxisID: 'x',
        },
      ],
    }),
    [suppliers, selectedSupplier]
  );

  const supplierOptions: ChartOptions<'bar'> = useMemo(
    () => ({
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      onClick: (_evt, elements) => {
        if (elements.length > 0) {
          const s = suppliers[elements[0].index];
          if (s) {
            onSelectSupplier(selectedSupplier === s.supplier ? 'All' : s.supplier);
          }
        }
      },
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: {
            boxWidth: 10,
            boxHeight: 10,
            usePointStyle: true,
            pointStyle: 'rectRounded',
            padding: 14,
            color: '#475569',
            font: { family: FONT_FAMILY, size: 11, weight: 500 },
          },
        },
        tooltip: {
          backgroundColor: '#0F172A',
          titleColor: '#F8FAFC',
          bodyColor: '#E2E8F0',
          padding: 10,
          cornerRadius: 8,
          titleFont: { family: FONT_FAMILY, size: 12, weight: 600 },
          bodyFont: { family: FONT_FAMILY, size: 11 },
          callbacks: {
            title: (items) => {
              const s = suppliers[items[0]?.dataIndex ?? 0];
              return s ? `${s.supplier} · ${s.orders} POs (${formatCurrency(s.orderValue)})` : '';
            },
            label: (ctx) => {
              const s = suppliers[ctx.dataIndex];
              if (!s) return '';
              if (ctx.datasetIndex === 0) {
                return ` OTIF: ${s.otifRate.toFixed(1)}% (${s.otifCount} of ${s.orders} orders) · Top delay: ${s.topDelayReason}`;
              }
              return ` Defect Rate: ${s.defectRate.toFixed(2)}% (${s.defectiveUnits.toLocaleString()} of ${s.receivedUnits.toLocaleString()} units)`;
            },
          },
        },
      },
      scales: {
        x: {
          min: 0,
          max: 100,
          border: { display: false, dash: [4, 4] },
          grid: { color: '#E2E8F0' },
          ticks: {
            color: '#64748B',
            font: { family: FONT_FAMILY, size: 11 },
            callback: (val) => `${val}%`,
          },
        },
        y: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: '#1E293B',
            font: { family: FONT_FAMILY, size: 11, weight: 500 },
          },
        },
      },
    }),
    [suppliers, selectedSupplier, onSelectSupplier]
  );

  // 3. Transport Mode / Season Combo Chart (Bar + Line)
  const modeSeasonData: ChartData<'bar' | 'line'> = useMemo(
    () => ({
      labels: activeCostRows.map((r) => r.label),
      datasets: [
        {
          type: 'line' as const,
          label: 'OTIF %',
          data: activeCostRows.map((r) => Number(r.otifRate.toFixed(1))),
          borderColor: '#059669',
          backgroundColor: '#059669',
          borderWidth: 2.5,
          pointRadius: 5,
          pointHoverRadius: 7,
          pointBackgroundColor: '#059669',
          pointBorderColor: '#FFFFFF',
          pointBorderWidth: 2,
          tension: 0.25,
          yAxisID: 'yOtif',
          order: 0,
        },
        {
          type: 'bar' as const,
          label: 'Freight % of Value',
          data: activeCostRows.map((r) => Number(r.freightPctOfValue.toFixed(1))),
          backgroundColor: '#2563EB',
          hoverBackgroundColor: '#1E3A8A',
          borderRadius: 6,
          barPercentage: 0.48,
          yAxisID: 'yFreight',
          order: 1,
        },
      ],
    }),
    [activeCostRows]
  );

  const modeSeasonOptions: ChartOptions<'bar' | 'line'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: {
            boxWidth: 10,
            boxHeight: 10,
            usePointStyle: true,
            padding: 14,
            color: '#475569',
            font: { family: FONT_FAMILY, size: 11, weight: 500 },
          },
        },
        tooltip: {
          backgroundColor: '#0F172A',
          titleColor: '#F8FAFC',
          bodyColor: '#E2E8F0',
          padding: 10,
          cornerRadius: 8,
          titleFont: { family: FONT_FAMILY, size: 12, weight: 600 },
          bodyFont: { family: FONT_FAMILY, size: 11 },
          callbacks: {
            title: (items) => {
              const r = activeCostRows[items[0]?.dataIndex ?? 0];
              return r ? `${r.label} · ${r.orders} POs` : '';
            },
            label: (ctx) => {
              const r = activeCostRows[ctx.dataIndex];
              if (!r) return '';
              if (ctx.datasetIndex === 0) {
                return ` OTIF: ${r.otifRate.toFixed(1)}% (${r.otifCount} of ${r.orders} POs)`;
              }
              return ` Freight: ${r.freightPctOfValue.toFixed(1)}% of value (${formatCurrency(r.freightCost)} total · ${formatCurrency(r.avgFreightPerOrder)}/PO)`;
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: '#1E293B',
            font: { family: FONT_FAMILY, size: 11, weight: 500 },
          },
        },
        yFreight: {
          position: 'left',
          min: 0,
          suggestedMax: 16,
          border: { display: false, dash: [4, 4] },
          grid: { color: '#E2E8F0' },
          ticks: {
            color: '#2563EB',
            font: { family: FONT_FAMILY, size: 11 },
            callback: (val) => `${val}%`,
          },
        },
        yOtif: {
          position: 'right',
          min: 40,
          max: 100,
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: '#059669',
            font: { family: FONT_FAMILY, size: 11 },
            callback: (val) => `${val}%`,
          },
        },
      },
    }),
    [activeCostRows]
  );

  // 4. Delay Reason Composition (Doughnut Chart)
  const delaySlice = useMemo(() => delayReasons.slice(0, 6), [delayReasons]);
  const totalLateOrders = useMemo(
    () => delaySlice.reduce((sum, item) => sum + item.count, 0),
    [delaySlice]
  );

  const delayColors = ['#1E3A8A', '#D97706', '#DC2626', '#2563EB', '#059669', '#64748B'];

  const delayData: ChartData<'doughnut'> = useMemo(
    () => ({
      labels: delaySlice.map((d) => `${d.reason} (${d.sharePct.toFixed(0)}%)`),
      datasets: [
        {
          label: 'Late Orders',
          data: delaySlice.map((d) => d.count),
          backgroundColor: delaySlice.map((_, i) => delayColors[i % delayColors.length]),
          borderColor: '#FFFFFF',
          borderWidth: 2,
          hoverOffset: 6,
        },
      ],
    }),
    [delaySlice]
  );

  const delayOptions: ChartOptions<'doughnut'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      cutout: '62%',
      plugins: {
        legend: {
          position: isMobile ? 'bottom' : 'right',
          align: 'center',
          labels: {
            boxWidth: 10,
            boxHeight: 10,
            usePointStyle: true,
            pointStyle: 'circle',
            padding: isMobile ? 8 : 12,
            color: '#334155',
            font: { family: FONT_FAMILY, size: 11, weight: 500 },
          },
        },
        tooltip: {
          backgroundColor: '#0F172A',
          titleColor: '#F8FAFC',
          bodyColor: '#E2E8F0',
          padding: 10,
          cornerRadius: 8,
          titleFont: { family: FONT_FAMILY, size: 12, weight: 600 },
          bodyFont: { family: FONT_FAMILY, size: 11 },
          callbacks: {
            title: (items) => {
              const d = delaySlice[items[0]?.dataIndex ?? 0];
              return d ? `${d.reason}` : '';
            },
            label: (ctx) => {
              const d = delaySlice[ctx.dataIndex];
              if (!d) return '';
              return ` ${d.count} late POs (${d.sharePct.toFixed(1)}% of delays) · avg ${d.avgDelayDays.toFixed(1)}d late · ${formatCurrency(d.freightCost)} freight`;
            },
          },
        },
      },
    }),
    [delaySlice, isMobile]
  );

  return (
    <section id="charts" aria-label="Supply chain analytical charts" className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Operational Analytics &amp; Risk Attribution
          </h2>
          <p className="text-sm text-slate-500">
            Hover any bar or point for exact order counts alongside rates. Click a month or supplier to cross-filter.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* CHART 1: Monthly Multi-Series Line */}
        <article className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Monthly OTIF, On-Time &amp; Defect Trajectory
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any monthly data point to filter the dashboard to that month
            </p>
          </div>

          <div className="h-[250px] w-full">
            {monthly.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No monthly data matches the current filters.
              </div>
            ) : (
              <Line data={monthlyData} options={monthlyOptions} />
            )}
          </div>

          <div className="bg-[#F1F5F9] border-l-[3px] border-[#2563EB] rounded-r-lg px-3.5 py-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <strong className="font-semibold text-slate-900">Key Takeaway:</strong> {monthlyTakeaway}
          </div>
        </article>

        {/* CHART 2: Supplier Horizontal Grouped Bar */}
        <article className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Supplier Delivery (OTIF %) &amp; Defect Exposure
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Sorted weakest OTIF first · Click any supplier bar to isolate their orders
            </p>
          </div>

          <div className="h-[250px] w-full">
            {suppliers.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No supplier data matches the current filters.
              </div>
            ) : (
              <Bar data={supplierData} options={supplierOptions} />
            )}
          </div>

          <div className="bg-[#F1F5F9] border-l-[3px] border-[#DC2626] rounded-r-lg px-3.5 py-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <strong className="font-semibold text-slate-900">Key Takeaway:</strong> {supplierTakeaway}
          </div>
        </article>

        {/* CHART 3: Transport Mode & Season Combo */}
        <article className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {costView === 'mode' ? 'Transport Mode' : 'Seasonal'} Reliability vs Freight Cost
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Freight % of order value (bars) compared against OTIF % (line)
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/70">
              <button
                type="button"
                onClick={() => setCostView('mode')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  costView === 'mode'
                    ? 'bg-white text-[#1E3A8A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Mode
              </button>
              <button
                type="button"
                onClick={() => setCostView('season')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  costView === 'season'
                    ? 'bg-white text-[#1E3A8A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By Season
              </button>
            </div>
          </div>

          <div className="h-[250px] w-full">
            {activeCostRows.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No mode or seasonal data matches the current filters.
              </div>
            ) : (
              <Chart type="bar" data={modeSeasonData} options={modeSeasonOptions} />
            )}
          </div>

          <div className="bg-[#F1F5F9] border-l-[3px] border-[#059669] rounded-r-lg px-3.5 py-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <strong className="font-semibold text-slate-900">Key Takeaway:</strong> {modeSeasonTakeaway}
          </div>
        </article>

        {/* CHART 4: Delay Reason Composition (Doughnut) */}
        <article className="bg-white border border-slate-200 rounded-xl shadow-sm p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Delay Reason Composition ({totalLateOrders.toLocaleString()} Late POs)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Share of delayed shipments across logged delay reasons
            </p>
          </div>

          <div className="h-[250px] w-full">
            {delaySlice.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                Zero late orders recorded in the active selection.
              </div>
            ) : (
              <Doughnut data={delayData} options={delayOptions} />
            )}
          </div>

          <div className="bg-[#F1F5F9] border-l-[3px] border-[#D97706] rounded-r-lg px-3.5 py-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <strong className="font-semibold text-slate-900">Key Takeaway:</strong> {delayTakeaway}
          </div>
        </article>
      </div>
    </section>
  );
};
