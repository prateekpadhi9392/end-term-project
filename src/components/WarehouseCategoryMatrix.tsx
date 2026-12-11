import React, { useMemo } from 'react';
import { Grid } from 'lucide-react';
import { PurchaseOrder } from '../types/supplyChain';

interface WarehouseCategoryMatrixProps {
  orders: PurchaseOrder[];
  selectedWarehouse: string;
  selectedCategory: string;
  onSelectIntersection: (warehouse: string, category: string) => void;
}

export const WarehouseCategoryMatrix: React.FC<WarehouseCategoryMatrixProps> = ({
  orders,
  selectedWarehouse,
  selectedCategory,
  onSelectIntersection,
}) => {
  const { warehouses, categories, cellMap } = useMemo(() => {
    const whSet = new Set<string>();
    const catSet = new Set<string>();
    const map = new Map<string, { orders: number; otif: number; defects: number; received: number }>();

    for (const o of orders) {
      whSet.add(o.warehouse);
      catSet.add(o.category);
      const key = `${o.warehouse}||${o.category}`;
      const existing = map.get(key) || { orders: 0, otif: 0, defects: 0, received: 0 };
      existing.orders++;
      if (o.otif) existing.otif++;
      existing.defects += o.defectiveUnits;
      existing.received += o.receivedQty;
      map.set(key, existing);
    }

    return {
      warehouses: Array.from(whSet).sort(),
      categories: Array.from(catSet).sort(),
      cellMap: map,
    };
  }, [orders]);

  if (warehouses.length === 0 || categories.length === 0) return null;

  return (
    <section
      aria-label="Warehouse by Category Risk Matrix"
      className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 mt-0.5">
            <Grid className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Warehouse × Category OTIF Risk Matrix
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Click any cell to filter the dashboard to that specific warehouse and product category.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-600 shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-100 border border-emerald-300 inline-block" />
            &gt;=85% On Track
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-100 border border-amber-300 inline-block" />
            75–84% Watch
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-red-100 border border-red-300 inline-block" />
            &lt;75% Critical
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
              <th className="py-2.5 pr-4 text-left">Warehouse</th>
              {categories.map((cat) => (
                <th key={cat} className="py-2.5 px-2 text-center">
                  {cat}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {warehouses.map((wh) => (
              <tr key={wh}>
                <td className="py-3 pr-4 font-semibold text-slate-900 whitespace-nowrap">
                  {wh}
                </td>
                {categories.map((cat) => {
                  const stats = cellMap.get(`${wh}||${cat}`);
                  if (!stats || stats.orders === 0) {
                    return (
                      <td key={cat} className="py-2 px-2 text-center text-xs text-slate-400">
                        —
                      </td>
                    );
                  }
                  const otif = (stats.otif / stats.orders) * 100;
                  const defect = stats.received > 0 ? (stats.defects / stats.received) * 100 : 0;
                  const isSelected = selectedWarehouse === wh && selectedCategory === cat;

                  const toneClass =
                    otif >= 85
                      ? 'bg-emerald-50 text-[#059669] border-emerald-200 hover:bg-emerald-100'
                      : otif >= 75
                        ? 'bg-amber-50 text-[#D97706] border-amber-200 hover:bg-amber-100'
                        : 'bg-red-50 text-[#DC2626] border-red-200 hover:bg-red-100';

                  return (
                    <td key={cat} className="py-2 px-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectIntersection(wh, cat)}
                        className={`w-full rounded-lg border px-3 py-2 text-center transition-all cursor-pointer ${toneClass} ${
                          isSelected ? 'ring-2 ring-[#1E3A8A] ring-offset-1' : ''
                        }`}
                      >
                        <div className="text-sm font-bold tabular-nums">{otif.toFixed(1)}%</div>
                        <div className="text-[11px] text-slate-600 tabular-nums">
                          {stats.orders} POs · {defect.toFixed(1)}% def
                        </div>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
