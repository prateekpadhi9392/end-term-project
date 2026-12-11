import React, { useMemo, useState } from 'react';
import { AlertTriangle, Download, Search } from 'lucide-react';
import { ReorderAlertItem } from '../types/supplyChain';

interface ReorderAlertsSectionProps {
  alerts: ReorderAlertItem[];
}

export const ReorderAlertsSection: React.FC<ReorderAlertsSectionProps> = ({ alerts }) => {
  const [onlyBelowReorder, setOnlyBelowReorder] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const belowReorderCount = useMemo(
    () => alerts.filter((a) => a.isBelowReorder).length,
    [alerts]
  );

  const visibleAlerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return alerts.filter((item) => {
      if (onlyBelowReorder && !item.isBelowReorder) return false;
      if (!q) return true;
      return (
        item.product.toLowerCase().includes(q) ||
        item.warehouse.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [alerts, onlyBelowReorder, searchQuery]);

  const handleDownloadAlerts = () => {
    const headers = [
      'SKU',
      'Warehouse',
      'Product',
      'Category',
      'Status',
      'Stock_On_Hand',
      'Reorder_Point',
      'Safety_Stock',
      'Shortfall_Units',
      'Daily_Demand',
      'Lead_Time_Days',
      'Days_Of_Cover',
      'Recommended_Order_Qty',
    ];
    const rows = visibleAlerts.map((a) => [
      a.sku,
      `"${a.warehouse.replace(/"/g, '""')}"`,
      `"${a.product.replace(/"/g, '""')}"`,
      `"${a.category.replace(/"/g, '""')}"`,
      a.severity,
      a.stockOnHand,
      a.reorderPoint,
      a.safetyStock,
      a.shortfall,
      a.dailyDemand,
      a.leadTimeDays,
      a.daysOfCover,
      a.recommendedOrderQty,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'chainpulse_reorder_alerts.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section
      id="alerts"
      aria-label="Items Below Reorder Point"
      className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0 mt-0.5">
            <AlertTriangle className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Items Below Reorder Point ({belowReorderCount} active alerts)
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Warehouse SKUs where Stock on Hand has fallen below Reorder Point, ranked by urgent Days of Cover.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 no-print">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search SKU, item, warehouse..."
              aria-label="Search inventory alerts"
              className="pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-900 placeholder:text-slate-400 min-h-[40px] w-60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/70">
            <button
              type="button"
              onClick={() => setOnlyBelowReorder(true)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                onlyBelowReorder
                  ? 'bg-white text-[#1E3A8A] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Below ROP ({belowReorderCount})
            </button>
            <button
              type="button"
              onClick={() => setOnlyBelowReorder(false)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                !onlyBelowReorder
                  ? 'bg-white text-[#1E3A8A] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All SKUs ({alerts.length})
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadAlerts}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap min-h-[40px] cursor-pointer shadow-2xs"
          >
            <Download className="w-4 h-4 text-slate-500" aria-hidden="true" />
            <span>Download Alerts</span>
          </button>
        </div>
      </div>

      {visibleAlerts.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl text-sm text-slate-500">
          {onlyBelowReorder
            ? 'No warehouse items are below their reorder point for the active filters.'
            : 'No inventory items match your search query.'}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Warehouse &amp; Item</th>
                <th className="py-3 px-4">Days of Cover</th>
                <th className="py-3 px-4 text-right">On Hand</th>
                <th className="py-3 px-4 text-right">Reorder Pt</th>
                <th className="py-3 px-4 text-right">Shortfall</th>
                <th className="py-3 px-4 w-48">Stock vs Reorder Bar</th>
                <th className="py-3 px-4 text-right">Lead Time</th>
                <th className="py-3 px-4 text-right">Suggested PO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleAlerts.map((item) => {
                // Color-coded Days of Cover pill (< 5 days red, 5–10 days amber, > 10 days emerald)
                const coverPillClasses =
                  item.daysOfCover < 5
                    ? 'bg-red-50 text-[#DC2626] border-red-200'
                    : item.daysOfCover <= 10
                      ? 'bg-amber-50 text-[#D97706] border-amber-200'
                      : 'bg-emerald-50 text-[#059669] border-emerald-200';

                const barColor =
                  item.severity === 'Critical'
                    ? 'bg-[#DC2626]'
                    : item.severity === 'Reorder Due'
                      ? 'bg-[#D97706]'
                      : 'bg-[#059669]';

                const safetyMarkerPct =
                  item.reorderPoint > 0
                    ? Math.min(95, Math.round((item.safetyStock / item.reorderPoint) * 100))
                    : 30;

                return (
                  <tr
                    key={`${item.warehouse}-${item.sku}`}
                    className="hover:bg-slate-50/90 transition-colors duration-150"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{item.product}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {item.warehouse} · {item.category} ·{' '}
                        <span className="font-mono text-slate-600">{item.sku}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border tabular-nums ${coverPillClasses}`}
                      >
                        {item.daysOfCover} days
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-900 font-semibold">
                      {item.stockOnHand.toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600">
                      {item.reorderPoint.toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold">
                      {item.shortfall > 0 ? (
                        <span className="text-[#DC2626]">-{item.shortfall.toLocaleString()}</span>
                      ) : (
                        <span className="text-slate-400">0</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="space-y-1">
                        <div className="relative w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${barColor} transition-all duration-300`}
                            style={{ width: `${Math.min(100, item.stockRatioPct)}%` }}
                          />
                          <div
                            className="absolute top-0 bottom-0 w-0.5 bg-slate-700/60"
                            style={{ left: `${safetyMarkerPct}%` }}
                            title={`Safety stock: ${item.safetyStock} units`}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                          <span>{item.stockRatioPct}% of ROP</span>
                          <span>Safety {item.safetyStock}</span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                      {item.leadTimeDays} days
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-[#1E3A8A]">
                      {item.recommendedOrderQty > 0
                        ? `${item.recommendedOrderQty.toLocaleString()} u`
                        : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
