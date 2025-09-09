import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import '../App.css';
import AssetTable from '../components/Assets/AssetTable';
import AssetFormModal from '../components/Assets/AssetFormModal';
import AssetFilters from '../components/Assets/AssetFilters';
import PaginationControls from '../components/PaginationControls';
import AllAssetsModal from '../components/Assets/AllAssetsModal';
import "./Assets.css";

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const Assets = () => {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showAllAssetsModal, setShowAllAssetsModal] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);

  const location = useLocation();
  
  const fetchAssets = async (showStockAssets = false) => {
    setLoading(true);
    setError('');
    try {
      const params = showStockAssets ? { stock: true } : {};
      // Add support for buyback filter if needed in future
      const res = await axios.get(`${API_URL}/api/assets`, { params });
      setAssets(res.data);
    } catch (err) {
      setError('Failed to fetch assets.');
    }
    setLoading(false);
  };

  // Expose fetchAssets globally for cross-page refreshes
  window.fetchAssets = fetchAssets;

  useEffect(() => {
    if (location.state && (location.state.showAllAssets || location.state.showStockAssets)) {
      setShowAllAssetsModal(true);
    }
    fetchAssets();  // Always fetch all assets
  }, [location.state]);

  const handleAdd = () => {
    setShowModal(true);
  };

  const handleModalClose = () => {
    setShowModal(false);
  };

  const handleModalSubmit = async (data) => {
    setLoading(true);
    setError('');
    try {
      await axios.post(`${API_URL}/api/assets`, data);
      fetchAssets();
      setShowModal(false);
    } catch (error) {
      console.error('Error saving asset:', error);
      if (error.response) {
        const errorMessage = error.response.data?.error || 'Failed to save asset.';
        setError(errorMessage);
      } else {
        setError('Error: ' + error.message);
      }
    }
    setLoading(false);
  };

  const sortedAssets = [...assets].sort((a, b) => {
    const dateA = new Date(a.timestamp);
    const dateB = new Date(b.timestamp);
    return dateB - dateA; // Descending order (newest first)
  });

  const filteredAssets = assets.filter(asset => {
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      (asset.oracle_number && asset.oracle_number.toLowerCase().includes(q)) ||
      (asset.device_name && asset.device_name.toLowerCase().includes(q)) ||
      (asset.type && asset.type.toLowerCase().includes(q)) ||
      (asset.serial_number && asset.serial_number.toLowerCase().includes(q))
    );
  });

  const pagedAssets = filteredAssets.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.ceil(filteredAssets.length / pageSize);

  const handleViewAllAssets = (stockOnly = false) => {
    fetchAssets();  // Ensure all assets are fetched
    setShowAllAssetsModal(true);
  };

  return (
    <div className="assets-page">
      <div className="assets-header">
        <h2>Asset Management</h2>
        <button className="add-asset-btn" onClick={handleAdd}>+ Add Asset</button>
      </div>
      <AssetFilters search={search} setSearch={setSearch} />
      {loading && <div className="spinner">Loading...</div>}
      {error && <div className="error">{error}</div>}
      <AssetTable assets={pagedAssets} />
      <div className="view-all-container">
        <button className="view-all-btn" onClick={handleViewAllAssets}>View All Assets</button>
      </div>
      <PaginationControls page={page} setPage={setPage} totalPages={totalPages} />
      {showModal && (
        <AssetFormModal
          onClose={handleModalClose}
          onSubmit={handleModalSubmit}
        />
      )}
  {showAllAssetsModal && (
    <AllAssetsModal
      onClose={() => setShowAllAssetsModal(false)}
      assets={assets}
      stockOnly={false}
    />
  )}
    </div>
  );
};

export default Assets;
