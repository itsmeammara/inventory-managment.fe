import { formatDate } from '../../utils/dateFormatter';
import { calculateUsefulLifeEnd, calculateYearsAsOfToday, formatWorkbookDate } from '../../utils/workbookFormula';
import { FaEye } from 'react-icons/fa';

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
  { key: 'remarks', label: 'Rmarks', value: asset => asset.remarks },
];

const AssetTable = ({ assets, allAssets = assets, onViewAll, columnFilters = {}, onColumnFilterChange, oracleNumberFilter = '', onOracleNumberFilterChange }) => {
  const getStatusBadge = (asset) => {
    let status = 'New';
    let bgColor = 'bg-blue-100 text-blue-800';

    if (asset.return_type === 'buyback') {
      status = 'Buyback';
      bgColor = 'bg-teal-100 text-teal-800';
    } else if (asset.status === 'damaged') {
      status = 'Damaged';
      bgColor = 'bg-red-100 text-red-800';
    } else if (asset.status === 'under repair') {
      status = 'Under Repair';
      bgColor = 'bg-yellow-100 text-yellow-800';
    } else if (asset.status === 'assigned') {
      status = 'Assigned';
      bgColor = 'bg-green-100 text-green-800';
    } else if ((!asset.assigned_to || asset.assigned_to === '') && asset.status === 'used') {
      status = 'Used';
      bgColor = 'bg-gray-100 text-gray-800';
    } else if ((!asset.assigned_to || asset.assigned_to === '') && asset.status === 'new') {
      status = 'New';
      bgColor = 'bg-blue-100 text-blue-800';
    } else if (asset.status) {
      status = asset.status.charAt(0).toUpperCase() + asset.status.slice(1);
      bgColor = 'bg-gray-100 text-gray-800';
    }

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${bgColor}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="asset-inventory-table bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
      {/* Table Header */}
      <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Asset Inventory</h3>
            <p className="text-sm text-gray-600 mt-1">
              {assets.length} {assets.length === 1 ? 'asset' : 'assets'} found
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select aria-label="Filter by Asset Number" value={oracleNumberFilter} onChange={event => onOracleNumberFilterChange?.(event.target.value)} className="rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800">
              <option value="">All Asset Numbers</option>
              {[...new Set(allAssets.map(asset => String(asset.oracle_number || '')).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map(number => <option key={number} value={number}>{number}</option>)}
            </select>
            <button
              onClick={onViewAll}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium text-sm flex items-center space-x-2"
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
                  <select aria-label={`Filter ${column.label}`} value={columnFilters[column.key] || ''} onChange={event => onColumnFilterChange?.(column.key, event.target.value)} className="w-full min-w-28 rounded border border-gray-300 px-2 py-1 text-xs font-medium normal-case tracking-normal text-gray-800">
                    <option value="">All</option>
                    {[...new Set(allAssets.map(asset => String(column.value(asset) ?? '')).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map(value => <option key={value} value={value}>{value}</option>)}
                  </select>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {assets.length === 0 ? (
              <tr>
                <td colSpan={ASSET_TABLE_COLUMNS.length} className="px-6 py-12 text-center">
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
              assets.map((asset, index) => (
                <tr 
                  key={asset.oracle_number} 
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
                </tr>
              ))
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