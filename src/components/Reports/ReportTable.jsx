import React, { useState } from 'react';
import { formatDate } from '../../utils/dateFormatter';
import VoucherPreviewModal from '../VoucherPreviewModal';
import './ReportTable.css';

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

  return (
    <>
      <div className="report-table-wrapper">
        <table className="report-table">
          <thead>
            <tr>
              <th>Oracle Asset Number</th>
              <th>Device Type</th>
              <th>Brand</th>
              <th>Model</th>
              <th>Serial Number</th>
              <th>Current Holder</th>
              <th>Current Status</th>
              {advanced && (
                <>
                  <th>Purchase Date</th>
                  <th>Warranty Expiry</th>
                  <th>Vendor Name</th>
                  <th>Tender No</th>
                  <th>Assignment Date / Return Date</th>
                  <th>Repair History</th>
                  <th>Return Details</th>
                  <th>Auction Details</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {assets.length === 0 ? (
              <tr><td colSpan={advanced ? 15 : 7} style={{ textAlign: 'center' }}>No assets found.</td></tr>
            ) : (
              assets.map(asset => (
                <tr key={asset.oracle_number} onClick={() => onRowClick && onRowClick(asset)} style={{ cursor: onRowClick ? 'pointer' : 'default' }}>
                  <td>{asset.oracle_number || '-'}</td>
                  <td>{asset.device_type || '-'}</td>
                  <td>{asset.brand_name || '-'}</td>
                  <td>{asset.model_name || '-'}</td>
                  <td>{asset.serial_number || '-'}</td>
                  <td>
                    {asset.assigned_to ? asset.assigned_to : 'Not Assigned'}
                  </td>
                  <td>{asset.status || '-'}</td>
                  {advanced && (
                    <>
                      <td>{formatDate(asset.purchase_date)}</td>
                      <td>{formatDate(asset.warranty_expiry)}</td>
                      <td>{asset.vendor_name || '-'}</td>
                      <td>{asset.tender_no || '-'}</td>
                      <td>{asset.assignment_date ? formatDate(asset.assignment_date) : (asset.return_date ? formatDate(asset.return_date) : '-')}</td>
                      <td>
                        {asset.repair_history ? asset.repair_history.map((repair, idx) => (
                          <div key={idx}>
                            Technician: {repair.technician}, Cost: {repair.cost}, Fixed: {repair.fixed ? 'Yes' : 'No'}, Desc: {repair.description}, Voucher:
                            {repair.voucher ? (
                              <button
                                className="voucher-link-button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleVoucherClick(repair.voucher, repair.voucher.split('/').pop());
                                }}
                              >
                                {repair.voucher.split('/').pop()}
                              </button>
                            ) : ' -'}
                          </div>
                        )) : '-'}
                      </td>
                      <td>
                        {asset.return_details ? (
                          <>
                            Type: {asset.return_details.type}, Date: {formatDate(asset.return_details.date)}, Notes: {asset.return_details.notes}, Voucher:
                            {asset.return_details.voucher ? (
                              <button
                                className="voucher-link-button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleVoucherClick(asset.return_details.voucher, asset.return_details.voucher.split('/').pop());
                                }}
                              >
                                {asset.return_details.voucher.split('/').pop()}
                              </button>
                            ) : ' -'}
                          </>
                        ) : '-'}
                      </td>
                      <td>
                        {asset.auction_details ? (
                          <>
                            Date: {formatDate(asset.auction_details.date)}, Price: {asset.auction_details.price}, Status: {asset.auction_details.status}
                            {asset.auction_details.voucher && (
                              <>
                                , Voucher:
                                <button
                                  className="voucher-link-button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleVoucherClick(asset.auction_details.voucher, asset.auction_details.voucher.split('/').pop());
                                  }}
                                >
                                  {asset.auction_details.voucher.split('/').pop()}
                                </button>
                              </>
                            )}
                          </>
                        ) : '-'}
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
