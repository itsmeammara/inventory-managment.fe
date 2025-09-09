import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import axios from "axios";
import "./ReturnPage.css";
import { formatDate, formatDateTime } from "../utils/dateFormatter";
import { FaArrowLeft, FaShoppingCart, FaExclamationTriangle } from 'react-icons/fa';

function ReturnPage() {
  const location = useLocation();
  const [oracleNumbers, setOracleNumbers] = useState([]);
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
  const [modalData, setModalData] = useState(null);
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

  const fetchAssignedOracleNumbers = () => {
    axios.get("http://localhost:5000/api/assets/assigned")
      .then(res => {
        setOracleNumbers(res.data);
      })
      .catch(err => {
        console.error("Failed to fetch assigned oracle numbers", err);
      });
  };

  const fetchReturns = () => {
    axios.get("http://localhost:5000/api/returns")
      .then(res => {
        // Normalize all return_type values
        const normalized = res.data.map(asset => ({ ...asset, return_type: String(asset.return_type).trim().toLowerCase() }));
        setReturnedAssets(normalized.filter(a => a.return_type === 'returned_to_inventory'));
        setFilteredAssets(normalized.filter(a => a.return_type === 'returned_to_inventory'));
        setBuybackAssets(normalized.filter(a => a.return_type === 'buyback'));
        setFilteredBuybackAssets(normalized.filter(a => a.return_type === 'buyback'));
        setDamagedAssets(normalized.filter(a => a.return_type === 'damaged'));
        setFilteredDamagedAssets(normalized.filter(a => a.return_type === 'damaged'));
      })
      .catch(err => {
        console.error("Failed to fetch returned assets", err);
      });
  };

  useEffect(() => {
    fetchAssignedOracleNumbers();
    fetchReturns();
  }, []);

  // Filtering logic
  useEffect(() => {
  // Only show assets with return_type = 'returned_to_inventory' (normalized)
  let filtered = returnedAssets.filter(asset => String(asset.return_type).trim().toLowerCase() === 'returned_to_inventory');

    // Text search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(asset =>
        (asset.oracle_number && asset.oracle_number.toLowerCase().includes(term)) ||
        (asset.asset_type && asset.asset_type.toLowerCase().includes(term)) ||
        (asset.asset_model && asset.asset_model.toLowerCase().includes(term)) ||
        (asset.serial_number && asset.serial_number.toLowerCase().includes(term)) ||
        (asset.employee_name && asset.employee_name.toLowerCase().includes(term)) ||
        (asset.employee_department && asset.employee_department.toLowerCase().includes(term)) ||
        (asset.employee_designation && asset.employee_designation.toLowerCase().includes(term))
      );
    }



    // Condition filter
    if (conditionFilter !== "All") {
      filtered = filtered.filter(asset => asset.condition === conditionFilter);
    }

    // Date range filter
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
  // Only show assets with return_type = 'buyback' (normalized)
  let filtered = buybackAssets.filter(asset => String(asset.return_type).trim().toLowerCase() === 'buyback');

    // Text search filter
    if (buybackSearchTerm) {
      const term = buybackSearchTerm.toLowerCase();
      filtered = filtered.filter(asset =>
        (asset.oracle_number && asset.oracle_number.toLowerCase().includes(term)) ||
        (asset.asset_type && asset.asset_type.toLowerCase().includes(term)) ||
        (asset.asset_model && asset.asset_model.toLowerCase().includes(term)) ||
        (asset.serial_number && asset.serial_number.toLowerCase().includes(term)) ||
        (asset.employee_name && asset.employee_name.toLowerCase().includes(term)) ||
        (asset.employee_department && asset.employee_department.toLowerCase().includes(term)) ||
        (asset.employee_designation && asset.employee_designation.toLowerCase().includes(term))
      );
    }

    // Date range filter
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

  // Damaged filtering logic
  useEffect(() => {
  // Only show assets with return_type = 'damaged' (normalized) and not auctioned
  let filtered = damagedAssets.filter(asset =>
    String(asset.return_type).trim().toLowerCase() === 'damaged' &&
    String(asset.asset_status).trim().toLowerCase() !== 'auctioned'
  );

    // Text search filter
    if (damagedSearchTerm) {
      const term = damagedSearchTerm.toLowerCase();
      filtered = filtered.filter(asset =>
        (asset.oracle_number && asset.oracle_number.toLowerCase().includes(term)) ||
        (asset.asset_type && asset.asset_type.toLowerCase().includes(term)) ||
        (asset.asset_model && asset.asset_model.toLowerCase().includes(term)) ||
        (asset.serial_number && asset.serial_number.toLowerCase().includes(term)) ||
        (asset.employee_name && asset.employee_name.toLowerCase().includes(term)) ||
        (asset.employee_department && asset.employee_department.toLowerCase().includes(term)) ||
        (asset.employee_designation && asset.employee_designation.toLowerCase().includes(term))
      );
    }

    // Date range filter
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

  // Check for navigation state to open damaged modal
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

    if (oracleNumber) {
      try {
        const response = await axios.get(`http://localhost:5000/api/assets/${oracleNumber}/assignment-details`);
        const assignmentData = response.data;
        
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
      }
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, files } = e.target;
    if (type === 'file') {
      setFormData({ ...formData, [name]: files[0] });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleExport = (exportFilteredOnly) => {
    const dataToExport = exportFilteredOnly ? filteredAssets : returnedAssets;

    if (dataToExport.length === 0) {
      alert('No data to export');
      return;
    }

    // Create CSV content with all required fields
    const headers = [
      'Oracle Number',
      'Asset Type',
      'Asset Model',
      'Serial Number',
      'Employee Name',
      'Employee Department',
      'Employee Designation',
      'Allocation Date',
      'Expected Return Date',
      'Return Date',
      'Condition',
      'Voucher',
      'Notes',
      'Time of Addition'
    ];

    const csvContent = [
      headers.join(','),
      ...dataToExport.map(asset => [
        asset.oracle_number || '',
        asset.asset_type || '',
        asset.asset_model || '',
        asset.serial_number || '',
        asset.employee_name || '',
        asset.employee_department || '',
        asset.employee_designation || '',
        asset.allocation_date || '',
        asset.expected_return_date || '',
        asset.return_date || '',
        asset.condition || '',
        asset.voucher ? 'Yes' : 'No',
        asset.notes || '',
        asset.timestamp || ''
      ].map(field => `"${field}"`).join(','))
    ].join('\n');

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `returned_assets_${exportFilteredOnly ? 'filtered' : 'all'}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleBuybackExport = (exportFilteredOnly) => {
    const dataToExport = exportFilteredOnly ? filteredBuybackAssets : buybackAssets;

    if (dataToExport.length === 0) {
      alert('No data to export');
      return;
    }

    // Create CSV content with all required fields
    const headers = [
      'Oracle Number',
      'Asset Type',
      'Asset Model',
      'Serial Number',
      'Employee Name',
      'Employee Department',
      'Employee Designation',
      'Allocation Date',
      'Expected Return Date',
      'Return Date',
      'Condition',
      'Voucher',
      'Notes',
      'Time of Addition'
    ];

    const csvContent = [
      headers.join(','),
      ...dataToExport.map(asset => [
        asset.oracle_number || '',
        asset.asset_type || '',
        asset.asset_model || '',
        asset.serial_number || '',
        asset.employee_name || '',
        asset.employee_department || '',
        asset.employee_designation || '',
        asset.allocation_date || '',
        asset.expected_return_date || '',
        asset.return_date || '',
        asset.condition || '',
        asset.voucher ? 'Yes' : 'No',
        asset.notes || '',
        asset.timestamp || ''
      ].map(field => `"${field}"`).join(','))
    ].join('\n');

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `buyback_assets_${exportFilteredOnly ? 'filtered' : 'all'}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDamagedExport = (exportFilteredOnly) => {
    const dataToExport = exportFilteredOnly ? filteredDamagedAssets : damagedAssets;

    if (dataToExport.length === 0) {
      alert('No data to export');
      return;
    }

    // Create CSV content with all required fields
    const headers = [
      'Oracle Number',
      'Asset Type',
      'Asset Model',
      'Serial Number',
      'Employee Name',
      'Employee Department',
      'Employee Designation',
      'Allocation Date',
      'Expected Return Date',
      'Return Date',
      'Condition',
      'Voucher',
      'Notes',
      'Time of Addition'
    ];

    const csvContent = [
      headers.join(','),
      ...dataToExport.map(asset => [
        asset.oracle_number || '',
        asset.asset_type || '',
        asset.asset_model || '',
        asset.serial_number || '',
        asset.employee_name || '',
        asset.employee_department || '',
        asset.employee_designation || '',
        asset.allocation_date || '',
        asset.expected_return_date || '',
        asset.return_date || '',
        asset.condition || '',
        asset.voucher ? 'Yes' : 'No',
        asset.notes || '',
        asset.timestamp || ''
      ].map(field => `"${field}"`).join(','))
    ].join('\n');

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `damaged_assets_${exportFilteredOnly ? 'filtered' : 'all'}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.oracle_number) {
      newErrors.oracle_number = "Oracle Number is required";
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

      await axios.post("http://localhost:5000/api/returns", formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setSuccessMessage("Asset returned successfully!");
      setFormData({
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
      
      // Refresh oracle numbers and returns
      fetchAssignedOracleNumbers();
      fetchReturns();
      // Ensure all relevant UI updates after buyback
      if (window.fetchAssignments) window.fetchAssignments();
      if (window.fetchAssets) window.fetchAssets();
      // Also refresh reports if available
      if (window.fetchReports) window.fetchReports();
    } catch (error) {
      console.error("Failed to submit return", error);
      setErrors({ submit: "Failed to submit return. Please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="return-wrapper">
      <div className="cards-row">
        {/* Return Asset Summary Card */}
        <div className="return-card return-assets-card" onClick={() => setShowModal(true)} style={{ cursor: 'pointer' }}>
          <div className="icon-square blue">
            <FaArrowLeft size={30} />
          </div>
          <h3>Returned Assets</h3>
          <p>{returnedAssets.length}</p>
        </div>

        {/* Buyback Asset Summary Card */}
        <div className="return-card buyback-assets-card" onClick={() => setShowBuybackModal(true)} style={{ cursor: 'pointer' }}>
          <div className="icon-square teal">
            <FaShoppingCart size={30} />
          </div>
          <h3>Buyback Assets</h3>
          <p>{buybackAssets.length}</p>
        </div>

        {/* Damaged Asset Summary Card */}
        <div className="return-card damaged-assets-card" onClick={() => setShowDamagedModal(true)} style={{ cursor: 'pointer' }}>
          <div className="icon-square red">
            <FaExclamationTriangle size={30} />
          </div>
          <h3>Damaged Assets</h3>
          <p>{damagedAssets.length}</p>
        </div>
      </div>

      {/* Return Form */}
      <div className="return-form-container">
        <h2>Return Asset Form</h2>
        
        {successMessage && (
          <div className="success-message">
            {successMessage}
          </div>
        )}
        
        {errors.submit && (
          <div className="error-message">
            {errors.submit}
          </div>
        )}

        <form onSubmit={handleSubmit} className="return-form">
          {/* Oracle Number with Autocomplete */}
          <div className="form-group">
            <label htmlFor="oracle_number">Oracle Number *</label>
            <input
              type="text"
              id="oracle_number"
              name="oracle_number"
              value={formData.oracle_number}
              onChange={handleOracleNumberChange}
              list="oracleNumbers"
              className={errors.oracle_number ? 'error' : ''}
              placeholder="Enter Oracle Number"
            />
            <datalist id="oracleNumbers">
              {oracleNumbers.map((number) => (
                <option key={number} value={number} />
              ))}
            </datalist>
            {errors.oracle_number && <span className="error-text">{errors.oracle_number}</span>}
          </div>

          {/* Autofill Fields (Read-only) */}
          <div className="form-row">
            <div className="form-group">
              <label>Asset Type</label>
              <input
                type="text"
                value={formData.asset_type}
                readOnly
                className="read-only"
              />
            </div>
            <div className="form-group">
              <label>Asset Model</label>
              <input
                type="text"
                value={formData.asset_model}
                readOnly
                className="read-only"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Employee Name</label>
              <input
                type="text"
                value={formData.employee_name}
                readOnly
                className="read-only"
              />
            </div>
            <div className="form-group">
              <label>Employee Department</label>
              <input
                type="text"
                value={formData.employee_department}
                readOnly
                className="read-only"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Employee Designation</label>
              <input
                type="text"
                value={formData.employee_designation}
                readOnly
                className="read-only"
              />
            </div>
            <div className="form-group">
              <label>Allocation Date</label>
              <input
                type="text"
                value={formData.allocation_date}
                readOnly
                className="read-only"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Expected Return Date</label>
              <input
                type="text"
                value={formData.expected_return_date}
                readOnly
                className="read-only"
              />
            </div>
            <div className="form-group">
              <label htmlFor="return_date">Return Date *</label>
              <input
                type="date"
                id="return_date"
                name="return_date"
                value={formData.return_date}
                onChange={handleInputChange}
                className={errors.return_date ? 'error' : ''}
              />
              {errors.return_date && <span className="error-text">{errors.return_date}</span>}
            </div>
          </div>

          {/* Condition on Return */}
          <div className="form-group">
            <label htmlFor="condition">Condition on Return</label>
            <select
              id="condition"
              name="condition"
              value={formData.condition}
              onChange={handleInputChange}
            >
              <option value="">Select Condition</option>
              <option value="Good">Good</option>
              <option value="Minor Damage">Minor Damage</option>
              <option value="Major Damage">Major Damage</option>
            </select>
          </div>

          {/* Return Option */}
          <div className="form-group">
            <label>Return Option *</label>
            <div className="radio-group">
              <label>
                <input
                  type="radio"
                  name="return_option"
                  value="returned_to_inventory"
                  checked={formData.return_option === "returned_to_inventory"}
                  onChange={handleInputChange}
                />
                Returned to Inventory
              </label>
              <label>
                <input
                  type="radio"
                  name="return_option"
                  value="employee_buyback"
                  checked={formData.return_option === "employee_buyback"}
                  onChange={handleInputChange}
                />
                Employee Buyback
              </label>
              <label>
                <input
                  type="radio"
                  name="return_option"
                  value="marked_as_damaged"
                  checked={formData.return_option === "marked_as_damaged"}
                  onChange={handleInputChange}
                />
                Marked as Damaged
              </label>
            </div>
            {errors.return_option && <span className="error-text">{errors.return_option}</span>}
          </div>

          {/* Attach Voucher */}
          <div className="form-group">
            <label htmlFor="voucher">Attach Voucher (Optional)</label>
            <input
              type="file"
              id="voucher"
              name="voucher"
              onChange={handleInputChange}
              accept=".pdf,.jpg,.jpeg,.png"
            />
          </div>

          {/* Comments */}
          <div className="form-group">
            <label htmlFor="comments">Comments (Optional)</label>
            <textarea
              id="comments"
              name="comments"
              value={formData.comments}
              onChange={handleInputChange}
              placeholder="e.g., Screen cracked, Expired warranty"
              rows="3"
            />
          </div>

          <button 
            type="submit" 
            className="submit-btn"
            disabled={submitting}
          >
            {submitting ? "Submitting..." : "Submit Return"}
          </button>
        </form>
      </div>



      {/* Modal */}
      {showModal && (
        <div className="all-assets-modal-overlay" onClick={() => setShowModal(false)}>
          <div className="all-assets-modal-content" onClick={e => e.stopPropagation()}>
            <div className="all-assets-modal-header">
              <h2>Returned Assets</h2>
              <button className="all-assets-modal-close" onClick={() => setShowModal(false)}>&times;</button>
            </div>

            <div className="all-assets-modal-filters">
              <div className="filter-row">
                <input
                  type="text"
                  placeholder="Search by Oracle number, asset type, model, employee name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="search-input"
                />
              </div>

              <div className="filter-row">
                <select
                  value={conditionFilter}
                  onChange={(e) => setConditionFilter(e.target.value)}
                  className="filter-select"
                >
                  <option value="All">All Conditions</option>
                  <option value="Good">Good</option>
                  <option value="Minor Damage">Minor Damage</option>
                  <option value="Major Damage">Major Damage</option>
                </select>

                <div className="date-filter-group">
                  <label>Return Date:</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="date-input"
                  />
                  <span>to</span>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="date-input"
                  />
                </div>
              </div>
            </div>

            <div className="all-assets-table-container">
              {filteredAssets.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '2rem' }}>No assets to display</p>
              ) : (
                <table className="all-assets-detailed-table">
                  <thead>
                    <tr>
                      <th>Oracle Number</th>
                      <th>Asset Type</th>
                      <th>Asset Model</th>
                      <th>Serial Number</th>
                      <th>Employee Name</th>
                      <th>Department</th>
                      <th>Designation</th>
                      <th>Allocation Date</th>
                      <th>Expected Return Date</th>
                      <th>Return Date</th>
                      <th>Condition</th>
                      <th>Voucher</th>
                      <th>Notes</th>
                      <th>Time of Addition</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAssets.map(asset => (
                      <tr key={asset.id}>
                        <td>{asset.oracle_number || 'N/A'}</td>
                        <td>{asset.asset_type || 'N/A'}</td>
                        <td>{asset.asset_model || 'N/A'}</td>
                        <td>{asset.serial_number || 'N/A'}</td>
                        <td>{asset.employee_name || 'N/A'}</td>
                        <td>{asset.employee_department || 'N/A'}</td>
                        <td>{asset.employee_designation || 'N/A'}</td>
                        <td>{formatDate(asset.allocation_date)}</td>
                        <td>{formatDate(asset.expected_return_date)}</td>
                        <td>{formatDate(asset.return_date)}</td>
                        <td>{asset.condition || 'N/A'}</td>
                        <td>{asset.voucher ? 'Yes' : 'No'}</td>
                        <td>{asset.notes || 'N/A'}</td>
                        <td>{formatDateTime(asset.timestamp)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="export-buttons-below">
              <button onClick={() => handleExport(false)} className="export-btn">
                Download All
              </button>
              <button onClick={() => handleExport(true)} className="export-btn">
                Download Filtered
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Buyback Modal */}
      {showBuybackModal && (
        <div className="all-assets-modal-overlay" onClick={() => setShowBuybackModal(false)}>
          <div className="all-assets-modal-content" onClick={e => e.stopPropagation()}>
            <div className="all-assets-modal-header">
              <h2>Buyback Assets</h2>
              <button className="all-assets-modal-close" onClick={() => setShowBuybackModal(false)}>&times;</button>
            </div>

            <div className="all-assets-modal-filters">
              <div className="filter-row">
                <input
                  type="text"
                  placeholder="Search by Oracle number, asset type, model, employee name..."
                  value={buybackSearchTerm}
                  onChange={(e) => setBuybackSearchTerm(e.target.value)}
                  className="search-input"
                />
              </div>

              <div className="filter-row">
                <div className="date-filter-group">
                  <label>Return Date:</label>
                  <input
                    type="date"
                    value={buybackStartDate}
                    onChange={(e) => setBuybackStartDate(e.target.value)}
                    className="date-input"
                  />
                  <span>to</span>
                  <input
                    type="date"
                    value={buybackEndDate}
                    onChange={(e) => setBuybackEndDate(e.target.value)}
                    className="date-input"
                  />
                </div>
              </div>
            </div>

            <div className="all-assets-table-container">
              {filteredBuybackAssets.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '2rem' }}>No assets to display</p>
              ) : (
                <table className="all-assets-detailed-table">
                  <thead>
                    <tr>
                      <th>Oracle Number</th>
                      <th>Asset Type</th>
                      <th>Asset Model</th>
                      <th>Serial Number</th>
                      <th>Employee Name</th>
                      <th>Department</th>
                      <th>Designation</th>
                      <th>Allocation Date</th>
                      <th>Expected Return Date</th>
                      <th>Return Date</th>
                      <th>Condition</th>
                      <th>Voucher</th>
                      <th>Notes</th>
                      <th>Time of Addition</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBuybackAssets.map(asset => (
                      <tr key={asset.id}>
                        <td>{asset.oracle_number || 'N/A'}</td>
                        <td>{asset.asset_type || 'N/A'}</td>
                        <td>{asset.asset_model || 'N/A'}</td>
                        <td>{asset.serial_number || 'N/A'}</td>
                        <td>{asset.employee_name || 'N/A'}</td>
                        <td>{asset.employee_department || 'N/A'}</td>
                        <td>{asset.employee_designation || 'N/A'}</td>
                        <td>{formatDate(asset.allocation_date)}</td>
                        <td>{formatDate(asset.expected_return_date)}</td>
                        <td>{formatDate(asset.return_date)}</td>
                        <td>{"buyback"}</td>
                        <td>{asset.voucher ? 'Yes' : 'No'}</td>
                        <td>{asset.notes || 'N/A'}</td>
                        <td>{formatDateTime(asset.timestamp)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="export-buttons-below">
              <button onClick={() => handleBuybackExport(false)} className="export-btn">
                Download All
              </button>
              <button onClick={() => handleBuybackExport(true)} className="export-btn">
                Download Filtered
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Damaged Modal */}
      {showDamagedModal && (
        <div className="all-assets-modal-overlay" onClick={() => setShowDamagedModal(false)}>
          <div className="all-assets-modal-content" onClick={e => e.stopPropagation()}>
            <div className="all-assets-modal-header">
              <h2>Damaged Assets</h2>
              <button className="all-assets-modal-close" onClick={() => setShowDamagedModal(false)}>&times;</button>
            </div>

            <div className="all-assets-modal-filters">
              <div className="filter-row">
                <input
                  type="text"
                  placeholder="Search by Oracle number, asset type, model, employee name..."
                  value={damagedSearchTerm}
                  onChange={(e) => setDamagedSearchTerm(e.target.value)}
                  className="search-input"
                />
              </div>

              <div className="filter-row">
                <div className="date-filter-group">
                  <label>Return Date:</label>
                  <input
                    type="date"
                    value={damagedStartDate}
                    onChange={(e) => setDamagedStartDate(e.target.value)}
                    className="date-input"
                  />
                  <span>to</span>
                  <input
                    type="date"
                    value={damagedEndDate}
                    onChange={(e) => setDamagedEndDate(e.target.value)}
                    className="date-input"
                  />
                </div>
              </div>
            </div>

            <div className="all-assets-table-container">
              {filteredDamagedAssets.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '2rem' }}>No assets to display</p>
              ) : (
                <table className="all-assets-detailed-table">
                  <thead>
                    <tr>
                      <th>Oracle Number</th>
                      <th>Asset Type</th>
                      <th>Asset Model</th>
                      <th>Serial Number</th>
                      <th>Employee Name</th>
                      <th>Department</th>
                      <th>Designation</th>
                      <th>Allocation Date</th>
                      <th>Expected Return Date</th>
                      <th>Return Date</th>
                      <th>Condition</th>
                      <th>Voucher</th>
                      <th>Notes</th>
                      <th>Time of Addition</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDamagedAssets.map(asset => (
                      <tr key={asset.id}>
                        <td>{asset.oracle_number || 'N/A'}</td>
                        <td>{asset.asset_type || 'N/A'}</td>
                        <td>{asset.asset_model || 'N/A'}</td>
                        <td>{asset.serial_number || 'N/A'}</td>
                        <td>{asset.employee_name || 'N/A'}</td>
                        <td>{asset.employee_department || 'N/A'}</td>
                        <td>{asset.employee_designation || 'N/A'}</td>
                        <td>{formatDate(asset.allocation_date)}</td>
                        <td>{formatDate(asset.expected_return_date)}</td>
                        <td>{formatDate(asset.return_date)}</td>
                        <td>{asset.condition || 'N/A'}</td>
                        <td>{asset.voucher ? 'Yes' : 'No'}</td>
                        <td>{asset.notes || 'N/A'}</td>
                        <td>{formatDateTime(asset.timestamp)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="export-buttons-below">
              <button onClick={() => handleDamagedExport(false)} className="export-btn">
                Download All
              </button>
              <button onClick={() => handleDamagedExport(true)} className="export-btn">
                Download Filtered
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ReturnPage;
