import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './ViewAllAssignmentsModal.css';
import { calculateTimeCovered } from '../../utils/dateFormatter';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const ViewAllAssignmentsModal = ({ isOpen, onClose }) => {
  const [allAssignments, setAllAssignments] = useState([]);
  const [filteredAssignments, setFilteredAssignments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('assignmentDate');
  const [sortOrder, setSortOrder] = useState('desc');

  useEffect(() => {
    if (isOpen) {
      fetchAllAssignments();
    }
  }, [isOpen]);

  useEffect(() => {
    applyFilters();
  }, [allAssignments, searchTerm, filterType, filterStatus, sortBy, sortOrder]);

  const fetchAllAssignments = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/assignments/all`);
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
        .map(assignment => ({
          id: assignment.id,
          oracleNumber: assignment.oracle_number,
          serialNumber: assignment.serial_number || '-',
          deviceName: assignment.device_name || 'N/A',
          type: assignment.asset_type || 'N/A',
          employeeName: assignment.employee_name,
          designation: assignment.designation || '',
          department: assignment.department || '',
          assignmentDate: assignment.assignment_date || '',
          expectedReturnDate: assignment.expected_return_date || '',
          actualReturnDate: assignment.actual_return_date || '-',
          status: assignment.status || 'assigned',
          status: assignment.status === 'under repair' ? 'Under Repair' : 'Assigned',
          timestamp: assignment.timestamp || '',
          notes: assignment.notes || '-',
          allocationVoucher: assignment.allocation_voucher_path ? 
            assignment.allocation_voucher_path.split(/[/\\]/).pop() : 'No Voucher',
          remainingTime: assignment.expected_return_date
            ? Math.ceil((new Date(assignment.expected_return_date) - new Date()) / (1000 * 60 * 60 * 24))
            : 0
        }));
      setAllAssignments(formattedAssignments);
    } catch (err) {
      console.error('Failed to fetch all assignments:', err);
    }
    setLoading(false);
  };

  const applyFilters = () => {
    let filtered = [...allAssignments];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(assignment =>
        assignment.employeeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        assignment.oracleNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        assignment.serialNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        assignment.deviceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        assignment.department.toLowerCase().includes(searchTerm.toLowerCase()) ||
        assignment.designation.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Type filter
    if (filterType !== 'all') {
      filtered = filtered.filter(assignment => assignment.type === filterType);
    }

    // Status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter(assignment => assignment.status === filterStatus);
    }

    // Sort
    filtered.sort((a, b) => {
      let aVal, bVal;
      
      switch (sortBy) {
        case 'assignmentDate':
          aVal = new Date(a.assignmentDate);
          bVal = new Date(b.assignmentDate);
          break;
        case 'employeeName':
          aVal = a.employeeName.toLowerCase();
          bVal = b.employeeName.toLowerCase();
          break;
        case 'serialNumber':
          aVal = a.serialNumber.toLowerCase();
          bVal = b.serialNumber.toLowerCase();
          break;
        case 'type':
          aVal = a.type.toLowerCase();
          bVal = b.type.toLowerCase();
          break;
        default:
          aVal = new Date(a.timestamp);
          bVal = new Date(b.timestamp);
      }

      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

    setFilteredAssignments(filtered);
  };

  const handleDownload = () => {
    const csvContent = [
      ['Oracle Number', 'Serial Number', 'Device Name', 'Type', 'Employee Name', 'Designation', 
                    'Department', 'Assignment Date', 'Expected Return Date', 'Time Covered',
                    'Status', 'Allocation Voucher', 'Notes'],
      ...filteredAssignments.map(assignment => [
        assignment.oracleNumber,
        assignment.serialNumber,
        assignment.deviceName,
        assignment.type,
        assignment.employeeName,
        assignment.designation,
        assignment.department,
        assignment.assignmentDate,
        assignment.expectedReturnDate,
        calculateTimeCovered(assignment.assignmentDate, assignment.expectedReturnDate),
        assignment.status,
        assignment.allocationVoucher,
        assignment.notes
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `asset_assignments_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'assigned': return '#007bff';
      case 'returned': return '#28a745';
      case 'overdue': return '#dc3545';
      default: return '#6c757d';
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>All Asset Assignments</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <div className="modal-filters">
          <div className="filter-group">
            <input
              type="text"
              placeholder="Search by employee, serial, device..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>
          
          <div className="filter-group">
            <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
              <option value="all">All Types</option>
              {[...new Set(allAssignments.map(a => a.type))].map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
              <option value="all">All Status</option>
              <option value="assigned">Assigned</option>
              <option value="returned">Returned</option>
              <option value="overdue">Overdue</option>
            </select>
          </div>

          <div className="filter-group">
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="assignmentDate">Assignment Date</option>
              <option value="employeeName">Employee Name</option>
              <option value="serialNumber">Serial Number</option>
              <option value="type">Asset Type</option>
            </select>
          </div>

          <div className="filter-group">
            <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
              <option value="desc">Newest First</option>
              <option value="asc">Oldest First</option>
            </select>
          </div>

          <button className="download-btn" onClick={handleDownload}>
            📥 Download CSV
          </button>
        </div>

        <div className="modal-body">
          {loading ? (
            <div className="loading">Loading assignments...</div>
          ) : (
            <div className="table-container">
              <table className="modal-table">
                <thead>
                  <tr>
                    <th>Oracle Asset Number</th>
                    <th>Serial Number</th>
                    <th>Device Name</th>
                    <th>Type</th>
                    <th>Employee Name</th>
                    <th>Designation</th>
                    <th>Department</th>
                    <th>Assignment Date</th>
                    <th>Expected Return</th>
                    <th>Time Covered</th>
                    <th>Status</th>
                    <th>Allocation Voucher</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssignments.map((assignment) => (
                    <tr key={assignment.id}>
                      <td>{assignment.oracleNumber}</td>
                      <td>{assignment.serialNumber}</td>
                      <td>{assignment.deviceName}</td>
                      <td>{assignment.type}</td>
                      <td>{assignment.employeeName}</td>
                      <td>{assignment.designation}</td>
                      <td>{assignment.department}</td>
                      <td>{assignment.assignmentDate}</td>
                      <td>{assignment.expectedReturnDate}</td>
                      <td>{calculateTimeCovered(assignment.assignmentDate, assignment.expectedReturnDate)}</td>
                      <td>
                        <span 
                          className="status-badge" 
                          style={{ backgroundColor: getStatusColor(assignment.status) }}
                        >
                          {assignment.status}
                        </span>
                      </td>
                      <td>{assignment.allocationVoucher}</td>
                      <td>{assignment.notes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredAssignments.length === 0 && (
                <div className="no-results">No assignments found matching your criteria.</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ViewAllAssignmentsModal;
