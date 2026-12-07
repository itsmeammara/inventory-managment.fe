import React, { useEffect, useMemo, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import * as XLSX from 'xlsx';
import { FaTimes, FaUpload, FaSearch, FaSpinner } from 'react-icons/fa';
import { API_URL } from '../../config';
import { calculateUsefulLifeEnd, calculateYearsAsOfToday, formatWorkbookDate, workbookValue } from '../../utils/workbookFormula';

const DISPLAY_COLUMNS = [
  { key: 'asset_number', label: 'Asset Number', source: 'S. No.' },
  { key: 'item_type', label: 'Item Type', source: 'Item Type' },
  { key: 'item_status', label: 'Item Status', source: 'Item Status' },
  { key: 'purchase_through', label: 'Item Purchase Through', source: 'Item Purchase Through' },
  { key: 'custodian', label: 'Custodian/ User/Floors', source: 'Custodian/ User/Floors' },
  { key: 'designation', label: 'Designation', source: 'Designation' },
  { key: 'department', label: 'Department', source: 'Department' },
  { key: 'grade', label: 'Grade', source: 'Grade' },
  { key: 'model', label: 'Model', source: 'Model' },
  { key: 'serial_number', label: 'Product Serial No.', source: 'Serial No.' },
  { key: 'purchase_date', label: 'Date of Purchase (DOP)', source: 'Date of Purchase', render: row => formatWorkbookDate(workbookValue(row, 'Date of Purchase')) },
  { key: 'useful_life_end', label: 'Date of Completion / Useful Life', render: row => formatWorkbookDate(calculateUsefulLifeEnd(workbookValue(row, 'Date of Purchase'), workbookValue(row, 'Item Type')) || workbookValue(row, 'Date of Completion')) },
  { key: 'years_as_of_today', label: 'No. of Years as of Today', render: row => calculateYearsAsOfToday(workbookValue(row, 'Date of Purchase')) },
  { key: 'eligible_new_laptop', label: 'Eligible For New Laptop', source: 'Eligible For New Laptop' },
  { key: 'consent_new_laptop', label: 'Consent for Purchase of New Laptop (Yes/No)', source: 'Consent for Purchase of New Laptop (Yes/No)' },
  { key: 'old_laptop_model', label: 'Old Laptop Model', source: 'Old Laptop Model' },
  { key: 'consent_old_laptop', label: 'Consent for Purchase of Old Laptop (Yes/No)', source: 'Consent for Purchase of Old Laptop (Yes/No)' },
  { key: 'asset_tag', label: 'Asset Tag', source: 'Asset Tag' },
  { key: 'invoice_price', label: 'Invoice Price', source: 'Invoice Price' },
  { key: 'vendor', label: 'Vendor', source: 'Vendor' },
  { key: 'remarks', label: 'Rmarks', source: 'Rmarks' },
];

const WorkbookInventoryModal = ({ onClose }) => {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({});
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const loadRows = async () => {
      try {
        const response = await axiosClient.get(`${API_URL}/api/workbook-inventory`);
        setRows(response.data.rows || []);
      } catch (loadError) {
        setError('Could not load the saved workbook inventory.');
      } finally {
        setLoading(false);
      }
    };
    loadRows();
  }, []);

  const filteredRows = useMemo(() => rows.filter(row => {
    const values = DISPLAY_COLUMNS.map(column => String(column.render ? column.render(row) : workbookValue(row, column.source) ?? ''));
    const matchesSearch = !search.trim() || values.some(value => value.toLowerCase().includes(search.trim().toLowerCase()));
    const matchesColumns = DISPLAY_COLUMNS.every(column => {
      const filter = filters[column.key] || '';
      const value = String(column.render ? column.render(row) : workbookValue(row, column.source) ?? '');
      return !filter || value === filter;
    });
    return matchesSearch && matchesColumns;
  }), [rows, search, filters]);

  const handleFile = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setNotice('');
    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { cellDates: true });
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });
      const nextHeaders = (matrix[0] || []).map(value => String(value).replace(/\s+/g, ' ').trim());
      const nextRows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
      if (!nextHeaders.length || !nextRows.length) {
        setError('The selected workbook has no header row or data rows.');
        return;
      }
      const normalizedRows = nextRows.map(sourceRow => Object.fromEntries(
        Object.entries(sourceRow).map(([key, value]) => [String(key).replace(/\s+/g, ' ').trim(), value])
      ));
      const voucherHeader = nextHeaders.find(header => header.toLowerCase() === 'voucher#');
      const voucherCounts = new Map();
      if (voucherHeader) {
        normalizedRows.forEach(row => {
          const voucher = String(row[voucherHeader] ?? '').trim();
          if (voucher) voucherCounts.set(voucher, (voucherCounts.get(voucher) || 0) + 1);
        });
      }
      const duplicates = [...voucherCounts.values()].reduce((total, count) => total + Math.max(count - 1, 0), 0);
      const summary = `Import ${normalizedRows.length.toLocaleString()} rows from "${file.name}" into the separate Workbook Inventory? This replaces only the previously imported workbook rows; your existing Assets inventory remains untouched.${duplicates ? ` The file contains ${duplicates} repeated Voucher# entries; they will be preserved.` : ''}`;
      if (!window.confirm(summary)) return;
      setImporting(true);
      const response = await axiosClient.put(`${API_URL}/api/workbook-inventory`, { headers: nextHeaders, rows: normalizedRows });
      setRows(normalizedRows.map((data, index) => ({ id: `import-${index}`, row_number: index + 1, data })));
      setNotice(`Imported ${response.data.count.toLocaleString()} rows${response.data.duplicate_voucher_rows ? `; preserved ${response.data.duplicate_voucher_rows} repeated Voucher# rows` : ''}.`);
    } catch (importError) {
      setError(importError.response?.data?.error || 'Could not read or import this workbook.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="workbook-inventory-modal fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm">
      <section className="flex max-h-[94vh] w-full max-w-[1600px] flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-gray-200 bg-gradient-to-r from-emerald-50 to-slate-50 px-5 py-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Workbook Inventory</h2>
            <p className="mt-1 text-sm text-gray-600">Separate view of imported Book1.xlsx rows</p>
          </div>
          <div className="flex items-center gap-2">
            <label className={`inline-flex cursor-pointer items-center gap-2 rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 ${importing ? 'pointer-events-none opacity-60' : ''}`}>
              {importing ? <FaSpinner className="animate-spin" /> : <FaUpload />}
              <span>{importing ? 'Importing...' : 'Import Excel'}</span>
              <input type="file" accept=".xlsx,.xls" className="hidden" onChange={handleFile} disabled={importing} />
            </label>
            <button type="button" onClick={onClose} className="rounded-md p-2 text-gray-600 hover:bg-gray-200" aria-label="Close workbook inventory"><FaTimes /></button>
          </div>
        </header>

        <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 bg-gray-50 p-4">
          <div className="relative min-w-[240px] flex-1">
            <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search all workbook columns..." className="w-full rounded-md border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm text-gray-900" />
          </div>
          <span className="text-sm text-gray-600">{filteredRows.length.toLocaleString()} of {rows.length.toLocaleString()} rows</span>
        </div>

        {error && <p role="alert" className="border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="border-b border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-800">{notice}</p>}

        <div className="min-h-0 flex-1 overflow-auto">
          {loading ? (
            <div className="flex h-48 items-center justify-center gap-3 text-gray-600"><FaSpinner className="animate-spin" /> Loading workbook rows...</div>
          ) : !rows.length ? (
            <div className="flex h-56 flex-col items-center justify-center gap-2 text-center text-gray-600">
              <p className="font-medium">No workbook imported yet</p>
              <p className="text-sm">Choose Book1.xlsx to preview and import its rows.</p>
            </div>
          ) : (
            <table className="min-w-full border-collapse text-sm">
              <thead className="sticky top-0 z-10 bg-slate-100 text-left text-xs uppercase text-slate-600">
                <tr>{DISPLAY_COLUMNS.map(column => <th key={column.key} className="min-w-36 border-b border-slate-300 px-3 py-3 text-center font-bold align-middle">{column.label}</th>)}</tr>
                <tr>{DISPLAY_COLUMNS.map(column => (
                  <th key={`filter-${column.key}`} className="border-b border-slate-300 bg-slate-50 px-2 py-2">
                    <select aria-label={`Filter ${column.label}`} value={filters[column.key] || ''} onChange={event => setFilters(current => ({ ...current, [column.key]: event.target.value }))} className="w-full min-w-28 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs font-normal normal-case text-slate-800 dark:text-slate-100">
                      <option value="" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">All</option>
                      {[...new Set(rows.map(row => String(column.render ? column.render(row) : workbookValue(row, column.source) ?? '')).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map(value => <option key={value} value={value} className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">{value}</option>)}
                    </select>
                  </th>
                ))}</tr>
              </thead>
              <tbody>
                {filteredRows.map((row, rowIndex) => (
                  <tr key={row.id ?? `${row.row_number}-${rowIndex}`} className="border-b border-slate-200 odd:bg-white even:bg-slate-50 hover:bg-emerald-50">
                    {DISPLAY_COLUMNS.map(column => {
                      const value = column.render ? column.render(row) : workbookValue(row, column.source);
                      return <td key={column.key} className="max-w-80 whitespace-nowrap px-3 py-2.5 text-slate-800" title={String(value ?? '')}>{value === '' || value == null ? '—' : String(value)}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <footer className="flex items-center justify-between border-t border-gray-200 bg-gray-50 px-4 py-3 text-xs text-gray-500">
          <span>{DISPLAY_COLUMNS.length} displayed workbook columns</span>
          <span>Existing Assets inventory is kept separately</span>
        </footer>
      </section>
    </div>
  );
};

export default WorkbookInventoryModal;
