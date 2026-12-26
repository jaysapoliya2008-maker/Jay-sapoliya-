import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, X } from 'lucide-react';
import { CsvImportResult, Transaction } from '../types/finance';
import { importTransactionsFromCsv } from '../lib/csv';

interface CsvImportModalProps {
  open: boolean;
  existingTransactions: Transaction[];
  onImport: (newTransactions: Transaction[]) => void;
  onClose: () => void;
}

export function CsvImportModal({
  open,
  existingTransactions,
  onImport,
  onClose,
}: CsvImportModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pasteText, setPasteText] = useState('');
  const [result, setResult] = useState<CsvImportResult | null>(null);

  if (!open) return null;

  const processCsv = (text: string) => {
    const res = importTransactionsFromCsv(text, existingTransactions);
    setResult(res);
    if (res.importedTransactions.length > 0) {
      onImport(res.importedTransactions);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      processCsv(content);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetAndClose = () => {
    setResult(null);
    setPasteText('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 sm:p-4 backdrop-blur-xs animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-import-title"
      onClick={handleResetAndClose}
    >
      <div
        className="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 shadow-xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 id="csv-import-title" className="text-lg font-semibold text-slate-900 dark:text-white">
              Import transactions CSV
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Required columns: <span className="font-mono">date,type,category,amount,note</span>. Exact 5-field duplicates are automatically skipped, including duplicates inside the same file.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors"
            aria-label="Close import dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          {/* File upload */}
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 p-5 text-center">
            <FileUp className="h-6 w-6 mx-auto text-slate-400 dark:text-slate-500" />
            <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
              Choose a CSV file from your device
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Supports quoted fields, commas inside notes, and strict YYYY-MM-DD date validation.
            </p>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-4 min-h-[40px] inline-flex items-center justify-center rounded-xl bg-[#0F766E] hover:bg-[#115E59] dark:bg-teal-600 dark:hover:bg-teal-500 px-4 py-2 text-sm font-medium text-white transition-colors cursor-pointer"
            >
              Select CSV file
            </button>
          </div>

          {/* Paste option */}
          <div>
            <label
              htmlFor="csv-paste"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              Or paste CSV text directly
            </label>
            <textarea
              id="csv-paste"
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={'date,type,category,amount,note\n2026-12-20,expense,Food,450,"Lunch, coffee"'}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F766E] dark:focus:ring-teal-500"
            />
            <div className="mt-2 flex items-center justify-end">
              <button
                type="button"
                disabled={!pasteText.trim()}
                onClick={() => processCsv(pasteText)}
                className="min-h-[38px] rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white dark:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed px-4 py-2 text-xs font-medium text-white transition-colors cursor-pointer"
              >
                Import pasted CSV
              </button>
            </div>
          </div>

          {/* Import Result Summary */}
          {result && (
            <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-emerald-50/60 dark:bg-emerald-950/30 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Imported
                  </div>
                  <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-900 dark:text-emerald-200">
                    {result.importedCount}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3">
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    Skipped (duplicate)
                  </div>
                  <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {result.skippedCount}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-red-50/60 dark:bg-red-950/30 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-red-800 dark:text-red-300">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Rejected
                  </div>
                  <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-red-900 dark:text-red-200">
                    {result.rejectedRows.length}
                  </div>
                </div>
              </div>

              {result.rejectedRows.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
                    Rejected rows ({result.rejectedRows.length})
                  </h4>
                  <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800">
                    {result.rejectedRows.map((row, idx) => (
                      <div key={`${row.rowNumber}-${idx}`} className="p-3 text-xs">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-mono font-semibold text-red-700 dark:text-red-400">
                            Line {row.rowNumber}
                          </span>
                          <span className="font-mono text-slate-500 dark:text-slate-400 truncate max-w-[70%]">
                            {row.raw || '(empty line)'}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-700 dark:text-slate-300">{row.reason}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={handleResetAndClose}
            className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
