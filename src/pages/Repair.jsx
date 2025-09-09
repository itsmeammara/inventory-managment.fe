import React, { useEffect, useState } from "react";
import axios from "axios";
import { FaWrench, FaCheckCircle } from "react-icons/fa";
import "./Repair.css";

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
  const [activeForm, setActiveForm] = useState("request"); // "request" or "completion"
  const [oracleSuggestions, setOracleSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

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
    axios.get("http://localhost:5000/api/repairs/stats")
      .then(res => {
        setRepairStats(res.data);
      })
      .catch(err => {
        console.error("Failed to fetch repair statistics", err);
      });
  };

  useEffect(() => {
    fetchRepairStats();
    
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
      axios.get(`http://localhost:5000/api/repairs`, { params: query })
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
        const response = await axios.get(`http://localhost:5000/api/assets/oracle/${oracleNumber}`);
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

        setFormErrors(prev => ({ ...prev, oracle_number: "" }));
      } catch (error) {
        console.error('Error fetching asset details:', error);
        if (error.response?.status === 404) {
          setFormErrors(prev => ({ ...prev, oracle_number: "Asset not found with this Oracle number" }));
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

  // Handle search filter input changes
  const handleSearchFilterChange = (e) => {
    const { name, value } = e.target;
    setSearchFilters(prev => ({ ...prev, [name]: value }));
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
    
    if (!repairForm.oracle_number.trim()) {
      errors.oracle_number = "Oracle Number is required";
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
      const response = await axios.post("http://localhost:5000/api/repairs/request", {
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
      const response = await axios.get("http://localhost:5000/api/repairs/under-repair/oracle-numbers");
      setUnderRepairOracleNumbers(response.data.oracle_numbers || []);
    } catch (error) {
      console.error("Failed to fetch under repair oracle numbers:", error);
      setUnderRepairOracleNumbers([]);
    } finally {
      setLoadingOracleNumbers(false);
    }
  };

const handleOracleNumberSelect = (number) => {
  setCompletionForm(prev => ({ ...prev, oracle_number: number }));
  setShowSuggestions(false); // Hide suggestions after selection
  setCompletionFormErrors(prev => ({ ...prev, oracle_number: "" })); // Clear error if any
  
  // Fetch asset details when a suggestion is selected
  fetchAssetDetails(number);
  // Optionally, you can also clear any existing errors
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
    if (value) {
      setShowSuggestions(true);
      
      // Validate if the entered value exists in under-repair oracle numbers
      const isValidOracleNumber = underRepairOracleNumbers.includes(value);
      if (!isValidOracleNumber && value.length > 0) {
        setCompletionFormErrors(prev => ({ 
          ...prev, 
          oracle_number: "Please select a valid under-repair Oracle number" 
        }));
      }
    } else {
      setShowSuggestions(false);
      setCompletionFormErrors(prev => ({ ...prev, oracle_number: "" }));
    }
  }
};

// Handle focus on oracle number field
const handleOracleNumberFocus = () => {
  if (underRepairOracleNumbers.length > 0) {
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
    if (oracleNumber && !underRepairOracleNumbers.includes(oracleNumber)) {
      setCompletionFormErrors(prev => ({ 
        ...prev, 
        oracle_number: "Please select a valid under-repair Oracle number from the suggestions" 
      }));
    }
  }, 200);
};

// Filter suggestions based on input
const getFilteredSuggestions = () => {
  const inputValue = completionForm.oracle_number.toLowerCase();
  if (!inputValue) {
    return underRepairOracleNumbers;
  }
  
  return underRepairOracleNumbers.filter(number => 
    number.toLowerCase().includes(inputValue)
  );
};

  // Fetch asset details based on oracle number
  const fetchAssetDetails = async (oracleNumber) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/assets/oracle/${oracleNumber}`);
      const assetData = response.data;
      
      setCompletionForm(prev => ({
        ...prev,
        asset_type: assetData.asset_type || "",
        asset_model: assetData.model || "",
        employee_name: assetData.employee_name || "",
        department: assetData.department || "",
        designation: assetData.designation || ""
      }));
    } catch (error) {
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

    if (!completionForm.oracle_number.trim()) {
      errors.oracle_number = "Oracle Number is required";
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
      
      const response = await axios.post("http://localhost:5000/api/repairs/complete", formData, {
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
        const response = await axios.get(`http://localhost:5000/api/repairs`, {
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
    <div className="repair-wrapper">
      
      
      {repairStats ? (
        <div className="repair-cards">
          <div className="repair-card" onClick={() => openModal('in-progress')} style={{ cursor: 'pointer' }}>
            <div className="icon-square yellow">
              <FaWrench />
            </div>
            <h3>Under Repair</h3>
            <p>{repairStats.under_repair}</p>
            <span className="card-subtitle">Assets currently being repaired</span>
          </div>

          <div className="repair-card" onClick={() => openModal('completed')} style={{ cursor: 'pointer' }}>
            <div className="icon-square green">
              <FaCheckCircle />
            </div>
            <h3>Completed Repairs</h3>
            <p>{repairStats.completed}</p>
            <span className="card-subtitle">Repairs successfully completed</span>
          </div>

        </div>
      ) : (
        <p className="loading-text">Loading repair statistics...</p>
      )}

      {/* Repair Request Form */}
      <div className="form-toggle">
        <button onClick={() => setActiveForm("request")} className={activeForm === "request" ? "active" : ""}>
          Repair Request Form
        </button>
        <button onClick={() => setActiveForm("completion")} className={activeForm === "completion" ? "active" : ""}>
          Completion Form
        </button>
      </div>

      {activeForm === "request" && (
        <div className="repair-request-form">
          <h3>Create Repair Request</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="oracle_number">Oracle Number *</label>
                <input
                  type="text"
                  id="oracle_number"
                  name="oracle_number"
                  value={repairForm.oracle_number}
                  onChange={handleOracleNumberChange}
                  placeholder="Enter Oracle Number"
                  className={formErrors.oracle_number ? 'error' : ''}
                />
                {loadingAsset && <span className="loading-indicator">Loading...</span>}
                {formErrors.oracle_number && <span className="error-message">{formErrors.oracle_number}</span>}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="asset_type">Asset Type</label>
                <input
                  type="text"
                  id="asset_type"
                  name="asset_type"
                  value={repairForm.asset_type}
                  onChange={handleInputChange}
                  placeholder="Asset Type"
                  readOnly
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="asset_model">Asset Model</label>
                <input
                  type="text"
                  id="asset_model"
                  name="asset_model"
                  value={repairForm.asset_model}
                  onChange={handleInputChange}
                  placeholder="Asset Model"
                  readOnly
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="employee_name">Employee Name</label>
                <input
                  type="text"
                  id="employee_name"
                  name="employee_name"
                  value={repairForm.employee_name}
                  onChange={handleInputChange}
                  placeholder="Employee Name"
                  readOnly
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="department">Department</label>
                <input
                  type="text"
                  id="department"
                  name="department"
                  value={repairForm.department}
                  onChange={handleInputChange}
                  placeholder="Department"
                  readOnly
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="designation">Designation</label>
                <input
                  type="text"
                  id="designation"
                  name="designation"
                  value={repairForm.designation}
                  onChange={handleInputChange}
                  placeholder="Designation"
                  readOnly
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group full-width">
                <label htmlFor="problem_description">Problem Description *</label>
                <textarea
                  id="problem_description"
                  name="problem_description"
                  value={repairForm.problem_description}
                  onChange={handleInputChange}
                  placeholder="Describe the problem in detail"
                  rows="4"
                  className={formErrors.problem_description ? 'error' : ''}
                />
                {formErrors.problem_description && <span className="error-message">{formErrors.problem_description}</span>}
              </div>
            </div>

            <div className="form-actions">
              <button type="button" onClick={handleReset} className="btn-secondary">
                Reset
                </button>
              <button 
                type="submit" 
                className="btn-primary"
                disabled={submitStatus === "submitting"}
              >
                {submitStatus === "submitting" ? "Submitting..." : "Submit Repair Request"}
              </button>
            </div>

            {submitStatus === "success" && (
              <div className="success-message">
                Repair request submitted successfully!
              </div>
            )}

            {submitStatus === "error" && (
              <div className="error-message">
                Failed to submit repair request. Please try again.
              </div>
            )}
          </form>
        </div>
      )}

      {activeForm === "completion" && (
        <div className="repair-request-form">
          <h3>Completion Form</h3>
          <form onSubmit={handleCompletionSubmit}>
            <div className="form-row">
              <div className="form-group oracle-input-container">
                <label htmlFor="oracle_number">Oracle Number *</label>
                <input
                  type="text"
                  id="oracle_number"
                  name="oracle_number"
                  value={completionForm.oracle_number}
                  onChange={handleCompletionInputChange}
                  onFocus={handleOracleNumberFocus}
                  onBlur={handleOracleNumberBlur}
                  placeholder="Enter or select Oracle Number"
                  className={completionFormErrors.oracle_number ? 'error' : ''}
                />
                {completionFormErrors.oracle_number && <span className="error-message">{completionFormErrors.oracle_number}</span>}
                {loadingOracleNumbers && <span className="oracle-loading">Loading Oracle numbers...</span>}
                {showSuggestions && getFilteredSuggestions().length > 0 && (
                  <ul className="suggestions-list">
                    {getFilteredSuggestions().map((number) => (
                      <li key={number} onClick={() => handleOracleNumberSelect(number)}>{number}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="completion_asset_type">Asset Type</label>
                <input
                  type="text"
                  id="completion_asset_type"
                  name="asset_type"
                  value={completionForm.asset_type}
                  onChange={handleCompletionInputChange}
                  placeholder="Asset Type"
                  readOnly
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="completion_asset_model">Asset Model</label>
                <input
                  type="text"
                  id="completion_asset_model"
                  name="asset_model"
                  value={completionForm.asset_model}
                  onChange={handleCompletionInputChange}
                  placeholder="Asset Model"
                  readOnly
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="completion_employee_name">Employee Name</label>
                <input
                  type="text"
                  id="completion_employee_name"
                  name="employee_name"
                  value={completionForm.employee_name}
                  onChange={handleCompletionInputChange}
                  placeholder="Employee Name"
                  readOnly
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="completion_department">Department</label>
                <input
                  type="text"
                  id="completion_department"
                  name="department"
                  value={completionForm.department}
                  onChange={handleCompletionInputChange}
                  placeholder="Department"
                  readOnly
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="completion_designation">Designation</label>
                <input
                  type="text"
                  id="completion_designation"
                  name="designation"
                  value={completionForm.designation}
                  onChange={handleCompletionInputChange}
                  placeholder="Designation"
                  readOnly
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group full-width">
                <label htmlFor="repair_description">Repair Description *</label>
                <textarea
                  id="repair_description"
                  name="repair_description"
                  value={completionForm.repair_description}
                  onChange={handleCompletionInputChange}
                  placeholder="Describe the repair work done"
                  rows="4"
                  className={completionFormErrors.repair_description ? 'error' : ''}
                />
                {completionFormErrors.repair_description && <span className="error-message">{completionFormErrors.repair_description}</span>}
              </div>
            </div>

            <div className="form-row">
              

              <div className="form-group">
                <label>Is Fixed or not</label>
                <div className="checkbox-group">
                  <label>
                    <input
                      type="radio"
                      name="is_fixed"
                      value="fixed"
                      checked={completionForm.is_fixed === "fixed"}
                      onChange={handleCompletionInputChange}
                    />
                    Fixed
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="is_fixed"
                      value="not_fixed"
                      checked={completionForm.is_fixed === "not_fixed"}
                      onChange={handleCompletionInputChange}
                    />
                    Not Fixed
                  </label>
                </div>
                {completionFormErrors.is_fixed && <span className="error-message">{completionFormErrors.is_fixed}</span>}
              </div>


              <div className="form-group">
                <label htmlFor="vendor_name">Vendor Name</label>
                <input
                  type="text"
                  id="vendor_name"
                  name="vendor_name"
                  value={completionForm.vendor_name}
                  onChange={handleCompletionInputChange}
                  placeholder="Enter vendor name"
                />
              </div>
              
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="repair_cost">Repair Cost</label>
                <input
                  type="number"
                  id="repair_cost"
                  name="repair_cost"
                  value={completionForm.repair_cost}
                  onChange={handleCompletionInputChange}
                  placeholder="Enter repair cost"
                  step="0.01"
                />
              </div>
              
              <div className="form-group">
                <label htmlFor="return_date">Return Date</label>
                <input
                  type="date"
                  id="return_date"
                  name="return_date"
                  value={completionForm.return_date}
                  onChange={handleCompletionInputChange}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group full-width">
                <label htmlFor="voucher_file">Upload Voucher (Optional)</label>
                <input
                  type="file"
                  id="voucher_file"
                  name="voucher_file"
                  onChange={handleVoucherUpload}
                  accept=".pdf,.jpg,.jpeg,.png"
                />
              </div>
            </div>

            

            <div className="form-actions">
              <button type="button" onClick={handleCompletionReset} className="btn-secondary">
                Reset
              </button>
              <button 
                type="submit" 
                className="btn-primary"
                disabled={completionSubmitStatus === "submitting"}
              >
                {completionSubmitStatus === "submitting" ? "Submitting..." : "Submit Completion"}
              </button>
            </div>

            {completionSubmitStatus === "success" && (
              <div className="success-message">
                Repair completion submitted successfully!
              </div>
            )}

            {completionSubmitStatus === "error" && (
              <div className="error-message">
                Failed to submit repair completion. Please try again.
              </div>
            )}
          </form>
        </div>
      )}

      {modalOpen && (
        <div className="repair-modal-backdrop" onClick={closeModal}>
          <div className="repair-modal-content" onClick={e => e.stopPropagation()}>
            <button className="repair-modal-close" onClick={closeModal}>×</button>
            <h3>{getStatusDisplayName(selectedStatus)} Repairs</h3>

            {/* Search Filters */}
            <div className="search-filters">
              <input
                type="text"
                placeholder="Search by Oracle Number, Asset Type, Employee Name, etc."
                value={globalSearch}
                onChange={handleGlobalSearchChange}
                className="global-search-input"
              />
              
              <div className="download-buttons">
                <button onClick={() => downloadRepairs(false)} className="btn-download">
                  Download All
                </button>
                <button onClick={() => downloadRepairs(true)} className="btn-download-filter">
                  Download with Filters
                </button>
              </div>
            </div>

            {loadingRepairs ? (
              <p>Loading repairs...</p>
            ) : (
              <div className="repair-list-container">
                {repairs.length === 0 ? (
                  <p>No repairs found.</p>
                ) : (
                  <table className="repair-table">
                    <thead>
                      <tr>
                        <th>Oracle Number</th>
                        <th>Asset Type</th>
                        <th>Asset Model</th>
                        <th>Employee Name</th>
                        <th>Employee Designation</th>
                        <th>Employee Department</th>
                        <th>Time of {selectedStatus === 'completed' ? 'Completion' : 'Addition'}</th>
                        <th>{selectedStatus === 'completed' ? 'Repair Description' : 'Problem Description'}</th>
                        {selectedStatus === 'completed' && (
                          <>
                            <th>Repair Cost</th>
                            <th>Return Date</th>
                            <th>Voucher</th>
                            <th>Vendor Name</th>
                            <th>Is Fixed</th>
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {repairs.map((repair, index) => (
                        <tr key={index}>
                          <td>{repair.oracle_number || 'N/A'}</td>
                          <td>{repair.asset_type || 'N/A'}</td>
                          <td>{repair.asset_model || 'N/A'}</td>
                          <td>{repair.employee_name || 'N/A'}</td>
                          <td>{repair.designation || 'N/A'}</td>
                          <td>{repair.department || 'N/A'}</td>
                          <td>{new Date(repair.start_date).toLocaleDateString()}</td>
                          <td>{repair.repair_description || 'N/A'}</td>
                          {selectedStatus === 'completed' && (
                            <>
                              <td>{repair.repair_cost ? `$${repair.repair_cost}` : 'N/A'}</td>
                              <td>{repair.return_date ? new Date(repair.return_date).toLocaleDateString() : 'N/A'}</td>
                              <td>{repair.voucher_file ? 'Yes' : 'No'}</td>
                              <td>{repair.vendor_name || 'N/A'}</td>
                              <td>{repair.is_fixed === 'fixed' ? 'Fixed' : repair.is_fixed === 'not_fixed' ? 'Not Fixed' : 'N/A'}</td>
                            </>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Repair;
