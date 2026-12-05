import React, { useState } from 'react';
import { formatDate } from '../../utils/dateFormatter';
import VoucherPreviewModal from '../VoucherPreviewModal';
import { FileText, Eye } from 'lucide-react';

const ReportTable = ({ assets, advanced, onRowClick }) => {
  const [voucherModal, setVoucherModal] = useState({ isOpen: false, path: '', filename: '' });

  const handleVoucherClick = (voucherPath, voucherFilename) => {
    setVoucherModal({
      isOpen: true,
      path: voucherPath,
      filename: voucherFilename
    });
  };

  const closeVoucherModal = () => {
    setVoucherModal({ isOpen: false, path: '', filename: '' });
  };

  const VoucherButton = ({ voucherPath, filename, onClick }) => (
    <button
      className="inline-flex items-center px-2 py-1 text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-md hover:bg-blue-100 hover:border-blue-300 transition-colors duration-200"
      onClick={onClick}
    >
      <FileText className="w-3 h-3 mr-1" />
      {filename}
    </button>
  );

  const StatusBadge = ({ status, onClick }) => {
    const getStatusStyle = (status) => {
      const normalizedStatus = String(status || '').trim().toLowerCase();
      switch (normalizedStatus) {
        case 'assigned':
        case 'in use':
          return {
            bg: 'bg-blue-100/90 text-blue-900 border-blue-300 dark:bg-blue-950/80 dark:text-blue-300 dark:border-blue-700/60',
            dot: 'bg-blue-500 shadow-[0_0_6px_#3b82f6]'
          };
        case 'available':
        case 'stock':
        case 'in stock':
        case 'good':
          return {
            bg: 'bg-emerald-100/90 text-emerald-900 border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-700/60',
            dot: 'bg-emerald-500 shadow-[0_0_6px_#10b981]'
          };
        case 'under repair':
        case 'recovery pending':
        case 'in repair':
        case 'minor damaged':
          return {
            bg: 'bg-amber-100/90 text-amber-900 border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-700/60',
            dot: 'bg-amber-500 shadow-[0_0_6px_#f59e0b]'
          };
        case 'damaged':
        case 'major damaged':
        case 'write off':
        case 'need to be write off':
        case 'need to be auction':
        case 'need to be auctioned':
          return {
            bg: 'bg-rose-100/90 text-rose-900 border-rose-300 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-700/60',
            dot: 'bg-rose-500 shadow-[0_0_6px_#f43f5e]'
          };
        case 'auctioned':
          return {
            bg: 'bg-purple-100/90 text-purple-900 border-purple-300 dark:bg-purple-950/80 dark:text-purple-300 dark:border-purple-700/60',
            dot: 'bg-purple-500 shadow-[0_0_6px_#a855f7]'
          };
        case 'buyback':
        case 'returned':
          return {
            bg: 'bg-teal-100/90 text-teal-900 border-teal-300 dark:bg-teal-950/80 dark:text-teal-300 dark:border-teal-700/60',
            dot: 'bg-teal-500 shadow-[0_0_6px_#14b8a6]'
          };
        default:
          return {
            bg: 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
            dot: 'bg-slate-400'
          };
      }
    };

    const style = getStatusStyle(status);

    return (
      <span 
        onClick={onClick}
        className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold rounded-full border shadow-sm cursor-pointer transition-all hover:scale-105 ${style.bg}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
        <span>{String(status || '').trim().toLowerCase().replace(/\b\w/g, letter => letter.toUpperCase()) || '-'}</span>
      </span>
    );
  };

  return (
    <>
      <div className="overflow-x-auto bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-850 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Oracle Asset Number
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Device Type
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Asset Tag
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Model
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Serial Number
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Current Holder
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Current Status
              </th>
              {advanced && (
                <>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Purchase Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Warranty Expiry
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Vendor Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tender No
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Assignment Date / Return Date
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Repair History
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Return Details
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Auction Details
                  </th>
                </>
              )}
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 text-slate-800 dark:text-slate-200">
            {assets.length === 0 ? (
              <tr>
                <td 
                  colSpan={advanced ? 15 : 7} 
                  className="px-4 py-8 text-center text-slate-500 dark:text-slate-400"
                >
                  <div className="flex flex-col items-center">
                    <Eye className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-3" />
                    <p className="text-lg font-medium">No assets found</p>
                    <p className="text-sm">Try adjusting your filters or search criteria</p>
                  </div>
                </td>
              </tr>
            ) : (
              assets.map(asset => (
                <tr 
                  key={asset.id || asset.oracle_number || asset.asset_tag} 
                  onClick={() => onRowClick && onRowClick(asset)} 
                  className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors duration-150 ${
                    onRowClick ? 'cursor-pointer' : ''
                  }`}
                >
                  <td className="px-4 py-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {asset.oracle_number || '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300 font-medium">
                    {asset.device_type || '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300 font-mono">
                    {asset.asset_tag || '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300 font-medium">
                    {asset.model_name || '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300 font-mono">
                    {asset.serial_number || '-'}
                  </td>
                  <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">
                    {asset.assigned_to ? (
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">{asset.assigned_to}</span>
                    ) : (
                      <span className="text-slate-400 dark:text-slate-500 italic">Not Assigned</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm" onClick={() => onRowClick && onRowClick(asset)}>
                    <StatusBadge status={asset.status} onClick={() => onRowClick && onRowClick(asset)} />
                  </td>
                  {advanced && (
                    <>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {formatDate(asset.purchase_date)}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {formatDate(asset.warranty_expiry)}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {asset.vendor_name || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {asset.tender_no || '-'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {asset.assignment_date 
                          ? formatDate(asset.assignment_date) 
                          : (asset.return_date ? formatDate(asset.return_date) : '-')
                        }
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {asset.repair_history ? (
                          <div className="space-y-2 max-w-sm">
                            {asset.repair_history.map((repair, idx) => (
                              <div key={idx} className="p-3 bg-gray-50 rounded-lg border">
                                <div className="space-y-1 text-xs">
                                  <div><span className="font-medium">Technician:</span> {repair.technician}</div>
                                  <div><span className="font-medium">Cost:</span> {repair.cost}</div>
                                  <div><span className="font-medium">Fixed:</span> 
                                    <span className={`ml-1 px-1 py-0.5 rounded text-xs ${
                                      repair.fixed 
                                        ? 'bg-green-100 text-green-800' 
                                        : 'bg-red-100 text-red-800'
                                    }`}>
                                      {repair.fixed ? 'Yes' : 'No'}
                                    </span>
                                  </div>
                                  <div><span className="font-medium">Description:</span> {repair.description}</div>
                                  <div className="flex items-center">
                                    <span className="font-medium">Voucher:</span>
                                    {repair.voucher ? (
                                      <div className="ml-2">
                                        <VoucherButton
                                          voucherPath={repair.voucher}
                                          filename={repair.voucher.split('/').pop()}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleVoucherClick(repair.voucher, repair.voucher.split('/').pop());
                                          }}
                                        />
                                      </div>
                                    ) : (
                                      <span className="ml-1 text-gray-400">-</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {asset.return_details ? (
                          <div className="p-3 bg-teal-50 rounded-lg border border-teal-200 max-w-sm">
                            <div className="space-y-1 text-xs">
                              <div><span className="font-medium">Type:</span> {asset.return_details.type}</div>
                              <div><span className="font-medium">Date:</span> {formatDate(asset.return_details.date)}</div>
                              <div><span className="font-medium">Notes:</span> {asset.return_details.notes}</div>
                              <div className="flex items-center">
                                <span className="font-medium">Voucher:</span>
                                {asset.return_details.voucher ? (
                                  <div className="ml-2">
                                    <VoucherButton
                                      voucherPath={asset.return_details.voucher}
                                      filename={asset.return_details.voucher.split('/').pop()}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleVoucherClick(asset.return_details.voucher, asset.return_details.voucher.split('/').pop());
                                      }}
                                    />
                                  </div>
                                ) : (
                                  <span className="ml-1 text-gray-400">-</span>
                                )}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {asset.auction_details ? (
                          <div className="p-3 bg-purple-50 rounded-lg border border-purple-200 max-w-sm">
                            <div className="space-y-1 text-xs">
                              <div><span className="font-medium">Date:</span> {formatDate(asset.auction_details.date)}</div>
                              <div><span className="font-medium">Price:</span> {asset.auction_details.price}</div>
                              <div><span className="font-medium">Status:</span> {asset.auction_details.status}</div>
                              {asset.auction_details.voucher && (
                                <div className="flex items-center">
                                  <span className="font-medium">Voucher:</span>
                                  <div className="ml-2">
                                    <VoucherButton
                                      voucherPath={asset.auction_details.voucher}
                                      filename={asset.auction_details.voucher.split('/').pop()}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleVoucherClick(asset.auction_details.voucher, asset.auction_details.voucher.split('/').pop());
                                      }}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                    </>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {voucherModal.isOpen && (
        <VoucherPreviewModal
          voucherPath={voucherModal.path}
          voucherFilename={voucherModal.filename}
          onClose={closeVoucherModal}
        />
      )}
    </>
  );
};

export default ReportTable;
