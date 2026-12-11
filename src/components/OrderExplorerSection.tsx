import React, { useMemo, useState } from 'react';
import { ArrowUpDown, ChevronLeft, ChevronRight, ClipboardList, Search } from 'lucide-react';
import { PurchaseOrder } from '../types/supplyChain';
import { formatCurrency } from '../utils/analytics';

interface OrderExplorerSectionProps {
  orders: PurchaseOrder[];
}

type StatusFilter = 'all' | 'missed_otif' | 'late' | 'short' | 'defective';
type SortField = 'orderDate' | 'orderValue' | 'delayDays' | 'defectiveUnits';

const PAGE_SIZE = 15;

export const OrderExplorerSection: React.FC<OrderExplorerSectionProps> = ({ orders }) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('missed_otif');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('delayDays');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter === 'missed_otif' && o.otif) return false;
      if (statusFilter === 'late' && o.onTime) return false;
      if (statusFilter === 'short' && o.inFull) return false;
      if (statusFilter === 'defective' && o.defectiveUnits === 0) return false;

      if (!q) return true;
      return (
        o.poId.toLowerCase().includes(q) ||
        o.supplier.toLowerCase().includes(q) ||
        o.product.toLowerCase().includes(q) ||
        o.warehouse.toLowerCase().includes(q) ||
        o.delayReason.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, searchQuery]);

  const sorted = useMemo(() => {
    const copy = [...filtered];
    copy.sort((a, b) => {
      let diff = 0;
      if (sortField === 'orderDate') {
        diff = a.orderDate.localeCompare(b.orderDate);
      } else {
        diff = a[sortField] - b[sortField];
      }
      return sortDir === 'asc' ? diff : -diff;
    });
    return copy;
  }, [filtered, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = sorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('desc');
    }
    setPage(1);
  };

  return (
    <section
      id="orders"
      aria-label="Purchase Order Ledger"
      className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-5"
    >
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 mt-0.5">
            <ClipboardList className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Purchase Order Drilldown ({sorted.length.toLocaleString()} matching POs)
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Inspect individual purchase orders behind the KPIs—filter by exception type, search PO IDs, and sort by delay or value.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search PO ID, supplier, reason..."
              aria-label="Search purchase orders"
              className="pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-900 placeholder:text-slate-400 min-h-[40px] w-60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/70">
            {(
              [
                ['missed_otif', 'Missed OTIF'],
                ['late', 'Late'],
                ['short', 'Short-Shipped'],
                ['defective', 'With Defects'],
                ['all', 'All POs'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setStatusFilter(key);
                  setPage(1);
                }}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === key
                    ? 'bg-white text-[#1E3A8A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {pageRows.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-slate-200 rounded-xl text-sm text-slate-500">
          No purchase orders match this exception filter and search query.
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">PO &amp; Item</th>
                  <th className="py-3 px-4">Supplier &amp; Hub</th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('orderDate')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      <span>Order Date</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">Mode</th>
                  <th className="py-3 px-4 text-right">Qty (Rec/Ord)</th>
                  <th className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('defectiveUnits')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      <span>Defects</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('delayDays')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      <span>Delay</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">Reason</th>
                  <th className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('orderValue')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      <span>Value</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">OTIF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pageRows.map((o) => (
                  <tr key={o.poId} className="hover:bg-slate-50/90 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-mono text-xs font-semibold text-[#1E3A8A]">{o.poId}</div>
                      <div className="text-xs font-medium text-slate-900">{o.product}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-xs font-semibold text-slate-800">{o.supplier}</div>
                      <div className="text-[11px] text-slate-500">{o.warehouse}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {o.orderDate}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">{o.transportMode}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                      <span className={!o.inFull ? 'text-[#D97706] font-semibold' : 'text-slate-900'}>
                        {o.receivedQty}
                      </span>
                      <span className="text-slate-400"> / {o.orderedQty}</span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                      <span className={o.defectiveUnits > 0 ? 'text-[#DC2626] font-semibold' : 'text-slate-400'}>
                        {o.defectiveUnits}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                      {o.delayDays > 0 ? (
                        <span className="text-[#DC2626] font-semibold">+{o.delayDays}d</span>
                      ) : (
                        <span className="text-[#059669]">On time</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{o.delayReason}</td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-medium text-slate-900 tabular-nums">
                      {formatCurrency(o.orderValue)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          o.otif
                            ? 'bg-emerald-50 text-[#059669] border-emerald-200'
                            : 'bg-red-50 text-[#DC2626] border-red-200'
                        }`}
                      >
                        {o.otif ? 'OTIF' : 'Missed'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
            <span className="tabular-nums">
              Showing {(safePage - 1) * PAGE_SIZE + 1}–
              {Math.min(safePage * PAGE_SIZE, sorted.length)} of {sorted.length.toLocaleString()} orders
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-200 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>
              <span className="font-mono tabular-nums px-2">
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-200 rounded-lg bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
};
