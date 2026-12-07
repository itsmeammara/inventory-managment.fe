import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import axiosClient from "../api/axiosClient";
import { ArrowLeft, ShoppingCart, AlertTriangle, Download, Search, X, ChevronLeft, ChevronRight } from 'lucide-react';

import { formatDate, formatDateTime } from "../utils/dateFormatter";
import { API_URL } from '../config';

function ReturnPage() {
  const location = useLocation();
  const [formData, setFormData] = useState({
    oracle_number: "",
    asset_type: "",
    asset_model: "",
    employee_name: "",
    employee_department: "",
    employee_designation: "",
    allocation_date: "",
    expected_return_date: "",
    return_date: "",
    condition: "",
    return_option: "",
    voucher: null,
    comments: ""
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  // Return Asset Card states
  const [returnedAssets, setReturnedAssets] = useState([]);
  const [filteredAssets, setFilteredAssets] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [conditionFilter, setConditionFilter] = useState("All");

  // Buyback Asset Card states
  const [buybackAssets, setBuybackAssets] = useState([]);
  const [filteredBuybackAssets, setFilteredBuybackAssets] = useState([]);
  const [buybackSearchTerm, setBuybackSearchTerm] = useState("");
  const [buybackStartDate, setBuybackStartDate] = useState("");
  const [buybackEndDate, setBuybackEndDate] = useState("");
  const [showBuybackModal, setShowBuybackModal] = useState(false);

  // Damaged Asset Card states
  const [damagedAssets, setDamagedAssets] = useState([]);
  const [filteredDamagedAssets, setFilteredDamagedAssets] = useState([]);
  const [damagedSearchTerm, setDamagedSearchTerm] = useState("");
  const [damagedStartDate, setDamagedStartDate] = useState("");
  const [damagedEndDate, setDamagedEndDate] = useState("");
  const [showDamagedModal, setShowDamagedModal] = useState(false);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [buybackCurrentPage, setBuybackCurrentPage] = useState(1);
  const [damagedCurrentPage, setDamagedCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  const [allAssets, setAllAssets] = useState([]);
  const [showAssetSuggestions, setShowAssetSuggestions] = useState(false);

  const fetchAssignedOracleNumbers = () => {
    axiosClient.get(`${API_URL}/api/assets`)
      .then(res => {
        setAllAssets(res.data);
      })
      .catch(err => {
        console.error("Failed to fetch assets for autocomplete", err);
      });
  };

  const fetchReturns = () => {
    axiosClient.get(`${API_URL}/api/returns`)
      .then(res => {
        const normalized = res.data.map(asset => ({ ...asset, return_type: String(asset.return_type).trim().toLowerCase() }));
        setReturnedAssets(normalized.filter(a => a.return_type === 'returned_to_inventory'));
        setFilteredAssets(normalized.filter(a => a.return_type === 'returned_to_inventory'));
        setBuybackAssets(normalized.filter(a => a.return_type === 'buyback'));
        setFilteredBuybackAssets(normalized.filter(a => a.return_type === 'buyback'));
        const auctionOrDamaged = normalized.filter(a => a.return_type === 'damaged' || a.return_type === 'need_to_be_auction');
        setDamagedAssets(auctionOrDamaged);
        setFilteredDamagedAssets(auctionOrDamaged);
      })
      .catch(err => {
        console.error("Failed to fetch returned assets", err);
      });
  };

  useEffect(() => {
    fetchAssignedOracleNumbers();
    fetchReturns();
  }, []);

  // Pagination logic
  const getPaginatedData = (data, page) => {
    const startIndex = (page - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return data.slice(startIndex, endIndex);
  };

  const getTotalPages = (dataLength) => {
    return Math.ceil(dataLength / itemsPerPage);
  };

  // Filtering logic
  useEffect(() => {
    let filtered = returnedAssets.filter(asset => String(asset.return_type).trim().toLowerCase() === 'returned_to_inventory');

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(asset =>
        (asset.oracle_number && asset.oracle_number.toLowerCase().includes(term)) ||
        (asset.asset_tag && asset.asset_tag.toLowerCase().includes(term)) ||
        (asset.asset_type && asset.asset_type.toLowerCase().includes(term)) ||
        (asset.asset_model && asset.asset_model.toLowerCase().includes(term)) ||
        (asset.serial_number && asset.serial_number.toLowerCase().includes(term)) ||
        (asset.employee_name && asset.employee_name.toLowerCase().includes(term)) ||
        (asset.employee_department && asset.employee_department.toLowerCase().includes(term)) ||
        (asset.employee_designation && asset.employee_designation.toLowerCase().includes(term))
      );
    }

    if (conditionFilter !== "All") {
      filtered = filtered.filter(asset => asset.condition === conditionFilter);
    }

    if (startDate && endDate) {
      filtered = filtered.filter(asset => {
        const returnDate = new Date(asset.return_date);
        const start = new Date(startDate);
        const end = new Date(endDate);
        return returnDate >= start && returnDate <= end;
      });
    }

    setFilteredAssets(filtered);
  }, [returnedAssets, searchTerm, conditionFilter, startDate, endDate]);

  // Buyback filtering logic
  useEffect(() => {
    let filtered = buybackAssets.filter(asset => String(asset.return_type).trim().toLowerCase() === 'buyback');

    if (buybackSearchTerm) {
      const term = buybackSearchTerm.toLowerCase();
      filtered = filtered.filter(asset =>
        (asset.oracle_number && asset.oracle_number.toLowerCase().includes(term)) ||
        (asset.asset_tag && asset.asset_tag.toLowerCase().includes(term)) ||
        (asset.asset_type && asset.asset_type.toLowerCase().includes(term)) ||
        (asset.asset_model && asset.asset_model.toLowerCase().includes(term)) ||
        (asset.serial_number && asset.serial_number.toLowerCase().includes(term)) ||
        (asset.employee_name && asset.employee_name.toLowerCase().includes(term)) ||
        (asset.employee_department && asset.employee_department.toLowerCase().includes(term)) ||
        (asset.employee_designation && asset.employee_designation.toLowerCase().includes(term))
      );
    }

    if (buybackStartDate && buybackEndDate) {
      filtered = filtered.filter(asset => {
        const returnDate = new Date(asset.return_date);
        const start = new Date(buybackStartDate);
        const end = new Date(buybackEndDate);
        return returnDate >= start && returnDate <= end;
      });
    }

    setFilteredBuybackAssets(filtered);
  }, [buybackAssets, buybackSearchTerm, buybackStartDate, buybackEndDate]);

  // Damaged / Need to be Auctioned filtering logic
  useEffect(() => {
    let filtered = damagedAssets.filter(asset =>
      (String(asset.return_type).trim().toLowerCase() === 'damaged' ||
       String(asset.return_type).trim().toLowerCase() === 'need_to_be_auction') &&
      String(asset.asset_status).trim().toLowerCase() !== 'auctioned'
    );

    if (damagedSearchTerm) {
      const term = damagedSearchTerm.toLowerCase();
      filtered = filtered.filter(asset =>
        (asset.oracle_number && asset.oracle_number.toLowerCase().includes(term)) ||
        (asset.asset_tag && asset.asset_tag.toLowerCase().includes(term)) ||
        (asset.asset_type && asset.asset_type.toLowerCase().includes(term)) ||
        (asset.asset_model && asset.asset_model.toLowerCase().includes(term)) ||
        (asset.serial_number && asset.serial_number.toLowerCase().includes(term)) ||
        (asset.employee_name && asset.employee_name.toLowerCase().includes(term)) ||
        (asset.employee_department && asset.employee_department.toLowerCase().includes(term)) ||
        (asset.employee_designation && asset.employee_designation.toLowerCase().includes(term))
      );
    }

    if (damagedStartDate && damagedEndDate) {
      filtered = filtered.filter(asset => {
        const returnDate = new Date(asset.return_date);
        const start = new Date(damagedStartDate);
        const end = new Date(damagedEndDate);
        return returnDate >= start && returnDate <= end;
      });
    }

    setFilteredDamagedAssets(filtered);
  }, [damagedAssets, damagedSearchTerm, damagedStartDate, damagedEndDate]);

  // Check for navigation state to open modals
  useEffect(() => {
    if (location.state?.openDamagedModal) {
      setShowDamagedModal(true);
    }
    if (location.state?.openBuybackModal) {
      setShowBuybackModal(true);
    }
  }, [location.state]);

  const handleOracleNumberChange = async (e) => {
    const oracleNumber = e.target.value;
    setFormData({ ...formData, oracle_number: oracleNumber });

    // Clear any previous errors
    setErrors(prev => ({ ...prev, oracle_number: "", submit: "" }));

    if (oracleNumber) {
      try {
        // Check if asset is under repair
        const repairResponse = await axiosClient.get(`${API_URL}/api/repairs/under-repair/oracle-numbers`);
        const underRepairOracleNumbers = repairResponse.data.oracle_numbers || [];

        if (underRepairOracleNumbers.includes(oracleNumber)) {
          setErrors(prev => ({
            ...prev,
            oracle_number: "This asset is currently under repair and cannot be processed here."
          }));
          // Clear the form data if asset is under repair
          setFormData(prev => ({
            ...prev,
            asset_type: "",
            asset_model: "",
            employee_name: "",
            employee_department: "",
            employee_designation: "",
            allocation_date: "",
            expected_return_date: ""
          }));
          return;
        }

        const response = await axiosClient.get(`${API_URL}/api/assets/${encodeURIComponent(oracleNumber)}/assignment-details`);
        const assignmentData = response.data;
        if (underRepairOracleNumbers.includes(assignmentData.oracle_number)) {
          setErrors(prev => ({ ...prev, oracle_number: 'This asset is currently under repair and cannot be processed here.' }));
          return;
        }

        setFormData(prev => ({
          ...prev,
          asset_type: assignmentData.asset_type || "",
          asset_model: assignmentData.asset_model || "",
          employee_name: assignmentData.employee_name || "",
          employee_department: assignmentData.employee_department || "",
          employee_designation: assignmentData.employee_designation || "",
          allocation_date: assignmentData.allocation_date || "",
          expected_return_date: assignmentData.expected_return_date || ""
        }));
      } catch (error) {
        console.error("Failed to fetch assignment details", error);
        setErrors(prev => ({
          ...prev,
          oracle_number: error.response?.data?.error || "Failed to identify this asset. Please try again."
        }));
      }
    }
  };

  const selectAssetIdentifier = (asset) => {
    const ident = asset.oracle_number && !asset.oracle_number.startsWith('WB-') && !/^AUTO[a-f0-9]{32}$/i.test(asset.oracle_number)
      ? asset.oracle_number
      : (asset.asset_tag || asset.serial_number || `ID:${asset.id}`);
    
    setShowAssetSuggestions(false);
    handleOracleNumberChange({ target: { value: ident } });
  };

  const filteredAssetSuggestions = (() => {
    const q = (formData.oracle_number || '').trim().toLowerCase();
    if (q.length < 2) return [];
    return (allAssets || []).filter(a => (
      (a.oracle_number && a.oracle_number.toLowerCase().includes(q)) ||
      (a.asset_tag && a.asset_tag.toLowerCase().includes(q)) ||
      (a.serial_number && a.serial_number.toLowerCase().includes(q)) ||
      (a.model_name && a.model_name.toLowerCase().includes(q)) ||
      (a.device_type && a.device_type.toLowerCase().includes(q)) ||
      (a.assigned_to && a.assigned_to.toLowerCase().includes(q)) ||
      String(a.id).includes(q)
    ));
  })();

  const handleInputChange = (e) => {
    const { name, value, type, files } = e.target;
    if (type === 'file') {
      setFormData({ ...formData, [name]: files[0] });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const createCSV = (dataToExport, filename) => {
    if (!dataToExport || dataToExport.length === 0) {
      alert('No data to export');
      return;
    }

    const headers = [
      'Oracle Number', 'Asset Tag', 'Item Type', 'Asset Model', 'Serial Number', 'Employee Name',
      'Employee Department', 'Employee Designation', 'Allocation Date', 'Expected Return Date',
      'Return Date', 'Condition', 'Voucher', 'Notes', 'Time of Addition'
    ];

    const csvContent = [
      headers.join(','),
      ...dataToExport.map(asset => [
        asset.oracle_number || '-', asset.asset_tag || '-', asset.asset_type || '', asset.asset_model || '',
        asset.serial_number || '', asset.employee_name || '', asset.employee_department || '',
        asset.employee_designation || '', asset.allocation_date || '', asset.expected_return_date || '',
        asset.return_date || '', asset.condition || '', asset.voucher ? 'Yes' : 'No',
        asset.notes || '', asset.timestamp || ''
      ].map(field => `"${field}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExport = (exportFilteredOnly) => {
    const dataToExport = exportFilteredOnly ? filteredAssets : returnedAssets;
    createCSV(dataToExport, `returned_assets_${exportFilteredOnly ? 'filtered' : 'all'}.csv`);
  };

  const handleBuybackExport = (exportFilteredOnly) => {
    const dataToExport = exportFilteredOnly ? filteredBuybackAssets : buybackAssets;
    createCSV(dataToExport, `buyback_assets_${exportFilteredOnly ? 'filtered' : 'all'}.csv`);
  };

  const handleDamagedExport = (exportFilteredOnly) => {
    const dataToExport = exportFilteredOnly ? filteredDamagedAssets : damagedAssets;
    createCSV(dataToExport, `need_to_be_auctioned_assets_${exportFilteredOnly ? 'filtered' : 'all'}.csv`);
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.oracle_number || !formData.oracle_number.trim()) {
      newErrors.oracle_number = "Asset Identifier (Oracle #, Serial #, Asset Tag, or ID) is required";
    } else if (!formData.asset_type && !formData.asset_model) {
      newErrors.oracle_number = "Please enter or select a valid matched asset";
    }

    if (!formData.return_option) {
      newErrors.return_option = "Return Option is required";
    }
    
    if (!formData.return_date) {
      newErrors.return_date = "Return Date is required";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    
    try {
      const formDataToSend = new FormData();
      Object.keys(formData).forEach(key => {
        if (key === 'voucher' && formData[key]) {
          formDataToSend.append(key, formData[key]);
        } else if (formData[key]) {
          formDataToSend.append(key, formData[key]);
        }
      });

      await axiosClient.post(`${API_URL}/api/returns`, formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setSuccessMessage("Asset returned successfully!");
      setFormData({
        oracle_number: "", asset_type: "", asset_model: "", employee_name: "",
        employee_department: "", employee_designation: "", allocation_date: "",
        expected_return_date: "", return_date: "", condition: "", return_option: "",
        voucher: null, comments: ""
      });
      
      fetchAssignedOracleNumbers();
      fetchReturns();
      if (window.fetchAssignments) window.fetchAssignments();
      if (window.fetchAssets) window.fetchAssets();
      if (window.fetchReports) window.fetchReports();
    } catch (error) {
      console.error("Failed to submit return", error);
      setErrors({ submit: "Failed to submit return. Please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  const PaginationControls = ({ currentPage, totalPages, onPageChange }) => {
    if (totalPages <= 1) return null;
    
    return (
      <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-300">
        <div className="text-sm">
          Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, totalPages * itemsPerPage)} entries
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="p-2 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-gray-700 dark:text-slate-300"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          
          {[...Array(Math.min(5, totalPages))].map((_, index) => {
            const page = index + 1;
            return (
              <button
                key={page}
                onClick={() => onPageChange(page)}
                className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                  currentPage === page
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 border border-gray-300 dark:border-slate-700'
                }`}
              >
                {page}
              </button>
            );
          })}
          
          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="p-2 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-gray-700 dark:text-slate-300"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-transparent p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Return Asset Summary Card */}
          <div 
            className="bg-white dark:bg-slate-900/90 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 cursor-pointer p-6 border border-slate-100 dark:border-slate-800 relative overflow-hidden group"
            onClick={() => setShowModal(true)}
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 to-indigo-600 absolute top-0 left-0"></div>
            <div className="flex items-center space-x-4">
              <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-500/30 group-hover:scale-110 transition-transform">
                <ArrowLeft className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Returned Assets</h3>
                <p className="text-3xl font-black text-blue-700 dark:text-blue-400">{returnedAssets.length}</p>
              </div>
            </div>
          </div>

          {/* Buyback Asset Summary Card */}
          <div 
            className="bg-white dark:bg-slate-900/90 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 cursor-pointer p-6 border border-slate-100 dark:border-slate-800 relative overflow-hidden group"
            onClick={() => setShowBuybackModal(true)}
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-teal-500 to-emerald-600 absolute top-0 left-0"></div>
            <div className="flex items-center space-x-4">
              <div className="w-14 h-14 bg-gradient-to-br from-teal-500 to-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-teal-500/30 group-hover:scale-110 transition-transform">
                <ShoppingCart className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Buyback Assets</h3>
                <p className="text-3xl font-black text-teal-700 dark:text-teal-400">{buybackAssets.length}</p>
              </div>
            </div>
          </div>

          {/* Need to be Auctioned Summary Card */}
          <div 
            className="bg-white dark:bg-slate-900/90 rounded-2xl shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 cursor-pointer p-6 border border-slate-100 dark:border-slate-800 relative overflow-hidden group"
            onClick={() => setShowDamagedModal(true)}
          >
            <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 to-orange-600 absolute top-0 left-0"></div>
            <div className="flex items-center space-x-4">
              <div className="w-14 h-14 bg-gradient-to-br from-amber-500 to-orange-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-amber-500/30 group-hover:scale-110 transition-transform">
                <AlertTriangle className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Need to be Auctioned</h3>
                <p className="text-3xl font-black text-amber-700 dark:text-amber-400">{damagedAssets.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Return Form */}
        <div className="bg-white dark:bg-slate-900/90 rounded-2xl shadow-xl p-6 md:p-8 border border-slate-100 dark:border-slate-800 relative overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 absolute top-0 left-0"></div>
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-emerald-500/30">
              <ArrowLeft className="w-5 h-5" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Return Asset Form</h2>
          </div>
          
          {successMessage && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-800 font-medium">{successMessage}</p>
            </div>
          )}
          
          {errors.submit && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-800 font-medium">{errors.submit}</p>
            </div>
          )}

          <div className="space-y-6">
            {/* Asset Identifier with Autocomplete */}
            <div className="relative">
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                Asset Identifier (Oracle #, Serial #, Asset Tag, or ID) *
              </label>
              <input
                type="text"
                name="oracle_number"
                value={formData.oracle_number}
                onChange={handleOracleNumberChange}
                onFocus={() => {
                  if ((formData.oracle_number || '').trim().length >= 2) {
                    setShowAssetSuggestions(true);
                  }
                }}
                onBlur={() => setTimeout(() => setShowAssetSuggestions(false), 200)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setShowAssetSuggestions(false);
                }}
                autoComplete="off"
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 ${
                  errors.oracle_number ? 'border-red-500' : 'border-gray-300'
                }`}
                placeholder="Type to search (min 2 chars): Oracle number, Asset Tag, serial number, or ID:123"
              />
              {showAssetSuggestions && filteredAssetSuggestions.length > 0 && (
                <div className="absolute z-50 w-full top-full mt-1.5 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg shadow-xl max-h-64 overflow-auto text-slate-900 dark:text-slate-100">
                  {filteredAssetSuggestions.map(a => (
                    <div
                      key={a.id}
                      className="px-4 py-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/80 border-b border-gray-100 dark:border-slate-700 last:border-b-0 transition-colors"
                      onMouseDown={() => selectAssetIdentifier(a)}
                    >
                      <div className="font-semibold text-gray-900 dark:text-slate-100 flex items-center justify-between">
                        <span>{a.model_name || a.device_type || 'Asset'}</span>
                        <span className="text-xs bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-300 px-2 py-0.5 rounded font-normal">ID: {a.id}</span>
                      </div>
                      <div className="text-xs text-gray-600 dark:text-slate-400 mt-1 flex flex-wrap gap-2">
                        {a.serial_number && (
                          <span className="bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-mono px-2 py-0.5 rounded border border-blue-100 dark:border-blue-800">
                            SN: {a.serial_number}
                          </span>
                        )}
                        {a.oracle_number && !a.oracle_number.startsWith('WB-') && !/^AUTO[a-f0-9]{32}$/i.test(a.oracle_number) && (
                          <span className="bg-purple-50 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded border border-purple-100 dark:border-purple-800">
                            Oracle: {a.oracle_number}
                          </span>
                        )}
                        {a.asset_tag && (
                          <span className="bg-amber-50 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded border border-amber-100 dark:border-amber-800">
                            Tag: {a.asset_tag}
                          </span>
                        )}
                        {a.assigned_to && (
                          <span className="text-gray-500 dark:text-slate-400 py-0.5">
                            Holder: {a.assigned_to}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {errors.oracle_number && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.oracle_number}</p>
              )}
            </div>

            {/* Autofill Fields (Read-only) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Item Type</label>
                <input
                  type="text"
                  value={formData.asset_type}
                  readOnly
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800/70 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-600 dark:text-slate-300"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Asset Model</label>
                <input
                  type="text"
                  value={formData.asset_model}
                  readOnly
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800/70 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-600 dark:text-slate-300"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Employee Name</label>
                <input
                  type="text"
                  value={formData.employee_name}
                  readOnly
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800/70 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-600 dark:text-slate-300"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Employee Department</label>
                <input
                  type="text"
                  value={formData.employee_department}
                  readOnly
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800/70 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-600 dark:text-slate-300"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Employee Designation</label>
                <input
                  type="text"
                  value={formData.employee_designation}
                  readOnly
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800/70 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-600 dark:text-slate-300"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Allocation Date</label>
                <input
                  type="text"
                  value={formData.allocation_date}
                  readOnly
                  className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800/70 border border-gray-300 dark:border-slate-700 rounded-lg text-gray-600 dark:text-slate-300"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Return Date *</label>
                <input
                  type="date"
                  name="return_date"
                  value={formData.return_date}
                  onChange={handleInputChange}
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 ${
                    errors.return_date ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.return_date && (
                  <p className="mt-1 text-sm text-red-600 dark:text-red-400">{errors.return_date}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Condition on Return</label>
                <select
                  name="condition"
                  value={formData.condition}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">Select Condition</option>
                  <option value="Good" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">Good</option>
                  <option value="Minor Damaged" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">Minor Damaged</option>
                  <option value="Major Damaged" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">Major Damaged</option>
                </select>
              </div>
            </div>

            {/* Return Option */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-3">Return Option *</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="flex items-center p-4 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800 cursor-pointer transition-colors bg-white dark:bg-slate-900">
                  <input
                    type="radio"
                    name="return_option"
                    value="returned_to_inventory"
                    checked={formData.return_option === "returned_to_inventory"}
                    onChange={handleInputChange}
                    className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                  />
                  <span className="ml-3 text-sm font-medium text-gray-700 dark:text-slate-200">Return to Stock</span>
                </label>
                <label className="flex items-center p-4 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800 cursor-pointer transition-colors bg-white dark:bg-slate-900">
                  <input
                    type="radio"
                    name="return_option"
                    value="employee_buyback"
                    checked={formData.return_option === "employee_buyback"}
                    onChange={handleInputChange}
                    className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                  />
                  <span className="ml-3 text-sm font-medium text-gray-700 dark:text-slate-200">Employee Buyback</span>
                </label>
                <label className="flex items-center p-4 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800 cursor-pointer transition-colors bg-white dark:bg-slate-900">
                  <input
                    type="radio"
                    name="return_option"
                    value="need_to_be_auctioned"
                    checked={formData.return_option === "need_to_be_auctioned" || formData.return_option === "marked_as_damaged"}
                    onChange={handleInputChange}
                    className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                  />
                  <span className="ml-3 text-sm font-medium text-gray-700 dark:text-slate-200">Need to be Auctioned</span>
                </label>
              </div>
              {errors.return_option && (
                <p className="mt-2 text-sm text-red-600 dark:text-red-400">{errors.return_option}</p>
              )}
            </div>

            {/* Attach Voucher */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Attach Voucher (Optional)</label>
              <input
                type="file"
                name="voucher"
                onChange={handleInputChange}
                accept=".pdf,.jpg,.jpeg,.png"
                className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 transition-colors file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-emerald-50 dark:file:bg-emerald-950/60 file:text-emerald-700 dark:file:text-emerald-300 hover:file:bg-emerald-100 dark:hover:file:bg-emerald-900/60"
              />
            </div>

            {/* Comments */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">Comments (Optional)</label>
              <textarea
                name="comments"
                value={formData.comments}
                onChange={handleInputChange}
                placeholder="e.g., Screen cracked, Expired warranty"
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 transition-colors resize-none"
              />
            </div>

            <button 
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full md:w-auto px-8 py-3.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 hover:brightness-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {submitting ? "Submitting..." : "Submit Return"}
            </button>
          </div>
        </div>

        {/* Returned Assets Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-7xl w-full max-h-[90vh] overflow-hidden border border-gray-200 dark:border-slate-800 flex flex-col">
              <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Returned Assets</h2>
                <button 
                  onClick={() => setShowModal(false)}
                  className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 space-y-4 overflow-y-auto max-h-[calc(90vh-200px)] bg-white dark:bg-slate-900">
                {/* Search and Filters */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[240px]">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search Oracle #, type, model, serial..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 text-sm"
                    />
                  </div>

                  <select
                    value={conditionFilter}
                    onChange={(e) => setConditionFilter(e.target.value)}
                    className="px-3 py-2 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 text-sm"
                  >
                    <option value="All" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">All Conditions</option>
                    <option value="Good" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">Good</option>
                    <option value="Minor Damaged" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">Minor Damaged</option>
                    <option value="Major Damaged" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">Major Damaged</option>
                  </select>

                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-36 px-2.5 py-2 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100"
                    />
                    <span className="text-gray-500 dark:text-slate-400 text-sm">to</span>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-36 px-2.5 py-2 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100"
                    />
                  </div>

                  <button 
                    onClick={() => handleExport(false)}
                    className="inline-flex items-center justify-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors shadow-sm whitespace-nowrap"
                  >
                    <Download className="w-4 h-4 mr-1.5" />
                    Download
                  </button>
                </div>

                {/* Table */}
                <div className="overflow-x-auto border border-gray-200 dark:border-slate-700 rounded-lg shadow-sm">
                  {filteredAssets.length === 0 ? (
                    <div className="text-center py-12 bg-white dark:bg-slate-900">
                      <p className="text-gray-500 dark:text-slate-400 text-sm">No assets to display</p>
                    </div>
                  ) : (
                    <table className="w-full border-collapse bg-white dark:bg-slate-900 text-left">
                      <thead>
                        <tr className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Oracle Number</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Asset Tag</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Item Type</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Asset Model</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Serial Number</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Employee Name</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Department</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Designation</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Allocation Date</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Expected Return Date</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Return Date</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Condition</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Voucher</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Notes</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Time of Addition</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                        {getPaginatedData(filteredAssets, currentPage).map(asset => (
                          <tr key={asset.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/60 transition-colors">
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.oracle_number || '-'}</td>
                            <td className="px-3 py-2.5 text-xs font-mono text-gray-700 dark:text-slate-300 whitespace-nowrap">{asset.asset_tag || '-'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.asset_type || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.asset_model || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 font-mono whitespace-nowrap">{asset.serial_number || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.employee_name || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.employee_department || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.employee_designation || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{formatDate(asset.allocation_date)}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{formatDate(asset.expected_return_date)}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{formatDate(asset.return_date)}</td>
                            <td className="px-3 py-2.5 text-xs whitespace-nowrap">
                              <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                                asset.condition === 'Good' ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300' :
                                asset.condition === 'Minor Damaged' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300' :
                                asset.condition === 'Major Damaged' ? 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300' :
                                'bg-gray-100 text-gray-800 dark:bg-slate-700 dark:text-slate-300'
                              }`}>
                                {asset.condition || 'N/A'}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.voucher ? 'Yes' : 'No'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 max-w-xs truncate" title={asset.notes || ''}>{asset.notes || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{formatDateTime(asset.timestamp)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <PaginationControls 
                  currentPage={currentPage} 
                  totalPages={getTotalPages(filteredAssets.length)} 
                  onPageChange={setCurrentPage} 
                />
              </div>
            </div>
          </div>
        )}

        {/* Buyback Modal */}
        {showBuybackModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-7xl w-full max-h-[90vh] overflow-hidden border border-gray-200 dark:border-slate-800 flex flex-col">
              <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Buyback Assets</h2>
                <button 
                  onClick={() => setShowBuybackModal(false)}
                  className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 space-y-4 overflow-y-auto max-h-[calc(90vh-200px)] bg-white dark:bg-slate-900">
                {/* Search and Filters */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[240px]">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search Oracle #, type, model, serial..."
                      value={buybackSearchTerm}
                      onChange={(e) => setBuybackSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={buybackStartDate}
                      onChange={(e) => setBuybackStartDate(e.target.value)}
                      className="w-36 px-2.5 py-2 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100"
                    />
                    <span className="text-gray-500 dark:text-slate-400 text-sm">to</span>
                    <input
                      type="date"
                      value={buybackEndDate}
                      onChange={(e) => setBuybackEndDate(e.target.value)}
                      className="w-36 px-2.5 py-2 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100"
                    />
                  </div>

                  <button 
                    onClick={() => handleBuybackExport(false)}
                    className="inline-flex items-center justify-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors shadow-sm whitespace-nowrap"
                  >
                    <Download className="w-4 h-4 mr-1.5" />
                    Download
                  </button>
                </div>

                {/* Table */}
                <div className="overflow-x-auto border border-gray-200 dark:border-slate-700 rounded-lg shadow-sm">
                  {filteredBuybackAssets.length === 0 ? (
                    <div className="text-center py-12 bg-white dark:bg-slate-900">
                      <p className="text-gray-500 dark:text-slate-400 text-sm">No assets to display</p>
                    </div>
                  ) : (
                    <table className="w-full border-collapse bg-white dark:bg-slate-900 text-left">
                      <thead>
                        <tr className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Oracle Number</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Asset Tag</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Item Type</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Asset Model</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Serial Number</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Employee Name</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Department</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Designation</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Allocation Date</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Expected Return Date</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Return Date</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Condition</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Voucher</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Notes</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Time of Addition</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                        {getPaginatedData(filteredBuybackAssets, buybackCurrentPage).map(asset => (
                          <tr key={asset.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/60 transition-colors">
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.oracle_number || '-'}</td>
                            <td className="px-3 py-2.5 text-xs font-mono text-gray-700 dark:text-slate-300 whitespace-nowrap">{asset.asset_tag || '-'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.asset_type || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.asset_model || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 font-mono whitespace-nowrap">{asset.serial_number || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.employee_name || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.employee_department || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.employee_designation || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{formatDate(asset.allocation_date)}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{formatDate(asset.expected_return_date)}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{formatDate(asset.return_date)}</td>
                            <td className="px-3 py-2.5 text-xs whitespace-nowrap">
                              <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                                asset.condition === 'Good' ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300' :
                                asset.condition === 'Minor Damaged' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300' :
                                asset.condition === 'Major Damaged' ? 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300' :
                                'bg-gray-100 text-gray-800 dark:bg-slate-700 dark:text-slate-300'
                              }`}>
                                {asset.condition || 'N/A'}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.voucher ? 'Yes' : 'No'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 max-w-xs truncate" title={asset.notes || ''}>{asset.notes || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{formatDateTime(asset.timestamp)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <PaginationControls 
                  currentPage={buybackCurrentPage} 
                  totalPages={getTotalPages(filteredBuybackAssets.length)} 
                  onPageChange={setBuybackCurrentPage} 
                />
              </div>
            </div>
          </div>
        )}

        {/* Damaged Modal */}
        {showDamagedModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-7xl w-full max-h-[90vh] overflow-hidden border border-gray-200 dark:border-slate-800 flex flex-col">
              <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Need to be Auctioned Assets</h2>
                <button 
                  onClick={() => setShowDamagedModal(false)}
                  className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 space-y-4 overflow-y-auto max-h-[calc(90vh-200px)] bg-white dark:bg-slate-900">
                {/* Search and Filters */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[240px]">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search Oracle #, type, model, serial..."
                      value={damagedSearchTerm}
                      onChange={(e) => setDamagedSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="date"
                      value={damagedStartDate}
                      onChange={(e) => setDamagedStartDate(e.target.value)}
                      className="w-36 px-2.5 py-2 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100"
                    />
                    <span className="text-gray-500 dark:text-slate-400 text-sm">to</span>
                    <input
                      type="date"
                      value={damagedEndDate}
                      onChange={(e) => setDamagedEndDate(e.target.value)}
                      className="w-36 px-2.5 py-2 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100"
                    />
                  </div>

                  <button 
                    onClick={() => handleDamagedExport(false)}
                    className="inline-flex items-center justify-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-medium rounded-lg transition-colors shadow-sm whitespace-nowrap"
                  >
                    <Download className="w-4 h-4 mr-1.5" />
                    Download
                  </button>
                </div>

                {/* Table */}
                <div className="overflow-x-auto border border-gray-200 dark:border-slate-700 rounded-lg shadow-sm">
                  {filteredDamagedAssets.length === 0 ? (
                    <div className="text-center py-12 bg-white dark:bg-slate-900">
                      <p className="text-gray-500 dark:text-slate-400 text-sm">No assets to display</p>
                    </div>
                  ) : (
                    <table className="w-full border-collapse bg-white dark:bg-slate-900 text-left">
                      <thead>
                        <tr className="bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Oracle Number</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Asset Tag</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Item Type</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Asset Model</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Serial Number</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Employee Name</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Department</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Designation</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Allocation Date</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Expected Return Date</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Return Date</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Condition</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Voucher</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Notes</th>
                          <th className="px-3 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-slate-300 uppercase tracking-wider whitespace-nowrap">Time of Addition</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                        {getPaginatedData(filteredDamagedAssets, damagedCurrentPage).map(asset => (
                          <tr key={asset.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/60 transition-colors">
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.oracle_number || '-'}</td>
                            <td className="px-3 py-2.5 text-xs font-mono text-gray-700 dark:text-slate-300 whitespace-nowrap">{asset.asset_tag || '-'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.asset_type || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.asset_model || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 font-mono whitespace-nowrap">{asset.serial_number || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.employee_name || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.employee_department || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.employee_designation || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{formatDate(asset.allocation_date)}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{formatDate(asset.expected_return_date)}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{formatDate(asset.return_date)}</td>
                            <td className="px-3 py-2.5 text-xs whitespace-nowrap">
                              <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                                asset.condition === 'Good' ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300' :
                                asset.condition === 'Minor Damaged' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300' :
                                asset.condition === 'Major Damaged' ? 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300' :
                                'bg-gray-100 text-gray-800 dark:bg-slate-700 dark:text-slate-300'
                              }`}>
                                {asset.condition || 'N/A'}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{asset.voucher ? 'Yes' : 'No'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 max-w-xs truncate" title={asset.notes || ''}>{asset.notes || 'N/A'}</td>
                            <td className="px-3 py-2.5 text-xs text-gray-900 dark:text-slate-200 whitespace-nowrap">{formatDateTime(asset.timestamp)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>

                <PaginationControls 
                  currentPage={damagedCurrentPage} 
                  totalPages={getTotalPages(filteredDamagedAssets.length)} 
                  onPageChange={setDamagedCurrentPage} 
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ReturnPage;
