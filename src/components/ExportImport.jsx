// src/components/ExportImport.jsx
import React, { useState, useContext, useRef } from 'react';
import { AppContext } from '../context/AppContext';
import {
  Download,
  Upload,
  FileSpreadsheet,
  FileJson,
  AlertTriangle,
  CheckCircle2,
  Copy
} from 'lucide-react';
import { downloadFile, readFileAsText } from '../utils/helpers';

export default function ExportImport({ mode }) {
  const { exportData, exportCSV, importData, addToast } = useContext(AppContext);
  const [importText, setImportText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef(null);

  const handleExportJSON = async () => {
    try {
      const data = await exportData();
      const json = JSON.stringify(data, null, 2);
      downloadFile(json, `khoiban-export-${new Date().toISOString().split('T')[0]}.json`);
      addToast('Data exported successfully', 'success');
    } catch (err) {
      addToast('Export failed', 'error');
    }
  };

  const handleExportCSV = async () => {
    try {
      const csv = await exportCSV();
      downloadFile(csv, `khoiban-trades-${new Date().toISOString().split('T')[0]}.csv`, 'text/csv');
      addToast('CSV exported successfully', 'success');
    } catch (err) {
      addToast('CSV export failed', 'error');
    }
  };

  const handleFileImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const text = await readFileAsText(file);
      setImportText(text);
      addToast('File loaded. Review and confirm import.', 'info');
    } catch (err) {
      addToast('Failed to read file', 'error');
    }
  };

  const handleImport = async () => {
    if (!importText.trim()) {
      addToast('Please paste or upload JSON data to import', 'warning');
      return;
    }

    setIsProcessing(true);
    try {
      const data = JSON.parse(importText);
      await importData(data);
      setImportText('');
      addToast('Data imported successfully', 'success');
    } catch (err) {
      addToast('Import failed: ' + err.message, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  if (mode === 'export-json') {
    return (
      <div className="card max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-[rgba(59,130,246,0.1)] border border-[#3b82f6]/20 flex items-center justify-center">
            <FileJson size={24} className="text-[#3b82f6]" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#e2e8f0]">Export JSON</h3>
            <p className="text-sm text-[#64748b]">Download a complete backup of your accounts, trades, and images.</p>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-[#05070a] border border-[#1f2937] mb-4">
          <p className="text-sm text-[#94a3b8] mb-2">The exported file includes:</p>
          <ul className="text-sm text-[#64748b] space-y-1 list-disc list-inside">
            <li>All trading accounts with configurations</li>
            <li>Complete trade history with all fields</li>
            <li>Chart screenshot images (binary)</li>
            <li>Application settings</li>
          </ul>
        </div>

        <button onClick={handleExportJSON} className="btn-primary w-full justify-center">
          <Download size={16} />
          Download JSON Backup
        </button>
      </div>
    );
  }

  if (mode === 'export-csv') {
    return (
      <div className="card max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-[rgba(14,203,129,0.1)] border border-[#0ecb81]/20 flex items-center justify-center">
            <FileSpreadsheet size={24} className="text-[#0ecb81]" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#e2e8f0]">Export CSV</h3>
            <p className="text-sm text-[#64748b]">Download your trade history as a spreadsheet-compatible CSV file.</p>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-[#05070a] border border-[#1f2937] mb-4">
          <p className="text-sm text-[#94a3b8] mb-2">The CSV includes:</p>
          <ul className="text-sm text-[#64748b] space-y-1 list-disc list-inside">
            <li>All trade fields (date, symbol, direction, PnL, etc.)</li>
            <li>Risk metrics and position sizing data</li>
            <li>Psychology and emotion tracking</li>
            <li>Setup and strategy performance tags</li>
          </ul>
        </div>

        <button onClick={handleExportCSV} className="btn-primary w-full justify-center">
          <Download size={16} />
          Download CSV
        </button>
      </div>
    );
  }

  if (mode === 'import-json') {
    return (
      <div className="card max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-[rgba(240,185,11,0.1)] border border-[#f0b90b]/20 flex items-center justify-center">
            <Upload size={24} className="text-[#f0b90b]" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[#e2e8f0]">Import JSON</h3>
            <p className="text-sm text-[#64748b]">Restore from a previous backup or import from another device.</p>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-[rgba(246,70,93,0.05)] border border-[#f6465d]/20 mb-4">
          <div className="flex items-start gap-2">
            <AlertTriangle size={18} className="text-[#f6465d] flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[#f6465d]">Warning</p>
              <p className="text-sm text-[#94a3b8]">
                Importing will replace all existing data. Make sure to export a backup first if you want to keep your current data.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="form-label">Upload JSON File</label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileImport}
              className="block w-full text-sm text-[#94a3b8] file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-[#d4af37] file:text-[#05070a] hover:file:bg-[#f0b90b] cursor-pointer"
            />
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#1f2937]" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-[#0b0e14] px-2 text-[#64748b]">or paste JSON</span>
            </div>
          </div>

          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Paste your JSON export here..."
            rows={8}
            className="input-field resize-none font-mono text-xs"
          />

          <button
            onClick={handleImport}
            disabled={isProcessing || !importText.trim()}
            className={`btn-primary w-full justify-center ${isProcessing || !importText.trim() ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {isProcessing ? (
              <>
                <Upload size={16} className="animate-spin" />
                Importing...
              </>
            ) : (
              <>
                <Upload size={16} />
                Import Data
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  return null;
}
