import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import './Assignments.css';
import ViewAllAssignmentsModal from '../components/Assignments/ViewAllAssignmentsModal';
import DepartmentDropdown from '../components/Assignments/DepartmentDropdown';
import DesignationDropdown from '../components/Assignments/DesignationDropdown';
import VoucherPreviewModal from '../components/VoucherPreviewModal';
import { calculateTimeCovered } from '../utils/dateFormatter';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const Assignments = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [assets, setAssets] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [assignedCount, setAssignedCount] = useState(0);

  // Form state
  const [form, setForm] = useState({
    employeeName: '',
    designation: '',
    department: '',
    assetType: '',
    oracleNumber: '',
    assignmentDate: '',
    expectedReturnDate: '',
    notes: '',
    allocationVoucher: null
  });

  const [editingId, setEditingId] = useState(null);
  const [oracleNumberSearch, setOracleNumberSearch] = useState('');
  const [filteredOracleNumbers, setFilteredOracleNumbers] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [voucherModal, setVoucherModal] = useState({ isOpen: false, path: '', filename: '' });

  // Fetch assets and assignments
  useEffect(() => {
    fetchAssets();
    fetchAssignments();
    fetchAssignedCount();
  }, []);

  // Handle navigation state to automatically open modal
  useEffect(() => {
    // Check if we have navigation state with showAllAssignments flag
    // eslint-disable-next-line no-restricted-globals
    const navigationState = location.state;
    if (navigationState?.showAllAssignments) {
      setIsModalOpen(true);
      // Clear the state to prevent reopening on refresh
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  const fetchAssignments = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/api/assignments`);
      const formattedAssignments = res.data
        .filter(assignment => {
          // Only show assets currently assigned or under repair but still assigned
          const status = String(assignment.status).trim().toLowerCase();
          const assetStatus = assignment.asset_status ? String(assignment.asset_status).trim().toLowerCase() : '';
          const isAssigned = status === 'assigned';
          const isUnderRepair = status === 'under repair';
          const hasEmployee = assignment.employee_name && assignment.employee_name.trim() !== '';
          // Exclude returned, buyback, damaged, or asset status buyback
          const isReturned = status === 'returned' || status === 'buyback' || status === 'damaged' || status === 'used' || assetStatus === 'buyback';
          return (isAssigned || (isUnderRepair && hasEmployee)) && !isReturned;
        })
        .map(assignment => {
          const voucherPath = assignment.allocation_voucher_path || '';
          // Handle both forward and backward slashes for Windows/Unix paths
          const voucherFilename = voucherPath ?
            voucherPath.split(/[/\\]/).pop() : '';
          return {
            id: assignment.id,
            oracleNumber: assignment.oracle_number,
            deviceName: assignment.device_name || 'N/A',
            type: assignment.asset_type || 'N/A',
            employeeName: assignment.employee_name,
            designation: assignment.designation || '',
            department: assignment.department || '',
            assignmentDate: assignment.assignment_date || '',
            expectedReturnDate: assignment.expected_return_date || '',
            status: assignment.status === 'under repair' ? 'Under Repair' : 'Assigned',
            timestamp: assignment.timestamp || '',
            allocationVoucher: voucherFilename,
            allocationVoucherPath: voucherPath,
            remainingTime: assignment.expected_return_date
              ? Math.ceil((new Date(assignment.expected_return_date) - new Date()) / (1000 * 60 * 60 * 24))
              : 0
          };
        });
      setAssignments(formattedAssignments);
    } catch (err) {
      setError('Failed to fetch assignments.');
      console.error(err);
    }
    setLoading(false);
  };

  // Expose fetchAssignments globally for cross-page refreshes
  window.fetchAssignments = fetchAssignments;

  const fetchAssignedCount = async () => {
    try {
      const res = await axios.get(`${API_URL}/api/assignments/count`);
      setAssignedCount(res.data.assigned_count || 0);
    } catch (err) {
      console.error('Failed to fetch assigned count:', err);
    }
  };

  const fetchAssets = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/api/assets`);
      setAssets(res.data);
    } catch (err) {
      setError('Failed to fetch assets.');
      console.error(err);
    }
    setLoading(false);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: value
    }));

    // When asset type changes, clear oracle number and update filtered list
    if (name === 'assetType') {
      setOracleNumberSearch('');
      setForm(prev => ({ ...prev, oracleNumber: '' }));
      const newAssets = getNewOracleNumbers();
      setFilteredOracleNumbers(newAssets);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('oracle_number', form.oracleNumber);
      formData.append('employee_name', form.employeeName);
      formData.append('designation', form.designation);
      formData.append('department', form.department);
      formData.append('assignment_date', form.assignmentDate);
      formData.append('expected_return_date', form.expectedReturnDate);
      formData.append('notes', form.notes);

      if (form.allocationVoucher) {
        formData.append('allocation_voucher', form.allocationVoucher);
      }

      if (editingId) {
        await axios.put(`${API_URL}/api/assignments/${editingId}`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
      } else {
        await axios.post(`${API_URL}/api/assignments`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
      }

      // Reset form
      setForm({
        employeeName: '',
        designation: '',
        department: '',
        assetType: '',
        oracleNumber: '',
        assignmentDate: '',
        expectedReturnDate: '',
        notes: '',
        allocationVoucher: null
      });
      setEditingId(null);

      // Refresh assignments
      await fetchAssignments();
    } catch (err) {
      if (err.response && err.response.data && err.response.data.error) {
        setError(`Failed to add assignment: ${err.response.data.error}`);
      } else {
        setError('Failed to save assignment.');
      }
      console.error(err);
    }
    setLoading(false);
  };

  const assetTypes = [...new Set(assets.map(asset => asset.device_type || asset.type).filter(type => type))];

  const getNewOracleNumbers = () => {
    // Get all assigned oracle numbers from current assignments
    const assignedOracleNumbers = new Set(assignments.map(a => a.oracleNumber));
    // Allow assets with status 'new' or 'used' to be assigned
    return assets
      .filter(asset => {
        const isAssignable = asset.status === 'new' || asset.status === 'used' || !asset.status;
        const matchesType = form.assetType ? asset.device_type === form.assetType : true;
        const isNotAssigned = !assignedOracleNumbers.has(asset.oracle_number);
        return isAssignable && matchesType && isNotAssigned && asset.oracle_number;
      })
      .map(asset => ({
        oracle_number: asset.oracle_number,
        device_name: asset.device_name || '',
        brand_name: asset.brand_name || '',
        model_name: asset.model_name || ''
      }))
      .filter(on => on.oracle_number);
  };

  const handleOracleNumberSearch = (searchTerm) => {
    setOracleNumberSearch(searchTerm);
    const newAssets = getNewOracleNumbers();
    const filtered = newAssets.filter(on =>
      on.oracle_number.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredOracleNumbers(filtered);
  };

  const handleOracleNumberSelect = (oracleNumber) => {
    setForm(prev => ({ ...prev, oracleNumber }));
    setOracleNumberSearch(oracleNumber);
    setFilteredOracleNumbers([]);

    // Auto-fill asset type
    const asset = assets.find(a => a.oracle_number === oracleNumber);
    if (asset) {
      setForm(prev => ({ ...prev, assetType: asset.device_type || '' }));
    }
  };

  const getRemainingTimeClass = (days) => {
    if (days < 0) return 'overdue';
    if (days <= 7) return 'due-soon';
    return '';
  };

  return (
    <div className="assignments-page">
      <div className="assignments-header">
        <h2>Assign assets</h2>
      </div>
      {/* Assign Asset Form */}
      <div className="assignment-form-container">
        {error && <div className="error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="employeeName">Employee Name</label>
              <input
                type="text"
                id="employeeName"
                name="employeeName"
                value={form.employeeName}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="designation">Designation</label>
              <DesignationDropdown
                value={form.designation}
                onChange={(value) => setForm(prev => ({ ...prev, designation: value }))}
                placeholder="Select Designation"
              />
            </div>
            <div className="form-group">
              <label htmlFor="department">Department</label>
              <DepartmentDropdown
                value={form.department}
                onChange={(value) => setForm(prev => ({ ...prev, department: value }))}
                placeholder="Select Department"
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="assetType">Select Asset Type</label>
              <select
                id="assetType"
                name="assetType"
                value={form.assetType}
                onChange={handleChange}
                required
              >
                <option value="">Select Type</option>
                {assetTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="oracleNumber">Oracle Asset Number</label>
              <div className="oracle-number-search-container">
                <input
                  type="text"
                  id="oracleNumber"
                  name="oracleNumber"
                  value={oracleNumberSearch}
                  onChange={(e) => handleOracleNumberSearch(e.target.value)}
                  onFocus={() => {
                    const newAssets = getNewOracleNumbers();
                    setFilteredOracleNumbers(newAssets);
                  }}
                  onBlur={(e) => {
                    // Only close if clicking outside the dropdown
                    if (!e.relatedTarget?.classList.contains('oracle-number-option')) {
                      setTimeout(() => setFilteredOracleNumbers([]), 150);
                    }
                  }}
                  required
                  placeholder={form.assetType ? `Search ${form.assetType} oracle numbers...` : "Select asset type first..."}
                  className="oracle-number-search"
                  disabled={!form.assetType}
                />
                {filteredOracleNumbers.length > 0 && (
                  <div className="oracle-number-dropdown">
                    {filteredOracleNumbers.length === 0 && form.assetType && (
                      <div className="oracle-number-option disabled">
                        No unassigned {form.assetType} assets new
                      </div>
                    )}
                    {filteredOracleNumbers.map(on => (
                      <div
                        key={on.oracle_number}
                        className="oracle-number-option"
                        onClick={() => handleOracleNumberSelect(on.oracle_number)}
                        tabIndex="0"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleOracleNumberSelect(on.oracle_number);
                          }
                        }}
                      >
                        {on.oracle_number} - {on.device_name} ({on.brand_name})
                      </div>
                    ))}
                  </div>
                )}
                {form.assetType && filteredOracleNumbers.length === 0 && oracleNumberSearch && (
                  <div className="oracle-number-dropdown">
                    <div className="oracle-number-option disabled">
                      No matching oracle numbers found
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="assignmentDate">Allocation Date</label>
              <input
                type="date"
                id="assignmentDate"
                name="assignmentDate"
                value={form.assignmentDate}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="expectedReturnDate">Return Date</label>
              <input
                type="date"
                id="expectedReturnDate"
                name="expectedReturnDate"
                value={form.expectedReturnDate}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="allocationVoucher">Allocation Voucher (Picture/PDF)</label>
            <input
              type="file"
              id="allocationVoucher"
              name="allocationVoucher"
              accept="image/*,application/pdf"
              onChange={(e) => {
                const file = e.target.files[0];
                if (file) {
                  setForm(prev => ({ ...prev, allocationVoucher: file }));
                }
              }}
              className="file-input"
            />
            {form.allocationVoucher && (
              <div className="file-preview">
                <span>{form.allocationVoucher.name}</span>
                <button
                  type="button"
                  className="remove-file-btn"
                  onClick={() => setForm(prev => ({ ...prev, allocationVoucher: null }))}
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="notes">Comments (if any)</label>
            <textarea
              id="notes"
              name="notes"
              value={form.notes}
              onChange={handleChange}
              rows="3"
            />
          </div>
          <button
            type="submit"
            className="assign-btn"
            disabled={loading}
          >
            {loading ? 'Saving...' : editingId ? 'Update Assignment' : 'Assign Asset'}
          </button>
        </form>
      </div>
      {/* Current Assignments Table */}
      <div className="assignments-table-container">
        <h3>Current Assignments</h3>
        {loading && <div className="spinner">Loading...</div>}
        {error && <div className="error">{error}</div>}
        <table className="assignments-table">
          <thead>
            <tr>
              <th>Oracle asset Number</th>
              <th>Type</th>
              <th>Device Name</th>
              <th>Employee Name</th>
              <th>Designation</th>
              <th>Department</th>
              <th>Assignment Date</th>
              <th>Return Date</th>
              <th>Status</th>
              <th>Time Covered</th>
              <th>Allocation Voucher</th>
            </tr>
          </thead>
          <tbody>
            {assignments.length === 0 ? (
              <tr>
                <td colSpan="11" className="no-assignments">No assignments found.</td>
              </tr>
            ) : (
              assignments.map(assignment => (
                <tr key={assignment.oracleNumber}>
                  <td>{assignment.oracleNumber}</td>
                  <td>{assignment.type}</td>
                  <td>{assignment.deviceName}</td>
                  <td>{assignment.employeeName}</td>
                  <td>{assignment.designation}</td>
                  <td>{assignment.department}</td>
                  <td>{assignment.assignmentDate}</td>
                  <td>{assignment.expectedReturnDate}</td>
                  <td>{assignment.status}</td>
                  <td>{calculateTimeCovered(assignment.assignmentDate, assignment.expectedReturnDate)}</td>
                  <td>
                    {assignment.allocationVoucher ? (
                      <button
                        className="voucher-link-button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setVoucherModal({
                            isOpen: true,
                            path: assignment.allocationVoucherPath,
                            filename: assignment.allocationVoucher
                          });
                        }}
                      >
                        {assignment.allocationVoucher}
                      </button>
                    ) : (
                      'No Voucher'
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {/* View All Button */}
      <div style={{ marginTop: '20px', textAlign: 'center' }}>
        <button
          className="assign-btn"
          onClick={() => setIsModalOpen(true)}
          style={{ maxWidth: '200px' }}
        >
          View All
        </button>
        <div style={{ marginTop: '10px', fontWeight: 'bold' }}>
          Assigned Assets Count: {assignedCount}
        </div>
      </div>

      {/* View All Assignments Modal */}
      <ViewAllAssignmentsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />

      {/* Voucher Preview Modal */}
      {voucherModal.isOpen && (
        <VoucherPreviewModal
          voucherPath={voucherModal.path}
          voucherFilename={voucherModal.filename}
          onClose={() => setVoucherModal({ isOpen: false, path: '', filename: '' })}
        />
      )}
    </div>
  );
};

export default Assignments;
