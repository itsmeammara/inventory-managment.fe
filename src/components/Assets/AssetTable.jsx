import { formatDate } from '../../utils/dateFormatter';
import { calculateUsefulLifeEnd, calculateYearsAsOfToday, formatWorkbookDate } from '../../utils/workbookFormula';
import { FaEye, FaEdit, FaTrash } from 'react-icons/fa';

export const ASSET_TABLE_COLUMNS = [
  { key: 'workbook_row_number', label: 'S. No.', value: asset => asset.workbook_row_number ?? '' },
  { key: 'device_type', label: 'Item Type', value: asset => asset.device_type },
  { key: 'status', label: 'Item Status', value: asset => asset.status },
  { key: 'purchase_through', label: 'Item Purchase Through', value: asset => asset.purchase_through },
  { key: 'custodian', label: 'Custodian/ User/Floors', value: asset => asset.custodian || asset.current_holder || asset.assigned_to },
  { key: 'designation', label: 'Designation', value: asset => asset.designation },
  { key: 'department', label: 'Department', value: asset => asset.department },
  { key: 'grade', label: 'Grade', value: asset => asset.grade },
  { key: 'model_name', label: 'Model', value: asset => asset.model_name },
  { key: 'serial_number', label: 'Product Serial No.', value: asset => asset.serial_number },
  { key: 'purchase_date', label: 'Date of Purchase (DOP)', value: asset => asset.purchase_date, render: asset => formatDate(asset.purchase_date) },
  { key: 'useful_life_end_date', label: 'Date of Completion / Useful Life', value: asset => calculateUsefulLifeEnd(asset.purchase_date, asset.device_type) || asset.useful_life_end_date, render: asset => formatWorkbookDate(calculateUsefulLifeEnd(asset.purchase_date, asset.device_type) || asset.useful_life_end_date) },
  { key: 'years_as_of_today', label: 'No. of Years as of Today', value: asset => calculateYearsAsOfToday(asset.purchase_date) || asset.years_as_of_today },
  { key: 'eligible_for_new_laptop', label: 'Eligible For New Laptop', value: asset => asset.eligible_for_new_laptop },
  { key: 'consent_new_laptop', label: 'Consent for Purchase of New Laptop (Yes/No)', value: asset => asset.consent_new_laptop },
  { key: 'old_laptop_model', label: 'Old Laptop Model', value: asset => asset.old_laptop_model },
  { key: 'consent_old_laptop', label: 'Consent for Purchase of Old Laptop (Yes/No)', value: asset => asset.consent_old_laptop },
  { key: 'asset_tag', label: 'Asset Tag', value: asset => asset.asset_tag },
  { key: 'unit_price', label: 'Invoice Price', value: asset => asset.unit_price, render: asset => asset.unit_price ?? '' },
  { key: 'vendor_name', label: 'Vendor', value: asset => asset.vendor_name },
  { key: 'remarks', label: 'Remarks', value: asset => asset.remarks },
];

export const getAssetDeleteBlockReason = (asset) => {
  const status = String(asset?.status || '').trim().toLowerCase();
  const blockedStatuses = ['assigned', 'under repair', 'in repair', 'auctioned', 'disposed', 'retired'];
  if (blockedStatuses.includes(status)) return `Assets with status "${status}" cannot be deleted.`;
  if (String(asset?.assigned_to || '').trim() || String(asset?.custodian || '').trim()) {
    return 'This asset has a current holder and cannot be deleted';
  }
  return '';
};

const AssetTable = ({ assets, allAssets = assets, onViewAll, onView, onEdit, onDelete, columnFilters = {}, onColumnFilterChange, oracleNumberFilter = '', onOracleNumberFilterChange }) => {
  const getStatusBadge = (asset) => {
    const rawStatus = String(asset.status || '').trim().toLowerCase();
    const returnType = String(asset.return_type || '').trim().toLowerCase();

    let label = 'New';
    let style = {
      bg: 'bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-950/80 dark:text-blue-300 dark:border-blue-700/60',
      dot: 'bg-blue-500 shadow-[0_0_6px_#3b82f6]'
    };

    if (returnType === 'buyback' || rawStatus === 'buyback') {
      label = 'Buyback';
      style = {
        bg: 'bg-teal-100 text-teal-900 border-teal-300 dark:bg-teal-950/80 dark:text-teal-300 dark:border-teal-700/60',
        dot: 'bg-teal-500 shadow-[0_0_6px_#14b8a6]'
      };
    } else if (['damaged', 'write off', 'need to be write off', 'major damaged'].includes(rawStatus)) {
      label = rawStatus === 'damaged' ? 'Damaged' : 'Write Off';
      style = {
        bg: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-700/60',
        dot: 'bg-rose-500 shadow-[0_0_6px_#f43f5e]'
      };
    } else if (['under repair', 'recovery pending', 'in repair', 'minor damaged'].includes(rawStatus)) {
      label = 'Under Repair';
      style = {
        bg: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-700/60',
        dot: 'bg-amber-500 shadow-[0_0_6px_#f59e0b]'
      };
    } else if (['assigned', 'in use'].includes(rawStatus)) {
      label = 'Assigned';
      style = {
        bg: 'bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-950/80 dark:text-blue-300 dark:border-blue-700/60',
        dot: 'bg-blue-500 shadow-[0_0_6px_#3b82f6]'
      };
    } else if (['available', 'stock', 'in stock', 'good'].includes(rawStatus)) {
      label = 'In Stock';
      style = {
        bg: 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-700/60',
        dot: 'bg-emerald-500 shadow-[0_0_6px_#10b981]'
      };
    } else if (rawStatus === 'auctioned') {
      label = 'Auctioned';
      style = {
        bg: 'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950/80 dark:text-purple-300 dark:border-purple-700/60',
        dot: 'bg-purple-500 shadow-[0_0_6px_#a855f7]'
      };
    } else if (rawStatus) {
      label = rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1);
      style = {
        bg: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
        dot: 'bg-slate-400'
      };
    }

    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold border shadow-sm ${style.bg}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
        <span>{label}</span>
      </span>
    );
  };

  return (
    <div className="asset-inventory-table bg-white dark:bg-slate-900/90 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 overflow-hidden relative">
      <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 absolute top-0 left-0"></div>
      {/* Table Header */}
      <div className="bg-slate-50 dark:bg-slate-900/95 px-6 py-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Asset Inventory</h3>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-0.5">
              Showing {assets.length} of {allAssets.length} assets
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select aria-label="Filter by Asset Number" value={oracleNumberFilter} onChange={event => onOracleNumberFilterChange?.(event.target.value)} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-emerald-500/40">
              <option value="" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">All Asset Numbers</option>
              {[...new Set(allAssets.map(asset => String(asset.oracle_number || asset.asset_tag || '')).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map(number => <option key={number} value={number} className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">{number}</option>)}
            </select>
            <button
              onClick={onViewAll}
              className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white rounded-xl hover:brightness-105 active:scale-95 shadow-md shadow-emerald-500/30 transition-all duration-200 font-bold text-sm flex items-center space-x-2"
            >
              <FaEye />
              <span>View All</span>
            </button>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200" style={{ minWidth: '2200px' }}>
          <thead className="asset-table-header bg-gray-50">
            <tr>
              {ASSET_TABLE_COLUMNS.map(column => (
                <th key={column.key} className="min-w-40 px-3 py-3 align-top text-center text-xs font-bold uppercase tracking-wide text-gray-600">
                  <div className="mb-2 min-h-10 flex items-center justify-center">{column.label}</div>
                  <select aria-label={`Filter ${column.label}`} value={columnFilters[column.key] || ''} onChange={event => onColumnFilterChange?.(column.key, event.target.value)} className="w-full min-w-28 rounded border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs font-medium normal-case tracking-normal text-gray-800 dark:text-slate-100">
                    <option value="" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">All</option>
                    {[...new Set(allAssets.map(asset => String(column.value(asset) ?? '')).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map(value => <option key={value} value={value} className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">{value}</option>)}
                  </select>
                </th>
              ))}
              <th className="min-w-40 px-3 py-3 align-top text-center text-xs font-bold uppercase tracking-wide text-gray-600">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {assets.length === 0 ? (
              <tr>
                <td colSpan={ASSET_TABLE_COLUMNS.length + 1} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center">
                    <svg className="w-12 h-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"></path>
                    </svg>
                    <p className="text-gray-500 font-medium text-lg">No assets found</p>
                    <p className="text-gray-400 text-sm mt-1">Start by adding your first asset to the inventory</p>
                  </div>
                </td>
              </tr>
            ) : (
              assets.map((asset, index) => {
                const deleteBlockReason = getAssetDeleteBlockReason(asset);
                const isDeletable = !deleteBlockReason;
                return (
                  <tr
                    key={asset.id}
                    className={`hover:bg-gray-50 transition-colors duration-150 ${
                      index % 2 === 0 ? 'bg-white' : 'bg-gray-25'
                    }`}
                  >
                    {ASSET_TABLE_COLUMNS.map(column => (
                      <td key={column.key} className="px-3 py-4 whitespace-nowrap text-sm text-gray-700">
                        {column.key === 'status'
                          ? getStatusBadge(asset)
                          : column.key === 'workbook_row_number'
                          ? allAssets.findIndex(item => item.id === asset.id) + 1
                          : (column.render ? column.render(asset) : column.value(asset)) || '-'}
                      </td>
                    ))}
                    <td className="px-3 py-4 whitespace-nowrap text-sm text-gray-700">
                      <div className="flex flex-nowrap items-center gap-3">
                        <button
                          type="button"
                          aria-label={`View history for asset ${asset.id}`}
                          title="View Asset History"
                          onClick={(e) => {
                            e.stopPropagation();
                            onView?.(asset);
                          }}
                          className="asset-action-button inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md border border-cyan-200 dark:border-cyan-800/60 bg-cyan-50/70 dark:bg-cyan-950/30 px-3 py-2 text-sm font-semibold text-cyan-600 hover:bg-cyan-50 dark:text-cyan-400 dark:hover:bg-cyan-950/40 transition-colors"
                        >
                          <FaEye aria-hidden="true" className="h-4 w-4 shrink-0" />
                          <span>View History</span>
                        </button>
                        <button type="button" aria-label={`Edit asset ${asset.id}`} title="Edit asset" onClick={() => onEdit?.(asset)} className="asset-action-button asset-action-edit inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-100">
                          <FaEdit aria-hidden="true" className="h-4 w-4 shrink-0" />
                          <span>Edit</span>
                        </button>
                        <span title={deleteBlockReason || 'Delete asset (history is checked before deletion)'}>
                          <button type="button" aria-label={`Delete asset ${asset.id}`} disabled={!isDeletable} onClick={() => onDelete?.(asset)} className="asset-action-button asset-action-delete inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-40 disabled:cursor-not-allowed">
                            <FaTrash aria-hidden="true" className="h-4 w-4 shrink-0" />
                            <span>Delete</span>
                          </button>
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Table Footer */}
      {assets.length > 0 && (
        <div className="bg-gray-50 px-6 py-3 border-t border-gray-200">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <p>
              Total: <span className="font-medium text-gray-900">{assets.length}</span> assets
            </p>
            <p className="text-xs">
              Last updated: {new Date().toLocaleString()}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AssetTable;
