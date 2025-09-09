import React, { useEffect, useState } from 'react';
import axios from 'axios';
import '../App.css';
import ReportTable from '../components/Reports/ReportTable';
import ReportFilters from '../components/Reports/ReportFilters';
import AdvancedFiltersPanel from '../components/Reports/AdvancedFiltersPanel';
import AssetDetailsModal from '../components/Reports/AssetDetailsModal';
import PaginationControls from '../components/PaginationControls';
import "./Reports.css";

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const Reports = () => {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [advancedFilters, setAdvancedFilters] = useState({});
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(15);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const fetchAssets = async () => {
    setLoading(true);
    setError('');
    try {
      const params = { ...advancedFilters };
      if (statusFilter !== 'All Status') params.status = statusFilter.toLowerCase();
      const res = await axios.get(`${API_URL}/api/assets`, { params });
      setAssets(res.data);
    } catch (err) {
      setError('Failed to fetch assets.');
    }
    setLoading(false);
  };

  // Expose fetchAssets as fetchReports globally for cross-page refreshes
  window.fetchReports = fetchAssets;

  useEffect(() => {
    fetchAssets();
  }, [statusFilter, advancedFilters]);

  const filteredAssets = assets.filter(asset => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      (asset.oracle_number && asset.oracle_number.toLowerCase().includes(q)) ||
      (asset.model_name && asset.model_name.toLowerCase().includes(q)) ||
      (asset.device_type && asset.device_type.toLowerCase().includes(q)) ||
      (asset.serial_number && asset.serial_number.toLowerCase().includes(q))
    );
  });

  const sortedAssets = [...filteredAssets].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const pagedAssets = sortedAssets.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.ceil(sortedAssets.length / pageSize);

  const handleExport = (format) => {
    // Implement export logic
    console.log(`Exporting to ${format}`);
  };

  const handleRowClick = (asset) => {
    setSelectedAsset(asset);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedAsset(null);
  };

  return (
    <div className="reports-page">
      <div className="reports-header">
        <h2>Reports</h2>
        <div className="export-buttons">
          <button onClick={() => handleExport('PDF')}>Export PDF</button>
          <button onClick={() => handleExport('Excel')}>Export Excel</button>
        </div>
      </div>
      <ReportFilters
        search={search}
        setSearch={setSearch}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        onAdvancedToggle={() => setShowAdvanced(!showAdvanced)}
      />
      {showAdvanced && (
        <AdvancedFiltersPanel
          filters={advancedFilters}
          setFilters={setAdvancedFilters}
        />
      )}
      {loading && <div className="spinner">Loading...</div>}
      {error && <div className="error">{error}</div>}
      <ReportTable assets={pagedAssets} advanced={showAdvanced} onRowClick={handleRowClick} />
      <PaginationControls page={page} setPage={setPage} totalPages={totalPages} />

      {showModal && selectedAsset && (
        <AssetDetailsModal asset={selectedAsset} onClose={handleCloseModal} />
      )}
    </div>
  );
};

export default Reports;
