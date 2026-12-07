import React, { useEffect, useState } from "react";
import axiosClient from "../api/axiosClient";
import { API_URL } from "../config";
import { FaWrench, FaCheckCircle, FaDownload, FaTimes, FaSearch } from "react-icons/fa";

function Repair() {
  const [repairStats, setRepairStats] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [repairs, setRepairs] = useState([]);
  const [loadingRepairs, setLoadingRepairs] = useState(false);
  
  // Repair request form state
  const [repairForm, setRepairForm] = useState({
    oracle_number: "",
    asset_type: "",
    asset_model: "",
    employee_name: "",
    department: "",
    designation: "",
    problem_description: ""
  });
  const [loadingAsset, setLoadingAsset] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [submitStatus, setSubmitStatus] = useState(null);

  // Completion form state
  const [completionForm, setCompletionForm] = useState({
    oracle_number: "",
    asset_type: "",
    asset_model: "",
    employee_name: "",
    department: "",
    designation: "",
    repair_description: "",
    repair_cost: "",
    return_date: "",
    voucher_file: null,
    vendor_name: "",
    is_fixed: ""
  });
  const [completionFormErrors, setCompletionFormErrors] = useState({});
  const [completionSubmitStatus, setCompletionSubmitStatus] = useState(null);
  const [completionSubmitError, setCompletionSubmitError] = useState(null);
  const [underRepairOracleNumbers, setUnderRepairOracleNumbers] = useState([]);
  const [loadingOracleNumbers, setLoadingOracleNumbers] = useState(false);
  const [activeForm, setActiveForm] = useState("request");
  const [requestUnderRepairOracleNumbers, setRequestUnderRepairOracleNumbers] = useState([]);
  const [auctionedOracleNumbers, setAuctionedOracleNumbers] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [allAssets, setAllAssets] = useState([]);
  const [showRequestSuggestions, setShowRequestSuggestions] = useState(false);

  // New state for search filters
  const [searchFilters, setSearchFilters] = useState({
    oracle_number: "",
    asset_type: "",
    asset_model: "",
    employee_name: "",
    designation: "",
    department: ""
  });
  const [globalSearch, setGlobalSearch] = useState("");

  const fetchRepairStats = () => {
    axiosClient.get(`${API_URL}/api/repairs/stats`)
      .then(res => {
        setRepairStats(res.data);
      })
      .catch(err => {
        console.error("Failed to fetch repair statistics", err);
      });
  };

  useEffect(() => {
    fetchRepairStats();
    axiosClient.get(`${API_URL}/api/assets`)
      .then(res => setAllAssets(res.data || []))
      .catch(err => console.error("Failed to fetch assets for repair suggestions", err));
    
    // Check for URL parameters to automatically open modal
    const urlParams = new URLSearchParams(window.location.search);
    const statusParam = urlParams.get('status');
    if (statusParam && (statusParam === 'in-progress' || statusParam === 'completed')) {
      openModal(statusParam);
    }
  }, []);

  useEffect(() => {
    if (modalOpen && selectedStatus !== null) {
      setLoadingRepairs(true);
      // Fetch repairs with filters
      const query = {
        status: selectedStatus,
        ...searchFilters
      };
  axiosClient.get(`${API_URL}/api/repairs`, { params: query })
        .then(res => {
          setRepairs(res.data);
          setLoadingRepairs(false);
        })
        .catch(err => {
          console.error("Failed to fetch repairs", err);
          setLoadingRepairs(false);
        });
    }
  }, [modalOpen, selectedStatus, searchFilters]);

  // Fetch under repair oracle numbers when completion form becomes active
  useEffect(() => {
    if (activeForm === "completion") {
      fetchUnderRepairOracleNumbers();
    }
  }, [activeForm]);

  // Fetch under repair oracle numbers when request form becomes active
  useEffect(() => {
    if (activeForm === "request") {
      fetchRequestUnderRepairOracleNumbers();
      fetchAuctionedOracleNumbers();
    }
  }, [activeForm]);

  const openModal = (status) => {
    setSelectedStatus(status);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelectedStatus(null);
    setRepairs([]);
  };

  const getStatusDisplayName = (status) => {
    const statusMap = {
      "in-progress": "Under Repair",
      "completed": "Completed"
    };
    return statusMap[status] || status;
  };

  // Handle Oracle Number input change and fetch asset details
  const handleOracleNumberChange = async (e) => {
    const oracleNumber = e.target.value;
    setRepairForm(prev => ({ ...prev, oracle_number: oracleNumber }));

    if (oracleNumber.trim().length > 0) {
      setLoadingAsset(true);
      try {
        console.log(`Fetching asset details for Oracle number: ${oracleNumber}`);
  const response = await axiosClient.get(`${API_URL}/api/assets/oracle/${encodeURIComponent(oracleNumber)}`);
        const assetData = response.data;

        console.log('Asset data received:', assetData);

        setRepairForm(prev => ({
          ...prev,
          asset_type: assetData.asset_type || "",
          asset_model: assetData.model || "",
          employee_name: assetData.employee_name || "",
          department: assetData.department || "",
          designation: assetData.designation || ""
        }));

        // Check if oracle number is already under repair request or auctioned
        if (requestUnderRepairOracleNumbers.includes(assetData.oracle_number)) {
          setFormErrors(prev => ({ ...prev, oracle_number: "This asset is already under repair request" }));
        } else if (auctionedOracleNumbers.includes(assetData.oracle_number)) {
          setFormErrors(prev => ({ ...prev, oracle_number: "This asset is currently auctioned and cannot be repaired" }));
        } else {
          setFormErrors(prev => ({ ...prev, oracle_number: "" }));
        }
      } catch (error) {
        console.error('Error fetching asset details:', error);
        if (error.response?.status === 404) {
          setFormErrors(prev => ({ ...prev, oracle_number: error.response?.data?.error || "Asset not found with this identifier" }));
        } else {
          setFormErrors(prev => ({ ...prev, oracle_number: "Error fetching asset details" }));
        }
        // Clear autofilled fields if asset not found
        setRepairForm(prev => ({
          ...prev,
          asset_type: "",
          asset_model: "",
          employee_name: "",
          department: "",
          designation: ""
        }));
      } finally {
        setLoadingAsset(false);
      }
    } else {
      // Clear fields when Oracle number is empty
      setRepairForm(prev => ({
        ...prev,
        asset_type: "",
        asset_model: "",
        employee_name: "",
        department: "",
        designation: ""
      }));
      setFormErrors(prev => ({ ...prev, oracle_number: "" }));
    }
  };

  // Handle form input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setRepairForm(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => ({ ...prev, [name]: "" }));
    }
  };

  // Handle global search input change
  const handleGlobalSearchChange = (e) => {
    const value = e.target.value;
    setGlobalSearch(value);
    
    // Apply global search to all filter fields
    if (value.trim()) {
      setSearchFilters({
        oracle_number: value,
        asset_type: value,
        asset_model: value,
        employee_name: value,
        designation: value,
        department: value
      });
    } else {
      // Clear all filters if search is empty
      setSearchFilters({
        oracle_number: "",
        asset_type: "",
        asset_model: "",
        employee_name: "",
        designation: "",
        department: ""
      });
    }
  };

  // Validate form
  const validateForm = () => {
    const errors = {};

    if (!repairForm.oracle_number || !repairForm.oracle_number.trim()) {
      errors.oracle_number = "Asset Identifier (Oracle #, Serial #, or Asset Tag) is required";
    } else if (formErrors.oracle_number) {
      errors.oracle_number = formErrors.oracle_number;
    } else if (requestUnderRepairOracleNumbers.includes(repairForm.oracle_number)) {
      errors.oracle_number = "This asset is already under repair request";
    } else if (auctionedOracleNumbers.includes(repairForm.oracle_number)) {
      errors.oracle_number = "This asset is currently auctioned and cannot be repaired";
    } else if (!repairForm.asset_type && !repairForm.asset_model) {
      errors.oracle_number = "Please provide a valid matched asset identifier";
    }

    if (!repairForm.problem_description.trim()) {
      errors.problem_description = "Problem Description is required";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setSubmitStatus("submitting");
    
    try {
      await axiosClient.post(`${API_URL}/api/repairs/request`, {
        oracle_number: repairForm.oracle_number,
        repair_description: repairForm.problem_description,
        employee_name: repairForm.employee_name,
        department: repairForm.department,
        designation: repairForm.designation
      });
      
      setSubmitStatus("success");
      setRepairForm({
        oracle_number: "",
        asset_type: "",
        asset_model: "",
        employee_name: "",
        department: "",
        designation: "",
        problem_description: ""
      });
      
      // Refresh repair stats after successful submission
      fetchRepairStats();
      
      setTimeout(() => setSubmitStatus(null), 3000);
    } catch (error) {
      setSubmitStatus("error");
      setFormErrors(prev => ({ ...prev, oracle_number: error.response?.data?.error || 'Could not identify this asset.' }));
      console.error("Failed to submit repair request:", error);
      setTimeout(() => setSubmitStatus(null), 3000);
    }
  };

  // Reset form
  const handleReset = () => {
    setRepairForm({
      oracle_number: "",
      asset_type: "",
      asset_model: "",
      employee_name: "",
      department: "",
      designation: "",
      problem_description: ""
    });
    setFormErrors({});
    setSubmitStatus(null);
  };

  // Fetch under repair oracle numbers
  const fetchUnderRepairOracleNumbers = async () => {
    setLoadingOracleNumbers(true);
    try {
    const response = await axiosClient.get(`${API_URL}/api/repairs/under-repair/oracle-numbers`);
      setUnderRepairOracleNumbers(response.data.oracle_numbers || []);
    } catch (error) {
      console.error("Failed to fetch under repair oracle numbers:", error);
      setUnderRepairOracleNumbers([]);
    } finally {
      setLoadingOracleNumbers(false);
    }
  };

  // Fetch under repair oracle numbers for request form validation
  const fetchRequestUnderRepairOracleNumbers = async () => {
    try {
    const response = await axiosClient.get(`${API_URL}/api/repairs/under-repair/oracle-numbers`);
      setRequestUnderRepairOracleNumbers(response.data.oracle_numbers || []);
    } catch (error) {
      console.error("Failed to fetch under repair oracle numbers for request:", error);
      setRequestUnderRepairOracleNumbers([]);
    }
  };

  // Fetch auctioned oracle numbers for request form validation
  const fetchAuctionedOracleNumbers = async () => {
    try {
    const response = await axiosClient.get(`${API_URL}/api/auctions/auctioned/oracle-numbers`);
      setAuctionedOracleNumbers(response.data.oracle_numbers || []);
    } catch (error) {
      console.error("Failed to fetch auctioned oracle numbers for request:", error);
      setAuctionedOracleNumbers([]);
    }
  };

  const handleOracleNumberSelect = (number) => {
    setCompletionForm(prev => ({ ...prev, oracle_number: number }));
    setShowSuggestions(false);
    setCompletionFormErrors(prev => ({ ...prev, oracle_number: "" }));
    
    // Fetch asset details when a suggestion is selected
    fetchAssetDetails(number);
    setCompletionFormErrors({});
  };

  const handleCompletionInputChange = (e) => {
    const { name, value } = e.target;
    
    setCompletionForm(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (completionFormErrors[name]) {
      setCompletionFormErrors(prev => ({ ...prev, [name]: "" }));
    }
    
    // Handle oracle number field specifically
    if (name === "oracle_number") {
      if (value.trim().length >= 2) {
        setShowSuggestions(true);
        fetchAssetDetails(value);
      } else {
        setShowSuggestions(false);
        setCompletionFormErrors(prev => ({ ...prev, oracle_number: "" }));
      }
    }
  };

  // Handle focus on oracle number field
  const handleOracleNumberFocus = () => {
    if ((completionForm.oracle_number || '').trim().length >= 2 && underRepairOracleNumbers.length > 0) {
      setShowSuggestions(true);
    }
  };

  // Handle blur on oracle number field
  const handleOracleNumberBlur = () => {
    // Use setTimeout to allow click on suggestions before hiding
    setTimeout(() => {
      setShowSuggestions(false);
      
      // Validate the oracle number on blur
      const oracleNumber = completionForm.oracle_number;
      if (oracleNumber) fetchAssetDetails(oracleNumber);
    }, 200);
  };

  // Filter suggestions based on input
  const getFilteredSuggestions = () => {
    const inputValue = (completionForm.oracle_number || '').trim().toLowerCase();
    if (inputValue.length < 2) {
      return [];
    }
    
    return underRepairOracleNumbers.filter(number => 
      number.toLowerCase().includes(inputValue)
    );
  };

  const filteredRequestSuggestions = (() => {
    const q = (repairForm.oracle_number || '').trim().toLowerCase();
    if (q.length < 2) return [];
    return (allAssets || [])
      .filter(a => a.status !== 'auctioned')
      .filter(a => (
        (a.oracle_number && a.oracle_number.toLowerCase().includes(q)) ||
        (a.asset_tag && a.asset_tag.toLowerCase().includes(q)) ||
        (a.serial_number && a.serial_number.toLowerCase().includes(q)) ||
        (a.model_name && a.model_name.toLowerCase().includes(q)) ||
        (a.device_type && a.device_type.toLowerCase().includes(q)) ||
        (a.assigned_to && a.assigned_to.toLowerCase().includes(q)) ||
        String(a.id).includes(q)
      ));
  })();

  const selectRequestAssetIdentifier = (asset) => {
    const ident = asset.oracle_number && !asset.oracle_number.startsWith('WB-') && !/^AUTO[a-f0-9]{32}$/i.test(asset.oracle_number)
      ? asset.oracle_number
      : (asset.asset_tag || asset.serial_number || `ID:${asset.id}`);
    setShowRequestSuggestions(false);
    handleOracleNumberChange({ target: { value: ident } });
  };

  // Fetch asset details based on oracle number
  const fetchAssetDetails = async (oracleNumber) => {
    try {
    const response = await axiosClient.get(`${API_URL}/api/assets/oracle/${encodeURIComponent(oracleNumber)}`);
      const assetData = response.data;
      setCompletionFormErrors(prev => ({
        ...prev,
        oracle_number: underRepairOracleNumbers.includes(assetData.oracle_number)
          ? '' : 'Select an asset with an active repair request.'
      }));
      
      setCompletionForm(prev => ({
        ...prev,
        asset_type: assetData.asset_type || "",
        asset_model: assetData.model || "",
        employee_name: assetData.employee_name || "",
        department: assetData.department || "",
        designation: assetData.designation || ""
      }));
    } catch (error) {
      setCompletionFormErrors(prev => ({ ...prev, oracle_number: error.response?.data?.error || 'Asset not found with this identifier.' }));
      console.error("Failed to fetch asset details:", error);
    }
  };

  // Handle voucher file upload
  const handleVoucherUpload = (e) => {
    const file = e.target.files[0];
    setCompletionForm(prev => ({ ...prev, voucher_file: file }));
  };

  // Validate completion form
  const validateCompletionForm = () => {
    const errors = {};

    if (!completionForm.oracle_number || !completionForm.oracle_number.trim()) {
      errors.oracle_number = "Asset Identifier (Oracle #, Serial #, or Asset Tag) is required";
    } else if (completionFormErrors.oracle_number) {
      errors.oracle_number = completionFormErrors.oracle_number;
    } else if (!completionForm.asset_type && !completionForm.asset_model) {
      errors.oracle_number = "Please select an asset with an active repair request";
    }

    if (!completionForm.repair_description.trim()) {
      errors.repair_description = "Repair Description is required";
    }

    if (!completionForm.is_fixed) {
      errors.is_fixed = "Please select if the asset is fixed or not";
    }

    setCompletionFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle completion form submission
  const handleCompletionSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateCompletionForm()) {
      return;
    }
    
    setCompletionSubmitStatus("submitting");
    
    try {
      const formData = new FormData();
      formData.append("oracle_number", completionForm.oracle_number);
      formData.append("repair_description", completionForm.repair_description);
      formData.append("repair_cost", completionForm.repair_cost || "");
      formData.append("return_date", completionForm.return_date || "");
      formData.append("vendor_name", completionForm.vendor_name || "");
      formData.append("is_fixed", completionForm.is_fixed);

      if (completionForm.voucher_file) {
        formData.append("voucher_file", completionForm.voucher_file);
      }
      
      await axiosClient.post(`${API_URL}/api/repairs/complete`, formData, {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });
      
      setCompletionSubmitStatus("success");
      setCompletionForm({
        oracle_number: "",
        asset_type: "",
        asset_model: "",
        employee_name: "",
        department: "",
        designation: "",
        repair_description: "",
        repair_cost: "",
        return_date: "",
        voucher_file: null
      });
      
      // Refresh repair stats after successful submission
      fetchRepairStats();
      
      setTimeout(() => setCompletionSubmitStatus(null), 3000);
    } catch (error) {
      setCompletionSubmitStatus("error");
      if (error.response && error.response.data && error.response.data.error) {
        setCompletionSubmitError(error.response.data.error);
      } else {
        setCompletionSubmitError("Failed to submit repair completion. Please try again.");
      }
      console.error("Failed to submit repair completion:", error);
      setTimeout(() => {
        setCompletionSubmitStatus(null);
        setCompletionSubmitError(null);
      }, 3000);
    }
  };

  // Reset completion form
  const handleCompletionReset = () => {
    setCompletionForm({
      oracle_number: "",
      asset_type: "",
      asset_model: "",
      employee_name: "",
      department: "",
      designation: "",
      repair_description: "",
      repair_cost: "",
      return_date: "",
      voucher_file: null,
      vendor_name: "",
      is_fixed: ""
    });
    setCompletionFormErrors({});
    setCompletionSubmitStatus(null);
  };

  // Download repairs as CSV
  const downloadRepairs = async (useFilters = false) => {
    try {
      let dataToDownload = repairs;
      
      // If downloading all repairs, fetch them from the backend
      if (!useFilters) {
        const response = await axiosClient.get(`${API_URL}/api/repairs`, {
          params: { status: selectedStatus }
        });
        dataToDownload = response.data;
      }
      
      const csvContent = "data:text/csv;charset=utf-8," +
        dataToDownload.map(repair => {
          const baseData = [
            repair.oracle_number,
            repair.asset_type,
            repair.asset_model,
            repair.employee_name,
            repair.designation,
            repair.department,
            new Date(repair.start_date).toLocaleDateString(),
            repair.repair_description
          ];

          if (selectedStatus === 'completed') {
            baseData.push(
              repair.repair_cost || '',
              repair.return_date ? new Date(repair.return_date).toLocaleDateString() : '',
              repair.voucher_file ? 'Yes' : 'No',
              repair.vendor_name || '',
              repair.is_fixed === 'fixed' ? 'Fixed' : repair.is_fixed === 'not_fixed' ? 'Not Fixed' : ''
            );
          }

          return baseData.join(",");
        }).join("\n");
      
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", useFilters ? "filtered_repairs.csv" : "all_repairs.csv");
      document.body.appendChild(link);
      link.click();
    } catch (error) {
      console.error("Failed to download repairs:", error);
      alert("Failed to download repairs. Please try again.");
    }
  };

  return (
    <div className="min-h-screen bg-transparent p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <span className="text-xs font-extrabold tracking-widest text-emerald-600 dark:text-emerald-400 uppercase">MAINTENANCE & WORK ORDERS</span>
          <h1 className="text-3xl font-black text-slate-900 dark:text-white mt-1 mb-2">Repair Management System</h1>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Track diagnostics, vendor servicing, and completion logs</p>
        </div>

        {/* Statistics Cards */}
        {repairStats ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div 
              className="repair-stat-card repair-stat-progress bg-white dark:bg-slate-900/90 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 p-6 cursor-pointer transform transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl relative overflow-hidden group"
              onClick={() => openModal('in-progress')}
            >
              <div className="h-1.5 w-full bg-gradient-to-r from-amber-500 to-orange-600 absolute top-0 left-0"></div>
              <div className="flex items-center">
                <div className="w-14 h-14 bg-gradient-to-br from-amber-500 to-orange-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-amber-500/30 group-hover:scale-110 transition-transform">
                  <FaWrench className="h-7 w-7" />
                </div>
                <div className="ml-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Under Repair</h3>
                  <p className="text-3xl font-black text-amber-600 dark:text-amber-400">{repairStats.under_repair}</p>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">Assets currently being repaired</p>
                </div>
              </div>
            </div>

            <div 
              className="repair-stat-card repair-stat-complete bg-white dark:bg-slate-900/90 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 p-6 cursor-pointer transform transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl relative overflow-hidden group"
              onClick={() => openModal('completed')}
            >
              <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 to-teal-600 absolute top-0 left-0"></div>
              <div className="flex items-center">
                <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/30 group-hover:scale-110 transition-transform">
                  <FaCheckCircle className="h-7 w-7" />
                </div>
                <div className="ml-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Completed Repairs</h3>
                  <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400">{repairStats.completed}</p>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">Repairs successfully completed</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
            <span className="ml-3 text-slate-600 dark:text-slate-400 font-medium">Loading repair statistics...</span>
          </div>
        )}

        {/* Form Toggle */}
        <div className="bg-white dark:bg-slate-900/90 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 p-6 md:p-8 mb-8 relative overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 absolute top-0 left-0"></div>
          <div className="flex border-b border-slate-200 dark:border-slate-800 pb-4 mb-6 gap-3">
            <button 
              onClick={() => setActiveForm("request")}
              className={`px-6 py-3 font-bold text-sm rounded-xl transition-all duration-200 ${
                activeForm === "request" 
                  ? "bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white shadow-md shadow-emerald-500/30" 
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              Repair Request Form
            </button>
            <button 
              onClick={() => setActiveForm("completion")}
              className={`px-6 py-3 font-bold text-sm rounded-xl transition-all duration-200 ${
                activeForm === "completion" 
                  ? "bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white shadow-md shadow-emerald-500/30" 
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              Repair Completion Form
            </button>
          </div>

          {/* Repair Request Form */}
          {activeForm === "request" && (
            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Repair Request Form</h3>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 gap-6">
                  <div className="relative">
                    <label htmlFor="oracle_number" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Asset Identifier (Oracle #, Serial #, or Asset Tag) *
                    </label>
                    <input
                      type="text"
                      id="oracle_number"
                      name="oracle_number"
                      value={repairForm.oracle_number}
                      onChange={(e) => {
                        handleOracleNumberChange(e);
                        if (e.target.value.trim().length >= 2) setShowRequestSuggestions(true);
                        else setShowRequestSuggestions(false);
                      }}
                      onFocus={() => {
                        if ((repairForm.oracle_number || '').trim().length >= 2) {
                          setShowRequestSuggestions(true);
                        }
                      }}
                      onBlur={() => setTimeout(() => setShowRequestSuggestions(false), 200)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') setShowRequestSuggestions(false);
                      }}
                      autoComplete="off"
                      placeholder="Type to search (min 2 chars): Oracle number, Asset Tag, serial number, or ID:123"
                      className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 ${
                        formErrors.oracle_number ? 'border-red-500' : 'border-gray-300'
                      }`}
                    />
                    {showRequestSuggestions && filteredRequestSuggestions.length > 0 && (
                      <div className="absolute z-50 w-full top-full mt-1.5 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg shadow-xl max-h-64 overflow-auto text-slate-900 dark:text-slate-100">
                        {filteredRequestSuggestions.map(a => (
                          <div
                            key={a.id}
                            className="px-4 py-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/80 border-b border-gray-100 dark:border-slate-700 last:border-b-0 transition-colors"
                            onMouseDown={() => selectRequestAssetIdentifier(a)}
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
                    {loadingAsset && (
                      <div className="flex items-center mt-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                        <span className="ml-2 text-sm text-blue-600">Loading asset details...</span>
                      </div>
                    )}
                    {formErrors.oracle_number && (
                      <p className="mt-2 text-sm text-red-600">{formErrors.oracle_number}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="asset_type" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Item Type
                    </label>
                    <input
                      type="text"
                      id="asset_type"
                      name="asset_type"
                      value={repairForm.asset_type}
                      onChange={handleInputChange}
                      placeholder="Item Type"
                      readOnly
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-slate-300"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="asset_model" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Asset Model
                    </label>
                    <input
                      type="text"
                      id="asset_model"
                      name="asset_model"
                      value={repairForm.asset_model}
                      onChange={handleInputChange}
                      placeholder="Asset Model"
                      readOnly
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-slate-300"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label htmlFor="employee_name" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Employee Name
                    </label>
                    <input
                      type="text"
                      id="employee_name"
                      name="employee_name"
                      value={repairForm.employee_name}
                      onChange={handleInputChange}
                      placeholder="Employee Name"
                      readOnly
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-slate-300"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="department" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Department
                    </label>
                    <input
                      type="text"
                      id="department"
                      name="department"
                      value={repairForm.department}
                      onChange={handleInputChange}
                      placeholder="Department"
                      readOnly
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-slate-300"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="designation" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Designation
                    </label>
                    <input
                      type="text"
                      id="designation"
                      name="designation"
                      value={repairForm.designation}
                      onChange={handleInputChange}
                      placeholder="Designation"
                      readOnly
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-slate-300"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="problem_description" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                    Problem Description *
                  </label>
                  <textarea
                    id="problem_description"
                    name="problem_description"
                    value={repairForm.problem_description}
                    onChange={handleInputChange}
                    placeholder="Describe the problem in detail"
                    rows="4"
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 transition-colors duration-200 resize-none ${
                      formErrors.problem_description ? 'border-red-500 dark:border-red-500' : 'border-gray-300 dark:border-slate-700'
                    }`}
                  />
                  {formErrors.problem_description && (
                    <p className="mt-2 text-sm text-red-600 dark:text-red-400">{formErrors.problem_description}</p>
                  )}
                </div>

                <div className="flex justify-end space-x-4">
                  <button 
                    type="button" 
                    onClick={handleReset}
                    className="px-6 py-3 border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-slate-300 bg-white dark:bg-slate-800 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 transition-colors duration-200 font-medium"
                  >
                    Reset
                  </button>
                  <button 
                    type="submit" 
                    disabled={submitStatus === "submitting"}
                    className="px-8 py-3.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 hover:brightness-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                  >
                    {submitStatus === "submitting" ? (
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Submitting...
                      </div>
                    ) : (
                      "Submit Repair Request"
                    )}
                  </button>
                </div>

                {submitStatus === "success" && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex">
                      <FaCheckCircle className="h-5 w-5 text-green-400" />
                      <p className="ml-3 text-sm text-green-800">Repair request submitted successfully!</p>
                    </div>
                  </div>
                )}

                {submitStatus === "error" && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <div className="flex">
                      <FaTimes className="h-5 w-5 text-red-400" />
                      <p className="ml-3 text-sm text-red-800">Failed to submit repair request. Please try again.</p>
                    </div>
                  </div>
                )}
              </form>
            </div>
          )}

          {/* Completion Form */}
          {activeForm === "completion" && (
            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-6">Repair Completion Form</h3>
              <form onSubmit={handleCompletionSubmit} className="space-y-6">
                <div className="relative">
                  <label htmlFor="completion_oracle_number" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                    Asset Identifier (Oracle #, Serial #, or Asset Tag) *
                  </label>
                  <input
                    type="text"
                    id="completion_oracle_number"
                    name="oracle_number"
                    value={completionForm.oracle_number}
                    onChange={handleCompletionInputChange}
                    onFocus={handleOracleNumberFocus}
                    onBlur={handleOracleNumberBlur}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setShowSuggestions(false);
                    }}
                    autoComplete="off"
                    placeholder="Type to search (min 2 chars): Oracle number, Asset Tag, serial number, or ID:123"
                    className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200 bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700 ${
                      completionFormErrors.oracle_number ? 'border-red-500' : 'border-gray-300'
                    }`}
                  />
                  {completionFormErrors.oracle_number && (
                    <p className="mt-2 text-sm text-red-600">{completionFormErrors.oracle_number}</p>
                  )}
                  {loadingOracleNumbers && (
                    <div className="flex items-center mt-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                      <span className="ml-2 text-sm text-blue-600">Loading Oracle numbers...</span>
                    </div>
                  )}
                  {showSuggestions && getFilteredSuggestions().length > 0 && (
                    <ul className="absolute z-50 w-full top-full mt-1.5 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg shadow-xl max-h-60 overflow-auto text-slate-900 dark:text-slate-100">
                      {getFilteredSuggestions().map((number) => (
                        <li 
                          key={number} 
                          onMouseDown={() => handleOracleNumberSelect(number)}
                          className="px-4 py-3 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer border-b border-gray-100 dark:border-slate-700 text-slate-900 dark:text-slate-100 last:border-b-0 transition-colors"
                        >
                          {number}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="completion_asset_type" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Item Type
                    </label>
                    <input
                      type="text"
                      id="completion_asset_type"
                      name="asset_type"
                      value={completionForm.asset_type}
                      onChange={handleCompletionInputChange}
                      placeholder="Item Type"
                      readOnly
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-slate-300"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="completion_asset_model" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Asset Model
                    </label>
                    <input
                      type="text"
                      id="completion_asset_model"
                      name="asset_model"
                      value={completionForm.asset_model}
                      onChange={handleCompletionInputChange}
                      placeholder="Asset Model"
                      readOnly
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-slate-300"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div>
                    <label htmlFor="completion_employee_name" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Employee Name
                    </label>
                    <input
                      type="text"
                      id="completion_employee_name"
                      name="employee_name"
                      value={completionForm.employee_name}
                      onChange={handleCompletionInputChange}
                      placeholder="Employee Name"
                      readOnly
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-slate-300"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="completion_department" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Department
                    </label>
                    <input
                      type="text"
                      id="completion_department"
                      name="department"
                      value={completionForm.department}
                      onChange={handleCompletionInputChange}
                      placeholder="Department"
                      readOnly
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-slate-300"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="completion_designation" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Designation
                    </label>
                    <input
                      type="text"
                      id="completion_designation"
                      name="designation"
                      value={completionForm.designation}
                      onChange={handleCompletionInputChange}
                      placeholder="Designation"
                      readOnly
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-slate-300"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="repair_description" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                    Repair Description *
                  </label>
                  <textarea
                    id="repair_description"
                    name="repair_description"
                    value={completionForm.repair_description}
                    onChange={handleCompletionInputChange}
                    placeholder="Describe the repair work done"
                    rows="4"
                    className={`w-full px-4 py-3 border rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 transition-colors duration-200 resize-none ${
                      completionFormErrors.repair_description ? 'border-red-500 dark:border-red-500' : 'border-gray-300 dark:border-slate-700'
                    }`}
                  />
                  {completionFormErrors.repair_description && (
                    <p className="mt-2 text-sm text-red-600 dark:text-red-400">{completionFormErrors.repair_description}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-3">
                      Is Fixed or not *
                    </label>
                    <div className="space-y-3">
                      <label className="flex items-center cursor-pointer">
                        <input
                          type="radio"
                          name="is_fixed"
                          value="fixed"
                          checked={completionForm.is_fixed === "fixed"}
                          onChange={handleCompletionInputChange}
                          className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 dark:border-slate-600 dark:bg-slate-800"
                        />
                        <span className="ml-3 text-sm text-gray-700 dark:text-slate-200">Fixed</span>
                      </label>
                      <label className="flex items-center cursor-pointer">
                        <input
                          type="radio"
                          name="is_fixed"
                          value="not_fixed"
                          checked={completionForm.is_fixed === "not_fixed"}
                          onChange={handleCompletionInputChange}
                          className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 border-gray-300 dark:border-slate-600 dark:bg-slate-800"
                        />
                        <span className="ml-3 text-sm text-gray-700 dark:text-slate-200">Not Fixed</span>
                      </label>
                    </div>
                    {completionFormErrors.is_fixed && (
                      <p className="mt-2 text-sm text-red-600 dark:text-red-400">{completionFormErrors.is_fixed}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="vendor_name" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Vendor Name
                    </label>
                    <input
                      type="text"
                      id="vendor_name"
                      name="vendor_name"
                      value={completionForm.vendor_name}
                      onChange={handleCompletionInputChange}
                      placeholder="Enter vendor name"
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 transition-colors duration-200"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="repair_cost" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Repair Cost
                    </label>
                    <input
                      type="number"
                      id="repair_cost"
                      name="repair_cost"
                      value={completionForm.repair_cost}
                      onChange={handleCompletionInputChange}
                      placeholder="Enter repair cost"
                      step="0.01"
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 transition-colors duration-200"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="return_date" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                      Return Date
                    </label>
                    <input
                      type="date"
                      id="return_date"
                      name="return_date"
                      value={completionForm.return_date}
                      onChange={handleCompletionInputChange}
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 transition-colors duration-200"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="voucher_file" className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
                    Upload Voucher (Optional)
                  </label>
                  <input
                    type="file"
                    id="voucher_file"
                    name="voucher_file"
                    onChange={handleVoucherUpload}
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 transition-colors duration-200 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-emerald-50 dark:file:bg-emerald-950/60 file:text-emerald-700 dark:file:text-emerald-300 hover:file:bg-emerald-100 dark:hover:file:bg-emerald-900/60"
                  />
                </div>

                <div className="flex justify-end space-x-4">
                  <button 
                    type="button" 
                    onClick={handleCompletionReset}
                    className="px-6 py-3 border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-slate-300 bg-white dark:bg-slate-800 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 transition-colors duration-200 font-medium"
                  >
                    Reset
                  </button>
                  <button 
                    type="submit" 
                    disabled={completionSubmitStatus === "submitting"}
                    className="px-8 py-3.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 hover:brightness-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
                  >
                    {completionSubmitStatus === "submitting" ? (
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Submitting...
                      </div>
                    ) : (
                      "Submit Completion"
                    )}
                  </button>
                </div>

                {completionSubmitStatus === "success" && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex">
                      <FaCheckCircle className="h-5 w-5 text-green-400" />
                      <p className="ml-3 text-sm text-green-800">Repair completion submitted successfully!</p>
                    </div>
                  </div>
                )}

                {completionSubmitStatus === "error" && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <div className="flex">
                      <FaTimes className="h-5 w-5 text-red-400" />
                      <p className="ml-3 text-sm text-red-800">
                        {completionSubmitError || "Failed to submit repair completion. Please try again."}
                      </p>
                    </div>
                  </div>
                )}
              </form>
            </div>
          )}
        </div>

        {/* Modal for Repair Lists */}
        {modalOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-7xl w-full max-h-[90vh] overflow-hidden border border-gray-200 dark:border-slate-800 flex flex-col">
              <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <h3 className="text-2xl font-bold text-gray-900 dark:text-slate-100">
                  {selectedStatus === 'in-progress' ? 'Under Repair Assets' : `${getStatusDisplayName(selectedStatus)} Repairs`}
                </h3>
                <button 
                  onClick={closeModal}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors duration-200"
                >
                  <FaTimes className="h-6 w-6 text-gray-500 dark:text-slate-400" />
                </button>
              </div>

              {/* Search and Filter Section */}
              <div className="p-6 border-b border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/60">
                <div className="flex flex-col lg:flex-row gap-4">
                  <div className="flex-1 relative">
                    <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-slate-400 h-5 w-5" />
                    <input
                      type="text"
                      placeholder="Search by Oracle Number, Item Type, Employee Name, etc."
                      value={globalSearch}
                      onChange={handleGlobalSearchChange}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400"
                    />
                  </div>
                  
                  <div className="flex gap-3">
                    <button 
                      onClick={() => downloadRepairs(false)}
                      className="flex items-center px-5 py-3 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white font-bold rounded-xl hover:brightness-105 active:scale-95 shadow-md shadow-emerald-500/30 transition-all duration-200"
                    >
                      <FaDownload className="mr-2 h-4 w-4" />
                      Download
                    </button>
                  </div>
                </div>
              </div>

              {/* Table Content */}
              <div className="overflow-auto max-h-[60vh] bg-white dark:bg-slate-900">
                {loadingRepairs ? (
                  <div className="flex justify-center items-center h-32">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500"></div>
                    <span className="ml-3 text-gray-600 dark:text-slate-400">Loading repairs...</span>
                  </div>
                ) : repairs.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-500 dark:text-slate-400 text-lg">No repairs found.</p>
                  </div>
                ) : (
                  <table className="w-full">
                    <thead className="bg-gray-50 dark:bg-slate-800 sticky top-0 border-b border-gray-200 dark:border-slate-700">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Oracle Number</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Asset Tag</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Item Type</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Asset Model</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Employee Name</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Designation</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Department</th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">
                          Time of {selectedStatus === 'completed' ? 'Completion' : 'Addition'}
                        </th>
                        <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">
                          {selectedStatus === 'completed' ? 'Repair Description' : 'Problem Description'}
                        </th>
                        {selectedStatus === 'completed' && (
                          <>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Repair Cost</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Return Date</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Voucher</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Vendor Name</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Is Fixed</th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-800">
                      {repairs.map((repair, index) => (
                        <tr key={index} className="hover:bg-gray-50 dark:hover:bg-slate-800/60 transition-colors duration-150">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-slate-100">
                            {repair.oracle_number || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-600 dark:text-slate-300">
                            {repair.asset_tag || '-'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                            {repair.asset_type || 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                            {repair.asset_model || 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                            {repair.employee_name || 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                            {repair.designation || 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                            {repair.department || 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                            {new Date(repair.start_date).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500 dark:text-slate-300 max-w-xs truncate">
                            {repair.repair_description || 'N/A'}
                          </td>
                          {selectedStatus === 'completed' && (
                            <>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                                {repair.repair_cost ? `${repair.repair_cost}` : 'N/A'}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                                {repair.return_date ? new Date(repair.return_date).toLocaleDateString() : 'N/A'}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                  repair.voucher_file 
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300' 
                                    : 'bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-slate-300'
                                }`}>
                                  {repair.voucher_file ? 'Yes' : 'No'}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                                {repair.vendor_name || 'N/A'}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-slate-300">
                                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                  repair.is_fixed === 'fixed' 
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300' 
                                    : repair.is_fixed === 'not_fixed'
                                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300'
                                    : 'bg-gray-100 text-gray-800 dark:bg-slate-800 dark:text-slate-300'
                                }`}>
                                  {repair.is_fixed === 'fixed' ? 'Fixed' : repair.is_fixed === 'not_fixed' ? 'Not Fixed' : 'N/A'}
                                </span>
                              </td>
                            </>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Repair;
