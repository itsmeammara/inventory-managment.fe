import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import axios from 'axios';
import AssetTable, { ASSET_TABLE_COLUMNS } from '../components/Assets/AssetTable';
import AssetFormModal from '../components/Assets/AssetFormModal';
import WorkbookInventoryModal from '../components/Assets/WorkbookInventoryModal';
import { FaPlus, FaSearch, FaSpinner, FaUpload } from 'react-icons/fa';
import { API_URL } from '../config';
import { calculateUsefulLifeEnd, calculateYearsAsOfToday, workbookValue } from '../utils/workbookFormula';

const getAssetColumnValue = (asset, key, fallback) => {
  if (key === 'useful_life_end_date') return calculateUsefulLifeEnd(asset.purchase_date, asset.device_type) || fallback;
  if (key === 'years_as_of_today') return calculateYearsAsOfToday(asset.purchase_date) || fallback;
  return fallback;
};

const Assets = () => {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showWorkbookImportModal, setShowWorkbookImportModal] = useState(false);
  const [search, setSearch] = useState('');
  const [columnFilters, setColumnFilters] = useState({});
  const [oracleNumberFilter, setOracleNumberFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalAssets, setTotalAssets] = useState(0);

  const location = useLocation();
  
  const fetchWorkbookAssets = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await axios.get(`${API_URL}/api/workbook-inventory`);
      const rows = response.data.rows || [];
      setAssets(rows.map(row => {
        const data = row.data;
        const price = Number(String(workbookValue(data, 'Invoice Price') || '').replace(/[^0-9.-]/g, '')) || null;
        return {
          id: row.id,
          oracle_number: String(workbookValue(data, 'S. No.') || row.row_number),
          workbook_row_number: workbookValue(data, 'S. No.') || row.row_number,
          device_type: workbookValue(data, 'Item Type'),
          status: workbookValue(data, 'Item Status'),
          purchase_through: workbookValue(data, 'Item Purchase Through'),
          custodian: workbookValue(data, 'Custodian/ User/Floors'),
          designation: workbookValue(data, 'Designation'),
          department: workbookValue(data, 'Department'),
          grade: workbookValue(data, 'Grade'),
          model_name: workbookValue(data, 'Model'),
          serial_number: workbookValue(data, 'Serial No.'),
          purchase_date: workbookValue(data, 'Date of Purchase'),
          useful_life_end_date: workbookValue(data, 'Date of Completion'),
          years_as_of_today: workbookValue(data, 'No. of Years'),
          eligible_for_new_laptop: workbookValue(data, 'Eligible For New Laptop'),
          consent_new_laptop: workbookValue(data, 'Consent for Purchase of New Laptop'),
          old_laptop_model: workbookValue(data, 'Old Laptop Model'),
          consent_old_laptop: workbookValue(data, 'Consent for Purchase of Old Laptop'),
          asset_tag: workbookValue(data, 'Asset Tag'),
          unit_price: price,
          vendor_name: workbookValue(data, 'Vendor'),
          remarks: workbookValue(data, 'Rmarks'),
          assigned_to: workbookValue(data, 'Item Status') === 'In Use' ? workbookValue(data, 'Custodian/ User/Floors') : '',
        };
      }));
      setTotalAssets(rows.length);
    } catch (fetchError) {
      setError('Failed to fetch the workbook inventory.');
      console.error('Error fetching workbook inventory:', fetchError);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkbookAssets();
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
      const nextRow = {
        'S. No.': assets.length + 1,
        'Item Type': data.device_type,
        'Item Status': 'Stock',
        'Item Purchase Through': data.tender_no || '',
        'Custodian/ User/Floors': '',
        Designation: '',
        Department: '',
        Grade: '',
        Model: data.model_name || '',
        'Serial No.': data.serial_number || '',
        'Date of Purchase': data.purchase_date || '',
        Todate: new Date().toLocaleDateString(),
        'Date of Completion /Useful Life. 5 Years For Laptop 7 Years For Desktop': '',
        'No. of Years as of Today': '',
        'Eligible For New Laptop': '',
        'Consent for Purchase of New Laptop (Yes/No)': '',
        'Old Laptop Model': '',
        'Consent for Purchase of Old Laptop (Yes/No)': '',
        'Asset Tag': '',
        'Invoice Price': data.unit_price || '',
        Vendor: data.vendor_name || '',
        Rmarks: data.notes || '',
      };
      await axios.post(`${API_URL}/api/workbook-inventory/rows`, { data: nextRow });
      await fetchWorkbookAssets();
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

  const sortedAssets = assets;

  const filteredAssets = sortedAssets.filter(asset => {
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || String(asset.oracle_number || '').toLowerCase().includes(term) || ASSET_TABLE_COLUMNS.some(column =>
      String(getAssetColumnValue(asset, column.key, column.value(asset)) ?? '').toLowerCase().includes(term)
    );
    const matchesColumnFilters = ASSET_TABLE_COLUMNS.every(column => {
      const filter = columnFilters[column.key] || '';
      return !filter || String(getAssetColumnValue(asset, column.key, column.value(asset)) ?? '') === filter;
    });
    return matchesSearch && matchesColumnFilters && (!oracleNumberFilter || String(asset.oracle_number || '') === oracleNumberFilter);
  });

  const pagedAssets = filteredAssets.slice((page - 1) * pageSize, page * pageSize);
  const totalPages = Math.ceil(filteredAssets.length / pageSize);

  useEffect(() => {
    const requestedStatus = location.state?.workbookStatus;
    if (requestedStatus) {
      setColumnFilters(filters => ({ ...filters, status: requestedStatus }));
      setPage(1);
    }
  }, [location.state]);

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setPage(1); // Reset to first page when searching
  };

  const handleViewAll = () => {
    setSearch('');
    setColumnFilters({});
    setOracleNumberFilter('');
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
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 p-6">
      {/* Header Section */}
      <div className="mb-2">
        {/* <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Asset Management</h1>
            <p className="text-gray-600">Manage your IT inventory and asset lifecycle</p>
          </div>
          
        </div> */}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Assets</p>
                <p className="text-2xl font-bold text-gray-900">{totalAssets}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Available</p>
                <p className="text-2xl font-bold text-green-600">
                  {assets.filter(a => ['Stock', 'In Use'].includes(a.status)).length}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Assigned</p>
                <p className="text-2xl font-bold text-blue-600">
                  {assets.filter(a => a.status === 'In Use').length}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path>
                </svg>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Under Repair</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {assets.filter(a => a.status === 'Recovery Pending').length}
                </p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filter Bar */}
        <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-200 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 flex-1">
              <div className="relative flex-1 max-w-md">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FaSearch className="text-gray-400" />
                </div>
                <input
                  type="text"
                  placeholder="Search assets..."
                  value={search}
                  onChange={handleSearchChange}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white text-gray-900 placeholder-gray-500"
                />
              </div>
              {search && (
                <div className="text-sm text-gray-600">
                  {filteredAssets.length} results found
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowWorkbookImportModal(true)}
                className="px-5 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white rounded-xl hover:from-emerald-700 hover:to-emerald-800 transition-all duration-200 font-medium flex items-center space-x-2 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              >
                <FaUpload className="text-sm" />
                <span>Import Workbook</span>
              </button>
              <button
                onClick={handleAdd}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium flex items-center space-x-2 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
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
          columnFilters={columnFilters}
          oracleNumberFilter={oracleNumberFilter}
          onOracleNumberFilterChange={value => {
            setOracleNumberFilter(value);
            setPage(1);
          }}
          onColumnFilterChange={(key, value) => {
            setColumnFilters(filters => ({ ...filters, [key]: value }));
            setPage(1);
          }}
        />
      )}

      {/* Pagination */}
      {!loading && renderPagination()}

      {/* Modals */}
      {showModal && (
        <AssetFormModal
          onClose={handleModalClose}
          onSubmit={handleModalSubmit}
        />
      )}

      {showWorkbookImportModal && (
        <WorkbookInventoryModal onClose={() => setShowWorkbookImportModal(false)} />
      )}

    </div>
  );
};

export default Assets;