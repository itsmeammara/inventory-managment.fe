import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { formatDate } from '../../utils/dateFormatter';
import VoucherPreviewModal from '../VoucherPreviewModal';
import './AssetDetailsModal.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const AssetDetailsModal = ({ asset, onClose }) => {
  const [assetDetails, setAssetDetails] = useState(null);
  const [repairs, setRepairs] = useState([]);
  const [returns, setReturns] = useState([]);
  const [auctions, setAuctions] = useState([]);
  const [assignmentHistory, setAssignmentHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [voucherModal, setVoucherModal] = useState({ isOpen: false, path: '', filename: '' });

  useEffect(() => {
    if (asset) {
      fetchAssetDetails();
    }
  }, [asset]);

  const fetchAssetDetails = async () => {
    setLoading(true);
    setError('');
    try {
      const [assetRes, repairsRes, returnsRes, auctionsRes, assignmentHistoryRes] = await Promise.all([
        axios.get(`${API_URL}/api/assets/${asset.oracle_number}`),
        axios.get(`${API_URL}/api/repairs/${asset.oracle_number}`),
        axios.get(`${API_URL}/api/returns/${asset.oracle_number}`),
        axios.get(`${API_URL}/api/auctions/${asset.oracle_number}`),
        axios.get(`${API_URL}/api/assets/${asset.oracle_number}/assignment-history`)
      ]);

      setAssetDetails(assetRes.data);
      setRepairs(repairsRes.data);
      setReturns(returnsRes.data);
      setAuctions(auctionsRes.data);
      setAssignmentHistory(assignmentHistoryRes.data);
    } catch (err) {
      setError('Failed to fetch asset details');
      console.error('Error fetching asset details:', err);
    }
    setLoading(false);
  };

  if (!asset) return null;

  return (
    <div className="asset-details-modal-overlay" onClick={onClose}>
      <div className="asset-details-modal-content" onClick={e => e.stopPropagation()}>
        <button className="asset-details-modal-close-btn" onClick={onClose}>×</button>
        <h2>Asset Details</h2>

        {loading && <div className="asset-details-loading">Loading...</div>}
        {error && <div className="asset-details-error">{error}</div>}

        {!loading && !error && (
          <div className="asset-details-content">
            {/* General Information Section */}
            <div className="asset-details-section">
              <h3>General Information</h3>
              <div className="asset-details-grid">
                <div className="asset-detail-item">
                  <label>Oracle Asset Number:</label>
                  <span>{asset.oracle_number || 'Not Available'}</span>
                </div>
                <div className="asset-detail-item">
                  <label>Device Type:</label>
                  <span>{asset.device_type || 'Not Available'}</span>
                </div>
                <div className="asset-detail-item">
                  <label>Brand:</label>
                  <span>{asset.brand_name || 'Not Available'}</span>
                </div>
                <div className="asset-detail-item">
                  <label>Model:</label>
                  <span>{asset.model_name || 'Not Available'}</span>
                </div>
                <div className="asset-detail-item">
                  <label>Serial Number:</label>
                  <span>{asset.serial_number || 'Not Available'}</span>
                </div>
                <div className="asset-detail-item">
                  <label>Current Status:</label>
                  <span>{asset.status || 'Not Available'}</span>
                </div>
                <div className="asset-detail-item">
                  <label>Purchase Date:</label>
                  <span>{formatDate(asset.purchase_date) || 'Not Available'}</span>
                </div>
                <div className="asset-detail-item">
                  <label>Warranty Expiry:</label>
                  <span>{formatDate(asset.warranty_expiry) || 'Not Available'}</span>
                </div>
                <div className="asset-detail-item">
                  <label>Vendor Name:</label>
                  <span>{asset.vendor_name || 'Not Available'}</span>
                </div>
                <div className="asset-detail-item">
                  <label>Tender No:</label>
                  <span>{asset.tender_no || 'Not Available'}</span>
                </div>
                <div className="asset-detail-item">
                  <label>Unit Price (PKR):</label>
                  <span>{assetDetails.unit_price ? `PKR ${assetDetails.unit_price}` : 'Not Available'}</span>
                </div>
              </div>
            </div>

            {/* Assignment Information Section */}
            <div className="asset-details-section">
              <h3>Assignment Information</h3>
              <div className="asset-details-grid">
                <div className="asset-detail-item">
                  <label>Assigned To:</label>
                  <span>{asset.assigned_to || 'Not Assigned'}</span>
                </div>
                <div className="asset-detail-item">
                  <label>Assignment Date:</label>
                  <span>{formatDate(asset.assignment_date) || 'Not Available'}</span>
                </div>
                <div className="asset-detail-item">
                  <label>Designation:</label>
                  <span>{assetDetails.designation || 'Not Available'}</span>
                </div>
                <div className="asset-detail-item">
                  <label>Department:</label>
                  <span>{assetDetails.department || 'Not Available'}</span>
                </div>
                <div className="asset-detail-item">
                  <label>Return Date:</label>
                  <span>{formatDate(assetDetails.return_date) || 'Not Available'}</span>
                </div>
                <div className="asset-detail-item">
                  <label>Allocation Voucher:</label>
                  <span>
                    {assetDetails.allocation_voucher ? (
                      <button
                        className="voucher-link-button"
                        onClick={() => setVoucherModal({
                          isOpen: true,
                          path: assetDetails.allocation_voucher,
                          filename: assetDetails.allocation_voucher.split('/').pop()
                        })}
                      >
                        {assetDetails.allocation_voucher.split('/').pop()}
                      </button>
                    ) : (
                      'Not Available'
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Assignment History Section */}
            <div className="asset-details-section">
              <h3>Assignment History</h3>
              {assignmentHistory.length > 0 ? (
                <div className="asset-details-table-container">
                  <table className="asset-details-table">
                    <thead>
                      <tr>
                        <th>Assigned To</th>
                        <th>Assignment Date</th>
                        <th>Designation</th>
                        <th>Department</th>
                        <th>Return Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignmentHistory.map((assignment) => (
                        <tr
                          key={assignment.id}
                          className={assignment.status === 'assigned' ? 'current-assignment' : ''}
                        >
                          <td>{assignment.employee_name || '-'}</td>
                          <td>{formatDate(assignment.assignment_date) || '-'}</td>
                          <td>{assignment.designation || '-'}</td>
                          <td>{assignment.department || '-'}</td>
                          <td>{formatDate(assignment.return_date) || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="no-data">Not Assigned Yet</p>
              )}
            </div>

            {/* Repair History Section */}
            <div className="asset-details-section">
              <h3>Repair History</h3>
              {repairs.length > 0 ? (
                <div className="asset-details-table-container">
                  <table className="asset-details-table repair-history-table">
                    <thead>
                      <tr>
                        <th>Repair Request</th>
                        <th>Completed Repair</th>
                      </tr>
                    </thead>
                    <tbody>
                      {repairs.map((repair, index) => (
                        <tr key={index}>
                          <td className="repair-request-column">
                            {repair.repair_description || '-'}
                          </td>
                          <td className="completed-repair-column">
                            {repair.status === 'in-progress' ? (
                              <span className="pending-text">Pending</span>
                            ) : (
                              <div className="completed-repair-details">
                                <div><strong>Cost:</strong> {repair.repair_cost !== null && repair.repair_cost !== undefined ? repair.repair_cost : '-'}</div>
                                <div><strong>Vendor Name:</strong> {repair.vendor_name || '-'}</div>
                                <div><strong>Return Date:</strong> {repair.return_date ? new Date(repair.return_date).toLocaleDateString() : '-'}</div>
                                <div><strong>Description:</strong> {repair.repair_description || '-'}</div>
                                <div>
                                  <strong>Is Fixed:</strong>{' '}
                                  {repair.is_fixed ? (
                                    <span>{repair.repair_description || '-'}</span>
                                  ) : (
                                    <span className="damaged-text">DAMAGED</span>
                                  )}
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="no-data">No repair history available</p>
              )}
            </div>

            {/* Return Details Section */}
            <div className="asset-details-section">
              <h3>Return Details</h3>
              {returns.length > 0 ? (
                <div className="asset-details-table-container">
                  <table className="asset-details-table">
                    <thead>
                      <tr>
                        <th>Return Type</th>
                        <th>Date</th>
                        <th>Notes</th>
                        <th>Voucher</th>
                      </tr>
                    </thead>
                    <tbody>
                      {returns.map((returnRecord, index) => (
                        <tr key={index}>
                          <td>{returnRecord.return_type || '-'}</td>
                          <td>{formatDate(returnRecord.return_date) || '-'}</td>
                          <td>{returnRecord.notes || '-'}</td>
                          <td>
                            {returnRecord.voucher_filename ? (
                              <button
                                className="voucher-link-button"
                                onClick={() => setVoucherModal({
                                  isOpen: true,
                                  path: returnRecord.voucher_filename,
                                  filename: returnRecord.voucher_filename.split('/').pop()
                                })}
                              >
                                {returnRecord.voucher_filename.split('/').pop()}
                              </button>
                            ) : (
                              '-'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="no-data">No return details available</p>
              )}
            </div>

            {/* Auction Details Section */}
            <div className="asset-details-section">
              <h3>Auction Details</h3>
              {auctions.length > 0 ? (
                <div className="asset-details-table-container">
                  <table className="asset-details-table">
                    <thead>
                      <tr>
                        <th>Auction Date</th>
                        <th>Price</th>
                        <th>Status</th>
                        <th>Voucher</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auctions.map((auction, index) => (
                        <tr key={index}>
                          <td>{formatDate(auction.auction_date) || '-'}</td>
                          <td>{auction.price || '-'}</td>
                          <td>Auctioned</td>
                          <td>
                            {auction.voucher_filename ? (
                              <button
                                className="voucher-link-button"
                                onClick={() => setVoucherModal({
                                  isOpen: true,
                                  path: auction.voucher_filename,
                                  filename: auction.voucher_filename.split('/').pop()
                                })}
                              >
                                {auction.voucher_filename.split('/').pop()}
                              </button>
                            ) : (
                              '-'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="no-data">No auction details available</p>
              )}
            </div>
          </div>
        )}
      </div>
      {voucherModal.isOpen && (
        <VoucherPreviewModal
          voucherPath={voucherModal.path}
          voucherFilename={voucherModal.filename}
          onClose={() => setVoucherModal({ isOpen: false, path: '', filename: '' })}
        />
      )}
    </div>
  );
};

export default AssetDetailsModal;
