import React from 'react';
import { Filter, RotateCcw, X } from 'lucide-react';
import { FilterState } from '../types/supplyChain';

interface FilterToolbarProps {
  filters: FilterState;
  onChangeFilter: (key: keyof FilterState, value: string) => void;
  onResetFilters: () => void;
  suppliers: string[];
  warehouses: string[];
  categories: string[];
  modes: string[];
  months: { key: string; label: string }[];
}

export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  filters,
  onChangeFilter,
  onResetFilters,
  suppliers,
  warehouses,
  categories,
  modes,
  months,
}) => {
  const activeChips: { key: keyof FilterState; label: string; value: string }[] = [];
  if (filters.supplier !== 'All') {
    activeChips.push({ key: 'supplier', label: 'Supplier', value: filters.supplier });
  }
  if (filters.warehouse !== 'All') {
    activeChips.push({ key: 'warehouse', label: 'Warehouse', value: filters.warehouse });
  }
  if (filters.category !== 'All') {
    activeChips.push({ key: 'category', label: 'Category', value: filters.category });
  }
  if (filters.transportMode !== 'All') {
    activeChips.push({ key: 'transportMode', label: 'Mode', value: filters.transportMode });
  }
  if (filters.month !== 'All') {
    const found = months.find((m) => m.key === filters.month);
    activeChips.push({ key: 'month', label: 'Month', value: found ? found.label : filters.month });
  }

  return (
    <section
      aria-label="Sticky operational filters"
      className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs no-print"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-end">
          <div>
            <label
              htmlFor="filter-supplier"
              className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1"
            >
              Supplier
            </label>
            <select
              id="filter-supplier"
              value={filters.supplier}
              onChange={(e) => onChangeFilter('supplier', e.target.value)}
              className="w-full min-h-[38px] px-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-medium hover:border-slate-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              <option value="All">All Suppliers ({suppliers.length})</option>
              {suppliers.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-warehouse"
              className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1"
            >
              Warehouse
            </label>
            <select
              id="filter-warehouse"
              value={filters.warehouse}
              onChange={(e) => onChangeFilter('warehouse', e.target.value)}
              className="w-full min-h-[38px] px-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-medium hover:border-slate-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              <option value="All">All Warehouses ({warehouses.length})</option>
              {warehouses.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-category"
              className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1"
            >
              Category
            </label>
            <select
              id="filter-category"
              value={filters.category}
              onChange={(e) => onChangeFilter('category', e.target.value)}
              className="w-full min-h-[38px] px-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-medium hover:border-slate-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              <option value="All">All Categories ({categories.length})</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-mode"
              className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1"
            >
              Transport Mode
            </label>
            <select
              id="filter-mode"
              value={filters.transportMode}
              onChange={(e) => onChangeFilter('transportMode', e.target.value)}
              className="w-full min-h-[38px] px-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-medium hover:border-slate-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              <option value="All">All Modes ({modes.length})</option>
              {modes.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-month"
              className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1"
            >
              Order Month
            </label>
            <select
              id="filter-month"
              value={filters.month}
              onChange={(e) => onChangeFilter('month', e.target.value)}
              className="w-full min-h-[38px] px-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-medium hover:border-slate-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              <option value="All">All Months ({months.length})</option>
              {months.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={onResetFilters}
              disabled={activeChips.length === 0}
              className={`w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap ${
                activeChips.length > 0
                  ? 'border-slate-300 text-slate-800 bg-white hover:bg-slate-50 cursor-pointer shadow-2xs'
                  : 'border-slate-200 text-slate-400 bg-slate-50 cursor-not-allowed'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
          </div>
        </div>

        {/* Active Filter Pills */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
              <Filter className="w-3 h-3" aria-hidden="true" />
              Active filters:
            </span>
            {activeChips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => onChangeFilter(chip.key, 'All')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-50 text-[#1E3A8A] border border-indigo-200 hover:bg-indigo-100 transition-colors cursor-pointer"
              >
                <span className="text-indigo-500">{chip.label}:</span>
                <span className="font-semibold">{chip.value}</span>
                <X className="w-3 h-3 text-indigo-600" aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
