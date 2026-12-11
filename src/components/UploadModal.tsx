import React, { useRef, useState } from 'react';
import { FileSpreadsheet, RotateCcw, Upload, X } from 'lucide-react';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFileSelected: (file: File) => Promise<void>;
  onRestoreBuiltIn: () => void;
  isBuiltIn: boolean;
}

export const UploadModal: React.FC<UploadModalProps> = ({
  isOpen,
  onClose,
  onFileSelected,
  onRestoreBuiltIn,
  isBuiltIn,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const processFile = async (file: File) => {
    setError(null);
    setLoading(true);
    try {
      await onFileSelected(file);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not parse the uploaded file.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-5 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="upload-modal-title" className="text-lg font-semibold text-slate-900">
              Upload Supply Chain Dataset
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Supports <span className="font-mono text-xs">.xlsx</span>,{' '}
              <span className="font-mono text-xs">.xls</span> (Purchase_Orders &amp; Inventory sheets), or{' '}
              <span className="font-mono text-xs">.csv</span> purchase order files.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload dialog"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void processFile(file);
          }}
          onClick={() => inputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
            dragOver
              ? 'border-slate-900 bg-slate-50'
              : 'border-slate-300 hover:border-slate-400 bg-slate-50/50'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void processFile(file);
            }}
          />
          <FileSpreadsheet className="w-8 h-8 text-slate-500 mx-auto mb-3" aria-hidden="true" />
          <div className="text-sm font-medium text-slate-900">
            {loading ? 'Parsing workbook...' : 'Drop Supply_Chain_Dataset.xlsx here or click to browse'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            All parsing runs locally in your browser. Zero data leaves your device.
          </p>
        </div>

        {error && (
          <div className="p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
            {error}
          </div>
        )}

        <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-600 space-y-1">
          <div className="font-semibold text-slate-800">Recognized Columns</div>
          <p>
            Purchase Orders: Supplier, Category, Product, Warehouse, Transport_Mode, Ordered_Qty, Received_Qty, Defective_Units, Order_Value / Unit_Cost, Freight_Cost, Order_Date, Promised_Date, Actual_Date, Delay_Reason.
          </p>
          <p>
            Inventory: SKU, Product, Category, Warehouse, Stock_On_Hand, Daily_Demand, Lead_Time_Days, Safety_Stock, Reorder_Point.
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          {!isBuiltIn ? (
            <button
              type="button"
              onClick={() => {
                onRestoreBuiltIn();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer min-h-[40px]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restore Built-in 2,000 POs</span>
            </button>
          ) : (
            <span className="text-xs text-slate-500">Currently viewing built-in 2,000 PO dataset</span>
          )}

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer min-h-[40px]"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Select File</span>
          </button>
        </div>
      </div>
    </div>
  );
};
