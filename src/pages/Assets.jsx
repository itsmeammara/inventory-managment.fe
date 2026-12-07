import React, { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import AssetTable, { ASSET_TABLE_COLUMNS, getAssetDeleteBlockReason } from '../components/Assets/AssetTable';
import AssetFormModal from '../components/Assets/AssetFormModal';
import WorkbookInventoryModal from '../components/Assets/WorkbookInventoryModal';
import AssetDetailsModal from '../components/Reports/AssetDetailsModal';
import { FaPlus, FaSearch, FaSpinner, FaUpload, FaTimes, FaFilter } from 'react-icons/fa';
import { API_URL } from '../config';
import { calculateUsefulLifeEnd, calculateYearsAsOfToday } from '../utils/workbookFormula';

const getAssetColumnValue = (asset, key, fallback) => {
  if (key === 'useful_life_end_date') return calculateUsefulLifeEnd(asset.purchase_date, asset.device_type) || fallback;
  if (key === 'years_as_of_today') return calculateYearsAsOfToday(asset.purchase_date) || fallback;
  return fallback;
};

const STATUS_GROUP_MAP = {
  'damaged': ['need to be write off', 'write off', 'damaged'],
  'write off': ['need to be write off', 'write off', 'damaged'],
  'need to be write off': ['need to be write off', 'write off', 'damaged'],
  'under repair': ['recovery pending', 'under repair', 'in repair'],
  'recovery pending': ['recovery pending', 'under repair', 'in repair'],
  'in repair': ['recovery pending', 'under repair', 'in repair'],
  'available': ['available', 'stock'],
  'stock': ['available', 'stock'],
  'assigned': ['assigned', 'in use'],
  'in use': ['assigned', 'in use'],
  'buyback': ['buyback'],
  'auctioned': ['auctioned'],
  'need to be auction': ['need to be auction'],
};

const STATUS_DISPLAY_LABELS = {
  'damaged': 'Damaged / Write Off',
  'write off': 'Write Off',
  'need to be write off': 'Need to be Write Off',
  'under repair': 'Under Repair',
  'recovery pending': 'Under Repair (Recovery Pending)',
  'available': 'Stock / Available',
  'stock': 'Stock / Available',
  'assigned': 'Assigned',
  'in use': 'Assigned (In Use)',
  'buyback': 'Buyback',
  'auctioned': 'Auctioned',
  'need to be auction': 'Needs Auction',
};

const matchesStatus = (assetStatus, filterVal) => {
  if (!filterVal) return true;
  const rawAsset = String(assetStatus || '').trim().toLowerCase();
  const rawFilter = String(filterVal || '').trim().toLowerCase();

  if (rawAsset === rawFilter) return true;

  const targetGroup = STATUS_GROUP_MAP[rawFilter];
  if (targetGroup && targetGroup.includes(rawAsset)) {
    return true;
  }

  const assetGroup = STATUS_GROUP_MAP[rawAsset];
  if (assetGroup && assetGroup.includes(rawFilter)) {
    return true;
  }

  return false;
};

const Assets = () => {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingAsset, setEditingAsset] = useState(null);
  const [viewingAsset, setViewingAsset] = useState(null);
  const [showWorkbookImportModal, setShowWorkbookImportModal] = useState(false);
  const [search, setSearch] = useState('');
  const [columnFilters, setColumnFilters] = useState({});
  const [oracleNumberFilter, setOracleNumberFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalAssets, setTotalAssets] = useState(0);

  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlStatus = (searchParams.get('status') || '').trim();
  
  const fetchAssets = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axiosClient.get(`${API_URL}/api/assets`);
      setAssets(response.data);
      setTotalAssets(response.data.length);
    } catch (fetchError) {
      setError('Failed to fetch assets.');
      console.error('Error fetching assets:', fetchError);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, [location.state]);

  const handleAdd = () => {
    setEditingAsset(null);
    setError('');
    setShowModal(true);
  };

  const handleEdit = (asset) => {
    setEditingAsset(asset);
    setError('');
    setShowModal(true);
  };

  const handleModalClose = () => {
    setShowModal(false);
    setEditingAsset(null);
  };

  const handleModalSubmit = async (data) => {
    setLoading(true);
    setError('');
    try {
      if (editingAsset) {
        await axiosClient.put(`${API_URL}/api/assets/${editingAsset.id}`, data);
      } else {
        await axiosClient.post(`${API_URL}/api/assets`, data);
      }
      await fetchAssets();
      handleModalClose();
    } catch (error) {
      console.error('Error saving asset:', error);
      if (error.response) {
        const errorMessage = error.response.data?.error || 'Failed to save asset.';
        setError(errorMessage);
      } else {
        setError('Error: ' + error.message);
      }
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (asset) => {
    const deleteBlockReason = getAssetDeleteBlockReason(asset);
    if (deleteBlockReason) {
      setError(deleteBlockReason);
      return;
    }
    if (!window.confirm(`Delete asset ${asset.oracle_number || asset.model_name || asset.id}? This cannot be undone.`)) return;
    setLoading(true);
    setError('');
    try {
      await axiosClient.delete(`${API_URL}/api/assets/${asset.id}`);
      await fetchAssets();
    } catch (deleteError) {
      setError(deleteError.response?.data?.error || 'Failed to delete asset.');
    } finally {
      setLoading(false);
    }
  };

  const sortedAssets = assets;

  const filteredAssets = sortedAssets.filter(asset => {
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || String(asset.oracle_number || '').toLowerCase().includes(term) || String(asset.asset_tag || '').toLowerCase().includes(term) || ASSET_TABLE_COLUMNS.some(column =>
      String(getAssetColumnValue(asset, column.key, column.value(asset)) ?? '').toLowerCase().includes(term)
    );
    const matchesColumnFilters = ASSET_TABLE_COLUMNS.every(column => {
      const filter = columnFilters[column.key] || '';
      if (!filter) return true;
      const cellVal = String(getAssetColumnValue(asset, column.key, column.value(asset)) ?? '');
      if (column.key === 'status') {
        return matchesStatus(cellVal, filter);
      }
      return cellVal.toLowerCase() === filter.toLowerCase();
    });
    return matchesSearch && matchesColumnFilters && (!oracleNumberFilter || String(asset.oracle_number || '') === oracleNumberFilter || String(asset.asset_tag || '') === oracleNumberFilter);
  });

  const pagedAssets = filteredAssets.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.ceil(filteredAssets.length / pageSize);

  useEffect(() => {
    setPage(current => Math.min(current, Math.max(1, totalPages)));
  }, [totalPages]);

  useEffect(() => {
    if (urlStatus) {
      setColumnFilters(filters => ({ ...filters, status: urlStatus }));
      setPage(1);
    } else if (location.state?.workbookStatus) {
      setColumnFilters(filters => ({ ...filters, status: location.state.workbookStatus }));
      setPage(1);
    }
  }, [urlStatus, location.state]);

  const handleStatCardClick = (status) => {
    if (!status) {
      handleClearUrlFilter();
      return;
    }
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('status', status);
    setSearchParams(nextParams);
    setColumnFilters(filters => ({ ...filters, status }));
    setPage(1);
  };

  const handleClearUrlFilter = () => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('status');
    setSearchParams(nextParams);
    setColumnFilters(filters => {
      const next = { ...filters };
      delete next.status;
      return next;
    });
    setPage(1);
  };

  const handleColumnFilterChange = (key, value) => {
    if (key === 'status') {
      const nextParams = new URLSearchParams(searchParams);
      if (value) {
        nextParams.set('status', value);
      } else {
        nextParams.delete('status');
      }
      setSearchParams(nextParams);
    }
    setColumnFilters(filters => ({ ...filters, [key]: value }));
    setPage(1);
  };

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1); // Reset to first page when searching
  };

  const handleViewAll = () => {
    setSearch('');
    setColumnFilters({});
    setOracleNumberFilter('');
    setSearchParams({});
    setPage(1);
  };

  const handlePageChange = (newPage) => {
    setPage(newPage);
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const pages = [];
    const maxVisiblePages = 5;
    
    let startPage = Math.max(1, page - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    // Previous button
    if (page > 1) {
      pages.push(
        <button
          key="prev"
          onClick={() => handlePageChange(page - 1)}
          className="px-3 py-2 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors duration-200"
        >
          Previous
        </button>
      );
    }

    // Page numbers
    for (let i = startPage; i <= endPage; i++) {
      pages.push(
        <button
          key={i}
          onClick={() => handlePageChange(i)}
          className={`px-3 py-2 text-sm rounded-lg transition-colors duration-200 ${
            i === page
              ? 'bg-blue-500 text-white'
              : 'text-gray-700 hover:bg-gray-100'
          }`}
        >
          {i}
        </button>
      );
    }

    // Next button
    if (page < totalPages) {
      pages.push(
        <button
          key="next"
          onClick={() => handlePageChange(page + 1)}
          className="px-3 py-2 text-sm text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors duration-200"
        >
          Next
        </button>
      );
    }

    return (
      <div className="flex items-center justify-between mt-6">
        <div className="text-sm text-gray-700">
          Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, filteredAssets.length)} of {filteredAssets.length} results
        </div>
        <div className="flex items-center space-x-1">
          {pages}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-transparent p-4 md:p-6">
      {/* Header Section */}
      <div className="mb-2">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5 mb-6">
          <div
            onClick={() => handleStatCardClick('')}
            className="bg-white dark:bg-slate-900/90 rounded-2xl p-6 shadow-xl border border-slate-100 dark:border-slate-800/80 cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl select-none relative overflow-hidden group"
            title="Show All Assets"
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 to-teal-600 absolute top-0 left-0"></div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Total Assets</p>
                <p className="text-3xl font-black text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">{totalAssets}</p>
              </div>
              <div className="w-13 h-13 p-3 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-emerald-500/30 group-hover:scale-110 transition-transform">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
                </svg>
              </div>
            </div>
          </div>

          <div
            onClick={() => handleStatCardClick('available')}
            className="bg-white dark:bg-slate-900/90 rounded-2xl p-6 shadow-xl border border-slate-100 dark:border-slate-800/80 cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl select-none relative overflow-hidden group"
            title="Filter by Available / Stock"
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-cyan-500 to-sky-600 absolute top-0 left-0"></div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Available in Stock</p>
                <p className="text-3xl font-black text-cyan-700 dark:text-cyan-400">
                  {assets.filter(a => ['available', 'stock'].includes(String(a.status || '').trim().toLowerCase())).length}
                </p>
              </div>
              <div className="w-13 h-13 p-3 bg-gradient-to-br from-cyan-500 to-sky-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-cyan-500/30 group-hover:scale-110 transition-transform">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
              </div>
            </div>
          </div>

          <div
            onClick={() => handleStatCardClick('assigned')}
            className="bg-white dark:bg-slate-900/90 rounded-2xl p-6 shadow-xl border border-slate-100 dark:border-slate-800/80 cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl select-none relative overflow-hidden group"
            title="Filter by Assigned"
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 to-indigo-600 absolute top-0 left-0"></div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Assigned</p>
                <p className="text-3xl font-black text-blue-700 dark:text-blue-400">
                  {assets.filter(a => ['assigned', 'in use'].includes(String(a.status || '').trim().toLowerCase())).length}
                </p>
              </div>
              <div className="w-13 h-13 p-3 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-500/30 group-hover:scale-110 transition-transform">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                </svg>
              </div>
            </div>
          </div>

          <div
            onClick={() => handleStatCardClick('recovery pending')}
            className="bg-white dark:bg-slate-900/90 rounded-2xl p-6 shadow-xl border border-slate-100 dark:border-slate-800/80 cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl select-none relative overflow-hidden group"
            title="Filter by Under Repair"
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 to-orange-600 absolute top-0 left-0"></div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Under Repair</p>
                <p className="text-3xl font-black text-amber-700 dark:text-amber-400">
                  {assets.filter(a => ['under repair', 'in repair', 'recovery pending'].includes(String(a.status || '').trim().toLowerCase())).length}
                </p>
              </div>
              <div className="w-13 h-13 p-3 bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-amber-500/30 group-hover:scale-110 transition-transform">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Active URL Status Filter Banner */}
        {urlStatus && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/90 dark:bg-emerald-950/40 px-5 py-3.5 text-emerald-950 dark:text-emerald-200 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/30">
                <FaFilter className="text-sm" />
              </span>
              <div>
                <span className="text-sm font-semibold">
                  Active Filter: <strong className="font-bold text-emerald-800 dark:text-emerald-300">{STATUS_DISPLAY_LABELS[urlStatus.toLowerCase()] || urlStatus}</strong>
                </span>
                <span className="ml-2.5 inline-flex items-center rounded-full bg-emerald-200/90 dark:bg-emerald-900/60 px-2.5 py-0.5 text-xs font-bold text-emerald-900 dark:text-emerald-200">
                  {filteredAssets.length} matching {filteredAssets.length === 1 ? 'asset' : 'assets'}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClearUrlFilter}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 shadow-sm transition-all hover:bg-emerald-50 dark:hover:bg-slate-700 cursor-pointer"
            >
              <FaTimes className="text-xs" />
              <span>Clear Filter</span>
            </button>
          </div>
        )}

        {/* Search and Filter Bar */}
        <div className="bg-white dark:bg-slate-900/90 rounded-2xl p-6 shadow-xl border border-slate-100 dark:border-slate-800 mb-6 relative overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 absolute top-0 left-0"></div>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center space-x-4 flex-1 min-w-[280px]">
              <div className="relative flex-1 max-w-md">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <FaSearch className="text-emerald-500" />
                </div>
                <input
                  type="text"
                  placeholder="Search by Oracle #, Tag, Serial, Model..."
                  value={search}
                  onChange={handleSearchChange}
                  className="block w-full pl-10 pr-3 py-3 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 font-medium text-sm transition-all"
                />
              </div>
              {search && (
                <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 px-2 py-1 bg-emerald-50 dark:bg-emerald-950/60 rounded-lg">
                  {filteredAssets.length} results found
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowWorkbookImportModal(true)}
                className="px-5 py-3 bg-slate-800 dark:bg-slate-800 text-white border border-slate-700 rounded-xl hover:bg-slate-700 transition-all duration-200 font-bold flex items-center space-x-2 shadow-md hover:shadow-lg active:scale-95 text-sm"
              >
                <FaUpload className="text-sm text-emerald-400" />
                <span>Import Workbook</span>
              </button>
              <button
                onClick={handleAdd}
                className="px-6 py-3 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white rounded-xl hover:brightness-105 active:scale-95 shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 transition-all duration-200 font-bold flex items-center space-x-2 text-sm"
              >
                <FaPlus className="text-sm" />
                <span>Add Asset</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
          <div className="flex items-center">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            {error}
          </div>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="flex flex-col items-center space-y-4">
            <FaSpinner className="animate-spin text-4xl text-blue-600" />
            <p className="text-gray-600 font-medium">Loading assets...</p>
          </div>
        </div>
      )}

      {/* Asset Table */}
      {!loading && (
        <AssetTable
          assets={pagedAssets}
          allAssets={assets}
          onViewAll={handleViewAll}
          onView={asset => setViewingAsset(asset)}
          onEdit={handleEdit}
          onDelete={handleDelete}
          columnFilters={columnFilters}
          oracleNumberFilter={oracleNumberFilter}
          onOracleNumberFilterChange={value => {
            setOracleNumberFilter(value);
            setPage(1);
          }}
          onColumnFilterChange={handleColumnFilterChange}
        />
      )}

      {/* Pagination */}
      {!loading && renderPagination()}

      {/* Modals */}
      {showModal && (
        <AssetFormModal
          key={editingAsset?.id || 'new'}
          asset={editingAsset}
          onClose={handleModalClose}
          onSubmit={handleModalSubmit}
        />
      )}

      {showWorkbookImportModal && (
        <WorkbookInventoryModal onClose={() => setShowWorkbookImportModal(false)} />
      )}

      {viewingAsset && (
        <AssetDetailsModal
          asset={viewingAsset}
          onClose={() => setViewingAsset(null)}
        />
      )}

    </div>
  );
};

export default Assets;
