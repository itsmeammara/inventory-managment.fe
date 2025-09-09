import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { formatDate, formatWarrantyExpiry } from '../../utils/dateFormatter';
import './AllAssetsModal.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const AllAssetsModal = ({ onClose, assets: initialAssets, stockOnly = false }) => {
  const [assets, setAssets] = useState(initialAssets || []);
  const [filteredAssets, setFilteredAssets] = useState(initialAssets || []);
  const [searchTerm, setSearchTerm] = useState('');
  const [purchaseDateStart, setPurchaseDateStart] = useState('');
  const [assetStatusFilter, setAssetStatusFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch assets if not provided
  useEffect(() => {
    if (!initialAssets || initialAssets.length === 0) {
      fetchAssets();
    }
  }, [initialAssets]);

  // Refetch assets when assetStatusFilter changes
  useEffect(() => {
    if (!initialAssets || initialAssets.length === 0) {
      fetchAssets();
    }
  }, [assetStatusFilter]);

const fetchAssets = async () => {
    setLoading(true);
    setError('');
    try {
        const params = {};
    if (assetStatusFilter === 'new') {
      params.new = 'true';
        } else if (assetStatusFilter === 'stock' || stockOnly) {
            params.stock = 'true';
        }
        if (stockOnly) {
            params.unassigned = 'true';  // Add this line to filter unassigned assets
        }
        const res = await axios.get(`${API_URL}/api/assets`, { params });
        setAssets(res.data);
        setFilteredAssets(res.data);
    } catch (err) {
        setError('Failed to fetch assets.');
    }
    setLoading(false);
};

  // Apply filters whenever filter criteria change
  useEffect(() => {
    let result = assets;

    // Text search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(asset =>
        (asset.oracle_number && asset.oracle_number.toLowerCase().includes(term)) ||
        (asset.device_type && asset.device_type.toLowerCase().includes(term)) ||
        (asset.model_name && asset.model_name.toLowerCase().includes(term)) ||
        (asset.serial_number && asset.serial_number.toLowerCase().includes(term)) ||
        (asset.unit_price && asset.unit_price.toString().includes(term))
      );
    }

    // Purchase date filter
    if (purchaseDateStart) {
      result = result.filter(asset => asset.purchase_date && asset.purchase_date >= purchaseDateStart);
    }

    setFilteredAssets(result);
  }, [assets, searchTerm, purchaseDateStart]);

  const handleExport = (exportFilteredOnly) => {
    const dataToExport = exportFilteredOnly ? filteredAssets : assets;
    
    if (dataToExport.length === 0) {
      alert('No data to export');
      return;
    }

    // Create CSV content with all required fields
    const headers = [
      'Oracle Number',
      'Device Name',
      'Device Type',
      'Device Brand',
      'Model Name',
      'Serial Number',
      'Unit Price',
      'Purchase Date',
      'Warranty Expiry',
      'Vendor Name',
      'Tender Name',
      'Notes'
    ];
    
    const csvContent = [
      headers.join(','),
      ...dataToExport.map(asset => [
        asset.oracle_number || '',
        asset.device_name || '',
        asset.type || '',
        asset.brand || '',
        asset.model || '',
        asset.serial_number || '',
        asset.price || asset.purchase_price || '',
        asset.purchase_date || '',
        asset.warranty_expiry || '',
        asset.vendor_name || asset.supplier || '',
        asset.tender_name || '',
        asset.notes || asset.description || ''
      ].map(field => `"${field}"`).join(','))
    ].join('\n');

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `assets_${exportFilteredOnly ? 'filtered' : 'all'}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <button className="modal-close-btn" onClick={onClose}>×</button>
        <h3>All Assets Details</h3>

        {/* Search and filter section */}
        <div className="search-filter-section" style={{ marginBottom: '1rem' }}>
          <input
            type="text"
            placeholder="Search by Oracle Number, Type, Model, Serial Number, Price"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ marginRight: '1rem', padding: '0.5rem', width: '50%' }}
          />
          <select
            value={assetStatusFilter}
            onChange={(e) => setAssetStatusFilter(e.target.value)}
            style={{ marginRight: '1rem', padding: '0.5rem' }}
          >
            <option value="all">All Statuses</option>
            <option value="new">New</option>
            <option value="used">Used</option>
            <option value="under repair">Under Repair</option>
            <option value="damaged">Damaged</option>
            <option value="auctioned">Auctioned</option>
            <option value="buyback">Buyback</option>
          </select>
          <input
            type="date"
            value={purchaseDateStart}
            onChange={(e) => setPurchaseDateStart(e.target.value)}
            style={{ padding: '0.5rem' }}
          />
        </div>

        {/* Download buttons */}
        <div style={{ marginBottom: '1rem' }}>
          <button onClick={() => handleExport(false)} style={{ marginRight: '1rem' }}>
            Download All
          </button>
          <button onClick={() => handleExport(true)}>
            Download Filtered
          </button>
        </div>

        {loading && <div className="spinner">Loading...</div>}
        {error && <div className="error">{error}</div>}

        <div className="asset-table-wrapper">
          <table className="asset-table">
            <thead>
              <tr>
                <th>Oracle Asset Number</th>
                <th>Type</th>
                <th>Model</th>
                <th>Brand</th>
                <th>Serial Number</th>
                <th>Price (PKR)</th>
                <th>Purchase Date</th>
                <th>Warranty Expiry</th>
                <th>Vendor Name</th>
                <th>Tender No</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredAssets.length === 0 ? (
                <tr><td colSpan="11" style={{ textAlign: 'center' }}>No assets found.</td></tr>
              ) : (
                filteredAssets.map((asset) => (
                  <tr key={asset.id}>
                    <td>{asset.oracle_number || '-'}</td>
                    <td>{asset.device_type || '-'}</td>
                    <td>{asset.model_name || '-'}</td>
                    <td>{asset.brand_name || '-'}</td>
                    <td>{asset.serial_number || '-'}</td>
                    <td>{asset.unit_price || 0}</td>
                    <td>{formatDate(asset.purchase_date)}</td>
                    <td>{formatWarrantyExpiry(asset.warranty_expiry)}</td>
                    <td>{asset.vendor_name || '-'}</td>
                    <td>{asset.tender_no || '-'}</td>
                    <td>
                      {(() => {
                        // Check if asset is buyback by checking return status
                        if (asset.return_type === 'buyback') return 'Buyback';
                        // Status mapping logic
                        if (asset.status === 'under repair') return 'Under Repair';
                        if (asset.status === 'damaged') return 'Damaged';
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
      </div>
    </div>
  );
};

export default AllAssetsModal;
