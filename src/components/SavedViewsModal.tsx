import React, { useState } from 'react';
import { Bookmark, Trash2, X } from 'lucide-react';
import { SavedStoryView } from '../firebase';
import { FilterState } from '../types/supplyChain';

interface SavedViewsModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedViews: SavedStoryView[];
  loading: boolean;
  currentFilters: FilterState;
  currentHeadline: string;
  currentOtif: number;
  datasetName: string;
  onSaveCurrent: (title: string) => Promise<void>;
  onApplyView: (view: SavedStoryView) => void;
  onDeleteView: (viewId: string) => Promise<void>;
}

export const SavedViewsModal: React.FC<SavedViewsModalProps> = ({
  isOpen,
  onClose,
  savedViews,
  loading,
  currentFilters,
  currentHeadline,
  currentOtif,
  datasetName,
  onSaveCurrent,
  onApplyView,
  onDeleteView,
}) => {
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter a short name for this story view.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSaveCurrent(title.trim());
      setTitle('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save view.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="saved-views-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 space-y-5 shadow-lg max-h-[85vh] flex flex-col">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="saved-views-title" className="text-lg font-semibold text-slate-900">
              Saved Story Views
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Save filter combinations and executive OTIF snapshots to your Google account.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved views dialog"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="text-xs font-semibold text-slate-700">
            Save Current Slice ({currentOtif.toFixed(1)}% OTIF · {datasetName})
          </div>
          <p className="text-xs text-slate-500 line-clamp-2">{currentHeadline}</p>
          <div className="text-[11px] text-slate-500 tabular-nums">
            Supplier: {currentFilters.supplier} · Warehouse: {currentFilters.warehouse} · Category:{' '}
            {currentFilters.category} · Mode: {currentFilters.transportMode} · Month:{' '}
            {currentFilters.month}
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              placeholder="e.g. Meridian Metals Monsoon Risk"
              className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1e40af] disabled:opacity-60 cursor-pointer min-h-[40px] whitespace-nowrap"
            >
              <Bookmark className="w-4 h-4" aria-hidden="true" />
              <span>{saving ? 'Saving...' : 'Save View'}</span>
            </button>
          </div>
          {error && <p className="text-xs text-[#DC2626]">{error}</p>}
        </form>

        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {loading ? (
            <div className="py-8 text-center text-sm text-slate-500">Loading saved views...</div>
          ) : savedViews.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
              No saved story views yet. Save your active filter slice above.
            </div>
          ) : (
            savedViews.map((view) => (
              <div
                key={view.id}
                className="border border-slate-200 rounded-xl p-3.5 flex items-start justify-between gap-3 hover:bg-slate-50 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => {
                    onApplyView(view);
                    onClose();
                  }}
                  className="text-left flex-1 cursor-pointer space-y-1"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{view.title}</span>
                    <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-indigo-50 text-[#1E3A8A] border border-indigo-200 tabular-nums">
                      {view.otifRate.toFixed(1)}% OTIF
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-1">{view.headline}</p>
                  <div className="text-[11px] text-slate-400">
                    {view.supplier} · {view.warehouse} · {view.category} · {view.transportMode}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => void onDeleteView(view.id)}
                  aria-label={`Delete ${view.title}`}
                  className="p-2 text-slate-400 hover:text-[#DC2626] rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
