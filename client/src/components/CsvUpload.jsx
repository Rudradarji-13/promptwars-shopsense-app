import React, { useState, useEffect, useRef } from 'react';
import { API_BASE } from '../constants.js';

/**
 * Professional CSV Bulk Upload modal with dropzone and structured error table.
 *
 * @param {{
 *   onUpload: (csvText: string, fileName?: string) => Promise<{ added: number, message?: string, errors: Array<{ row: number, field?: string, value?: string, reason?: string, message?: string }> }>,
 *   onClose: () => void
 * }} props
 */
export function CsvUpload({ onUpload, onClose }) {
  const [csvText, setCsvText] = useState('');
  const [fileName, setFileName] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [clientError, setClientError] = useState(null);

  const fileInputRef = useRef(null);
  const modalRef = useRef(null);

  // Close on Escape & trap focus
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Tab' && modalRef.current) {
        const focusable = modalRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleFile = (file) => {
    setClientError(null);
    setResult(null);

    if (!file) return;

    if (!file.name.endsWith('.csv') && file.type !== 'text/csv') {
      const ext = file.name.split('.').pop() || 'unknown';
      setClientError(`This is a .${ext} file. Please upload a .csv file.`);
      return;
    }

    if (file.size > 1 * 1024 * 1024) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
      setClientError(`File is ${sizeMB} MB. Maximum allowed is 1 MB.`);
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      setCsvText(e.target.result || '');
    };
    reader.onerror = () => {
      setClientError('Failed to read the file.');
    };
    reader.readAsText(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!csvText.trim()) {
      setClientError('The file is empty.');
      return;
    }

    setUploading(true);
    setClientError(null);
    try {
      const res = await onUpload(csvText, fileName);
      setResult(res);
    } catch (err) {
      setClientError(err.message || 'Failed to upload CSV');
      if (err.errors) {
        setResult({ added: 0, errors: err.errors, message: err.message });
      }
    } finally {
      setUploading(false);
    }
  };

  const parseRowError = (err) => {
    const row = err.row ?? '—';
    const field = err.field || 'General';
    const value = err.value ?? '—';
    const reason = err.reason || err.message || 'Validation error';
    return { row, field, value, reason };
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-modal-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        className="relative w-full max-w-2xl bg-white rounded-lg border border-slate-200 shadow-xl overflow-hidden my-6"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 id="csv-modal-title" className="text-sm font-semibold text-slate-900">
              Bulk upload inventory
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Import items from a CSV file. Invalid rows are skipped and reported below.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            <span aria-hidden="true" className="text-xl leading-none">×</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Expected Columns strip */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-600 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800">Expected columns:</span>
              <a
                href={`${API_BASE}/inventory/csv/sample`}
                download="shopsense-sample.csv"
                className="text-xs font-semibold text-teal-700 hover:text-teal-800 underline focus:outline-none focus-visible:ring-1 focus-visible:ring-teal-600"
              >
                Download sample CSV
              </a>
            </div>
            <code className="block font-mono text-[11px] text-slate-700 break-all">
              name, qty, price, expiry date, avg daily sales
            </code>
          </div>

          {clientError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs text-red-700" role="alert">
              {clientError}
            </div>
          )}

          {/* Clean Dropzone */}
          <div
            onDrop={handleDrop}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            className={`border border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer ${
              isDragging ? 'border-teal-600 bg-teal-50/30' : 'border-slate-300 hover:border-slate-400 bg-slate-50/50'
            }`}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => e.target.files && handleFile(e.target.files[0])}
            />
            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-800">
                {fileName ? fileName : 'Click to select CSV or drag file here'}
              </p>
              <p className="text-[11px] text-slate-500">Maximum file size: 1 MB</p>
            </div>
          </div>

          {/* Or Paste CSV Area */}
          <div>
            <label htmlFor="csv-paste-area" className="block text-xs font-semibold text-slate-700 mb-1">
              Or paste CSV text:
            </label>
            <textarea
              id="csv-paste-area"
              rows={3}
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value);
                setFileName('');
              }}
              placeholder="name,qty,price,expiry date,avg daily sales"
              className="w-full p-2.5 font-mono text-xs rounded-md border border-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
            />
          </div>

          {/* Import Result Panel */}
          {result && (
            <div className="space-y-3" aria-live="polite">
              {/* Summary line */}
              <div
                className={`p-3 rounded-md text-xs font-medium border ${
                  result.added > 0
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-800'
                }`}
              >
                {result.message ||
                  (result.added > 0
                    ? `Successfully imported ${result.added} items.`
                    : '0 rows imported.')}
              </div>

              {result.errors && result.errors.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-800">
                    Skipped rows ({result.errors.length}):
                  </div>
                  <div className="border border-slate-200 rounded-md overflow-x-auto max-h-48">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-50 text-[11px] font-semibold text-slate-600 border-b border-slate-200">
                        <tr>
                          <th className="py-2 px-3">Row</th>
                          <th className="py-2 px-3">Field</th>
                          <th className="py-2 px-3">Value</th>
                          <th className="py-2 px-3">Reason</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                        {result.errors.map((err, idx) => {
                          const parsed = parseRowError(err);
                          return (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="py-1.5 px-3 font-semibold text-slate-800">{parsed.row}</td>
                              <td className="py-1.5 px-3 text-slate-700 font-sans">{parsed.field}</td>
                              <td className="py-1.5 px-3 text-slate-500 break-all">{parsed.value}</td>
                              <td className="py-1.5 px-3 text-red-700 font-sans">{parsed.reason}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            {result && result.added > 0 ? 'Close' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={uploading || !csvText.trim()}
            className="min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-50 transition-colors"
          >
            {uploading ? 'Importing...' : 'Import items'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default CsvUpload;
