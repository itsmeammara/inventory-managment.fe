import React from 'react';
import { formatDate, formatDateTime, formatWarrantyExpiry } from '../../utils/dateFormatter';
import './AssetTable.css';


const AssetTable = ({ assets }) => (
  <div className="asset-table-wrapper">
    <table className="asset-table">
      <thead>
        <tr>
          <th>Oracle Asset Number</th>
          <th>Type</th>
          <th>Model</th>
          <th>Brand</th>
          <th>Serial Number</th>
          <th>Purchase Date</th>
          <th>Warranty Expiry</th>
          <th>Vendor Name</th>
          <th>Tender No</th>
          <th>Time of Addition</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {assets.length === 0 ? (
          <tr><td colSpan="11" style={{ textAlign: 'center' }}>No assets found.</td></tr>
        ) : (
          assets.map(asset => (
            <tr key={asset.oracle_number}>
              <td>{asset.oracle_number || '-'}</td>
              <td>{asset.device_type || '-'}</td>
              <td>{asset.model_name || '-'}</td>
              <td>{asset.brand_name || '-'}</td>
              <td>{asset.serial_number || '-'}</td>
              <td>{formatDate(asset.purchase_date)}</td>
              <td>{formatWarrantyExpiry(asset.warranty_expiry)}</td>
              <td>{asset.vendor_name || '-'}</td>
              <td>{asset.tender_no || '-'}</td>
              <td>{formatDateTime(asset.created_at)}</td>
                <td>
                  {(() => {
                    // Check if asset is buyback by checking return status
                    if (asset.return_type === 'buyback') return 'Buyback';
                    // Status mapping logic
                    if (asset.status === 'damaged') return 'Damaged';
                    if (asset.status === 'under repair') return 'Under Repair';
                    if (asset.status === 'assigned') return 'Assigned';
                    // If asset is returned, status should be 'used'
                    if ((!asset.assigned_to || asset.assigned_to === '') && asset.status === 'used') return 'Used';
                    // If asset is new and not assigned, not under repair, not damaged
                    if ((!asset.assigned_to || asset.assigned_to === '') && asset.status === 'new') return 'New';
                    // Fallback to status value or '-'
                    return asset.status ? asset.status.charAt(0).toUpperCase() + asset.status.slice(1) : 'New';
                  })()}
                </td>
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>
);

export default AssetTable;
