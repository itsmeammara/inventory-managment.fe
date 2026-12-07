import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axiosClient from '../api/axiosClient';
import ViewAllAssignmentsModal from '../components/Assignments/ViewAllAssignmentsModal';
import DepartmentDropdown from '../components/Assignments/DepartmentDropdown';
import DesignationDropdown from '../components/Assignments/DesignationDropdown';
import VoucherPreviewModal from '../components/VoucherPreviewModal';
import { API_URL } from '../config';
import {
  FaUserCheck,

  FaPlus,
  FaEye,
  FaFileAlt,
  FaSpinner,
  FaExclamationTriangle,
  FaClock,
  FaTimes
} from 'react-icons/fa';

// Match Add Asset's category endpoint and its offline fallback.
const DEFAULT_ITEM_TYPES = [
  'Laptop', 'Desktop', 'All-in-One', 'Scanner', 'Printer', 'Screen', 'UPS',
  'Access Point WiFi', 'Switches', 'Server', 'Routers',
  'Firewall', 'Biometric', 'Others'
];

const itemTypeLabel = type => (type === 'Other' || type === 'Others') ? 'Others' : type;
const itemTypeKey = type => (type === 'Others' || type === 'Other') ? 'Other' : type;

const assetOptionLabel = asset => {
  const model = asset.model_name || asset.model || asset.device_name || asset.device_type || 'Asset';
  const serial = asset.serial_number ? `SN: ${asset.serial_number}` : '';
  const oracleNumber = String(asset.oracle_asset_number || asset.oracle_number || '').trim();
  const validOracle = (!/^AUTO[a-f0-9]{32}$/i.test(oracleNumber) && !oracleNumber.startsWith('WB-')) ? `Oracle: ${oracleNumber}` : '';
  const tag = asset.asset_tag ? `Tag: ${asset.asset_tag}` : '';

  const details = [model, serial, validOracle, tag].filter(Boolean).join(' | ');
  return `${details} (ID: ${asset.id})`;
};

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
    assetType: '',
    oracleNumber: '',
    employeeName: '',
    designation: '',
    department: '',
    officeBuilding: 'NEPRA Head Office Islamabad',
    regionalOfficeCity: '',
    floor: 'Ground Floor',
    assignmentDate: '',
    notes: '',
    allocationVoucher: null
  });

  const [editingId, setEditingId] = useState(null);
  const [oracleNumberSearch, setOracleNumberSearch] = useState('');
  const [assetOptionsOpen, setAssetOptionsOpen] = useState(false);
  const [employeeSuggestions, setEmployeeSuggestions] = useState([]);
  const [employeeDropdownOpen, setEmployeeDropdownOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [voucherModal, setVoucherModal] = useState({ isOpen: false, path: '', filename: '' });
  const [assetTypes, setAssetTypes] = useState(DEFAULT_ITEM_TYPES);

  // Fetch functions
  useEffect(() => {
    fetchAssets();
    fetchAssignments();
    fetchItemTypes();
    fetchEmployeeSuggestions();
  }, []);

  // Handle navigation state
  useEffect(() => {
    const navigationState = location.state;
    if (navigationState?.showAllAssignments) {
      setIsModalOpen(true);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  const fetchAssignments = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get(`${API_URL}/api/assignments`);
      setAssignedCount(res.data.filter(assignment => {
        const status = String(assignment.status || '').trim().toLowerCase();
        const assetStatus = String(assignment.asset_status || '').trim().toLowerCase();
        return status === 'assigned' && !['under repair', 'in repair'].includes(assetStatus);
      }).length);
      const formattedAssignments = res.data
        .filter(assignment => {
          const status = String(assignment.status).trim().toLowerCase();
          const assetStatus = assignment.asset_status ? String(assignment.asset_status).trim().toLowerCase() : '';
          const isAssigned = status === 'assigned';
          const isUnderRepair = status === 'under repair' || status === 'in repair';
          const hasEmployee = assignment.employee_name && assignment.employee_name.trim() !== '';
          const isReturned = status === 'returned' || status === 'buyback' || status === 'damaged' || status === 'used' || assetStatus === 'buyback';
          return (isAssigned || (isUnderRepair && hasEmployee)) && !isReturned;
        })
        .map(assignment => {
          const voucherPath = assignment.allocation_voucher_path || '';
          const voucherFilename = voucherPath ? voucherPath.split(/[/\\]/).pop() : '';
          return {
            id: assignment.id,
            oracleNumber: assignment.oracle_number || '',
            assetTag: assignment.asset_tag || '',
            serialNumber: assignment.serial_number || '',
            deviceName: assignment.device_name || 'N/A',
            type: assignment.asset_type || 'N/A',
            employeeName: assignment.employee_name,
            designation: assignment.designation || '',
            department: assignment.department || '',
            officeBuilding: assignment.office_building || '',
            regionalOfficeCity: assignment.regional_office_city || '',
            floor: assignment.floor || '',
            assignmentDate: assignment.assignment_date || '',
            expectedReturnDate: assignment.expected_return_date || '',
            status: ['under repair', 'in repair'].includes(String(assignment.status || '').trim().toLowerCase()) ? 'Under Repair' : 'Assigned',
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

  window.fetchAssignments = fetchAssignments;

  const fetchAssets = async () => {
    setLoading(true);
    try {
      const res = await axiosClient.get(`${API_URL}/api/assets`, { params: { unassigned: 'true' } });
      setAssets(res.data);
    } catch (err) {
      setAssets([]);
      setError('Failed to fetch assets.');
      console.error(err);
    }
    setLoading(false);
  };

  const fetchItemTypes = async () => {
    try {
      const res = await axiosClient.get(`${API_URL}/api/assets/device-types`);
      setAssetTypes(res.data);
    } catch (err) {
      setAssetTypes(DEFAULT_ITEM_TYPES);
      console.error('Failed to fetch item types:', err);
    }
  };

  const fetchEmployeeSuggestions = async () => {
    try {
      const res = await axiosClient.get(`${API_URL}/api/assignments/employees`);
      setEmployeeSuggestions(Array.isArray(res.data?.employees) ? res.data.employees : []);
    } catch (err) {
      console.error('Failed to fetch employee suggestions:', err);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));

    if (name === 'assetType') {
      setOracleNumberSearch('');
      setForm(prev => ({ ...prev, oracleNumber: '' }));
      setAssetOptionsOpen(true);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.assetType) {
      setError('Please select an Item Type.');
      return;
    }
    const isValid = getNewOracleNumbers().some(asset => {
      const key = asset.oracle_number || asset.asset_tag || (asset.id ? `ID:${asset.id}` : '');
      return String(key) === String(form.oracleNumber);
    });
    if (!form.oracleNumber || !isValid) {
      setError('Select an available asset from the list.');
      return;
    }

    const isOthers = form.assetType === 'Others' || form.assetType === 'Other';
    if (isOthers) {
      if (!form.department) {
        setError('Please select a Department.');
        return;
      }
      if (form.officeBuilding === 'Regional Office' && !form.regionalOfficeCity) {
        setError('Please select a Regional Office City.');
        return;
      }
    } else {
      if (!form.employeeName.trim()) {
        setError('Employee Name is required.');
        return;
      }
      if (!form.designation.trim()) {
        setError('Designation is required.');
        return;
      }
      if (!form.department.trim()) {
        setError('Department is required.');
        return;
      }
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('oracle_number', form.oracleNumber);
      formData.append('asset_type', form.assetType);
      formData.append('employee_name', isOthers ? '' : form.employeeName);
      formData.append('designation', isOthers ? '' : form.designation);
      formData.append('department', form.department);
      formData.append('office_building', isOthers ? form.officeBuilding : '');
      formData.append('regional_office_city', (isOthers && form.officeBuilding === 'Regional Office') ? form.regionalOfficeCity : '');
      formData.append('floor', isOthers ? form.floor : '');
      formData.append('assignment_date', form.assignmentDate);
      formData.append('notes', form.notes);

      if (form.allocationVoucher) {
        formData.append('allocation_voucher', form.allocationVoucher);
      }

      if (editingId) {
        await axiosClient.put(`${API_URL}/api/assignments/${editingId}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        await axiosClient.post(`${API_URL}/api/assignments`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }

      // Reset form
      setForm({
        assetType: '',
        oracleNumber: '',
        employeeName: '',
        designation: '',
        department: '',
        officeBuilding: 'NEPRA Head Office Islamabad',
        regionalOfficeCity: '',
        floor: 'Ground Floor',
        assignmentDate: '',
        notes: '',
        allocationVoucher: null
      });
      setEditingId(null);
      setError('');
      setOracleNumberSearch('');
      setAssetOptionsOpen(false);

      await Promise.all([fetchAssignments(), fetchAssets()]);
    } catch (err) {
      if (err.response?.data?.error) {
        setError(`Failed to add assignment: ${err.response.data.error}`);
      } else {
        setError('Failed to save assignment.');
      }
      console.error(err);
    }
    setLoading(false);
  };

  const getNewOracleNumbers = () => {
    if (!form.assetType) return [];
    const assignedOracleNumbers = new Set(assignments.map(a => a.oracleNumber));
    return assets
      .filter(asset => {
        const status = String(asset.status || '').trim().toLowerCase();
        const isAssignable = ['available', 'stock', 'in stock', 'new', 'used'].includes(status);
        const matchesType = itemTypeKey(asset.device_type || asset.item_type || asset.type) === itemTypeKey(form.assetType);
        const currentHolder = String(asset.current_holder || '').trim();
        const hasHolder = currentHolder && currentHolder.toLowerCase() !== 'not assigned';
        const isNotAssigned = !String(asset.assigned_to || '').trim() && !hasHolder &&
          !assignedOracleNumbers.has(asset.oracle_number || asset.oracle_asset_number);
        return isAssignable && matchesType && isNotAssigned;
      })
      .map(asset => ({
        ...asset,
        label: assetOptionLabel(asset)
      }));
  };

  const filteredOracleNumbers = (assetOptionsOpen && (oracleNumberSearch || '').trim().length >= 2) ? getNewOracleNumbers().filter(asset =>
    [asset.label, asset.asset_tag, asset.serial_number, asset.oracle_number, asset.oracle_asset_number, asset.model_name, asset.model, asset.tender_no, asset.reference_type, String(asset.id)]
      .some(value => String(value || '').toLowerCase().includes(oracleNumberSearch.trim().toLowerCase()))
  ) : [];

  const handleOracleNumberSearch = (searchTerm) => {
    setOracleNumberSearch(searchTerm);
    setForm(prev => ({ ...prev, oracleNumber: '' }));
    if (searchTerm.trim().length >= 2) {
      setAssetOptionsOpen(true);
    } else {
      setAssetOptionsOpen(false);
    }
  };

  const handleOracleNumberSelect = (asset) => {
    const key = asset.oracle_number || asset.asset_tag || (asset.id ? `ID:${asset.id}` : '');
    setForm(prev => ({ ...prev, oracleNumber: key }));
    setOracleNumberSearch(asset.label);
    setAssetOptionsOpen(false);
  };

  const getStatusBadge = (status) => {
    if (status === 'Under Repair') {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-700/60 shadow-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shadow-[0_0_6px_#f59e0b] mr-1.5"></span>
          Under Repair
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-300 dark:bg-blue-950/80 dark:text-blue-300 dark:border-blue-700/60 shadow-sm">
        <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_6px_#3b82f6] mr-1.5"></span>
        Assigned
      </span>
    );
  };

  const getRemainingTimeBadge = (days) => {
    if (days < 0) {
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300 dark:bg-rose-950/80 dark:text-rose-300 dark:border-rose-700/60 shadow-sm">
          <FaClock className="mr-1.5 text-rose-500" />
          Overdue
        </span>
      );
    } else if (days <= 7) {
      return (
        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-700/60 shadow-sm">
          <FaClock className="mr-1.5 text-amber-500" />
          {days} days
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-700/60 shadow-sm">
        <FaClock className="mr-1.5 text-emerald-500" />
        {days} days
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-transparent p-4 md:p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/30 text-white">
              <FaUserCheck className="text-xl" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white">Asset Assignments</h1>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Assign assets to employees and track allocations</p>
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900/90 rounded-2xl px-5 py-3 shadow-xl border border-slate-100 dark:border-slate-800 flex items-center space-x-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Assigned Assets</div>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{assignedCount}</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <FaUserCheck className="text-lg" />
            </div>
          </div>
        </div>
      </div>

      {/* Assignment Form */}
      <div className="bg-white dark:bg-slate-900/90 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 p-6 md:p-8 mb-8 relative overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 absolute top-0 left-0"></div>
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-9 h-9 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-emerald-500/30">
            <FaPlus className="text-sm" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">New Assignment</h2>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center">
            <FaExclamationTriangle className="mr-2" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Item Type & Asset Selection (At Very Top) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">
                Item Type <span className="text-red-500">*</span>
              </label>
              <select
                name="assetType"
                value={form.assetType}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200 bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                required
              >
                <option value="" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">Select Item Type</option>
                {assetTypes.map(type => (
                  <option key={type} value={type} className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">{itemTypeLabel(type)}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">
                Select Asset (Oracle / Reference #) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  name="oracleNumber"
                  value={oracleNumberSearch}
                  onChange={(e) => handleOracleNumberSearch(e.target.value)}
                  onFocus={() => {
                    if ((oracleNumberSearch || '').trim().length >= 2) {
                      setAssetOptionsOpen(true);
                    }
                  }}
                  onBlur={() => setTimeout(() => setAssetOptionsOpen(false), 200)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setAssetOptionsOpen(false);
                  }}
                  autoComplete="off"
                  placeholder={form.assetType ? `Type to search ${itemTypeLabel(form.assetType)} assets (min 2 chars)...` : "Select item type first..."}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all duration-200 bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400"
                  disabled={!form.assetType}
                  required
                />

                {filteredOracleNumbers.length > 0 && (
                  <div className="absolute z-50 w-full top-full mt-1.5 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg shadow-xl max-h-64 overflow-auto text-slate-900 dark:text-slate-100">
                    {filteredOracleNumbers.map(on => (
                      <div
                        key={on.id}
                        className="px-4 py-3 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700/80 border-b border-gray-100 dark:border-slate-700 last:border-b-0 transition-colors"
                        onMouseDown={() => handleOracleNumberSelect(on)}
                      >
                        <div className="font-semibold text-gray-900 dark:text-slate-100 flex items-center justify-between">
                          <span>{on.model_name || on.model || on.device_name || on.device_type || 'Asset'}</span>
                          <span className="text-xs bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-300 px-2 py-0.5 rounded font-normal">ID: {on.id}</span>
                        </div>
                        <div className="text-xs text-gray-600 dark:text-slate-400 mt-1 flex flex-wrap gap-2">
                          {on.serial_number && (
                            <span className="bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-mono px-2 py-0.5 rounded border border-blue-100 dark:border-blue-800">
                              SN: {on.serial_number}
                            </span>
                          )}
                          {on.oracle_number && !on.oracle_number.startsWith('WB-') && !/^AUTO[a-f0-9]{32}$/i.test(on.oracle_number) && (
                            <span className="bg-purple-50 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded border border-purple-100 dark:border-purple-800">
                              Oracle: {on.oracle_number}
                            </span>
                          )}
                          {on.asset_tag && (
                            <span className="bg-amber-50 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded border border-amber-100 dark:border-amber-800">
                              Tag: {on.asset_tag}
                            </span>
                          )}
                          {on.vendor_name && (
                            <span className="text-gray-500 dark:text-slate-400 py-0.5">
                              Vendor: {on.vendor_name}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Conditional Assignment Info: Standard vs Others */}
          {!(form.assetType === 'Others' || form.assetType === 'Other') ? (
            /* Standard Items: Employee Name *, Designation *, Department * */
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label htmlFor="employeeName" className="block text-sm font-medium text-gray-700 dark:text-slate-300">
                  Employee Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="employeeName"
                    name="employeeName"
                    value={form.employeeName}
                    onChange={(e) => {
                      handleChange(e);
                      setEmployeeDropdownOpen(e.target.value.trim().length >= 1);
                    }}
                    onFocus={() => {
                      if ((form.employeeName || '').trim().length >= 1) {
                        setEmployeeDropdownOpen(true);
                      }
                    }}
                    onBlur={() => setTimeout(() => setEmployeeDropdownOpen(false), 200)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setEmployeeDropdownOpen(false);
                    }}
                    autoComplete="off"
                    placeholder="Enter employee name"
                    className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 transition-all duration-200"
                    required
                  />
                  {employeeDropdownOpen && (() => {
                    const query = (form.employeeName || '').trim().toLowerCase();
                    const matches = query
                      ? employeeSuggestions.filter(name => name.toLowerCase().includes(query))
                      : [];
                    if (matches.length === 0) return null;
                    return (
                      <div className="absolute z-50 w-full top-full mt-1 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg shadow-xl max-h-60 overflow-auto text-slate-900 dark:text-slate-100">
                        {matches.map((name) => (
                          <div
                            key={name}
                            onMouseDown={() => {
                              setForm(prev => ({ ...prev, employeeName: name }));
                              setEmployeeDropdownOpen(false);
                            }}
                            className="px-4 py-2.5 cursor-pointer hover:bg-emerald-50 dark:hover:bg-slate-700/80 border-b border-gray-100 dark:border-slate-700 last:border-b-0 text-sm font-medium text-gray-900 dark:text-slate-100 transition-colors"
                          >
                            {name}
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="employeeDesignation" className="block text-sm font-medium text-gray-700 dark:text-slate-300">
                  Designation <span className="text-red-500">*</span>
                </label>
                <DesignationDropdown
                  value={form.designation}
                  onChange={(value) => setForm(prev => ({ ...prev, designation: value }))}
                  placeholder="Select Designation"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="employeeDepartment" className="block text-sm font-medium text-gray-700 dark:text-slate-300">
                  Department <span className="text-red-500">*</span>
                </label>
                <DepartmentDropdown
                  value={form.department}
                  onChange={(value) => setForm(prev => ({ ...prev, department: value }))}
                  placeholder="Select Department"
                />
              </div>
            </div>
          ) : (
            /* Others: Department * & Location Deployment Fields (Office/Building, City if Regional, Floor) */
            <div className="space-y-6 bg-slate-50 dark:bg-slate-800/40 p-6 rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Shared / Location Deployment Details</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Deploy switches, access points, servers, and shared office equipment</p>
                </div>
                <span className="text-xs bg-indigo-100 text-indigo-800 px-2.5 py-1 rounded-full font-medium">Shared Equipment</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label htmlFor="employeeDepartment" className="block text-sm font-medium text-gray-700 dark:text-slate-300">
                    Department <span className="text-red-500">*</span>
                  </label>
                  <DepartmentDropdown
                    value={form.department}
                    onChange={(value) => setForm(prev => ({ ...prev, department: value }))}
                    placeholder="Select Department"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">
                    Office / Building <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="officeBuilding"
                    value={form.officeBuilding}
                    onChange={handleChange}
                    className="w-full pl-3 pr-8 py-3 text-sm border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                    required
                  >
                    <option value="NEPRA Head Office Islamabad">NEPRA Head Office Islamabad</option>
                    <option value="Regional Office">Regional Office</option>
                  </select>
                </div>

                {form.officeBuilding === 'Regional Office' ? (
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">
                      Regional Office City <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="regionalOfficeCity"
                      value={form.regionalOfficeCity}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                      required
                    >
                      <option value="">Select City</option>
                      <option value="Lahore">Lahore</option>
                      <option value="Karachi">Karachi</option>
                      <option value="Gujranwala">Gujranwala</option>
                      <option value="Faisalabad">Faisalabad</option>
                      <option value="Peshawar">Peshawar</option>
                      <option value="Quetta">Quetta</option>
                    </select>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">
                      Floor
                    </label>
                    <select
                      name="floor"
                      value={form.floor}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <option value="Ground Floor">Ground Floor</option>
                      <option value="Mezzanine Floor">Mezzanine Floor</option>
                      <option value="1st Floor">1st Floor</option>
                      <option value="2nd Floor">2nd Floor</option>
                      <option value="3rd Floor">3rd Floor</option>
                      <option value="4th Floor">4th Floor</option>
                      <option value="Basement">Basement</option>
                    </select>
                  </div>
                )}
              </div>

              {form.officeBuilding === 'Regional Office' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">
                      Floor
                    </label>
                    <select
                      name="floor"
                      value={form.floor}
                      onChange={handleChange}
                      className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <option value="Ground Floor">Ground Floor</option>
                      <option value="Mezzanine Floor">Mezzanine Floor</option>
                      <option value="1st Floor">1st Floor</option>
                      <option value="2nd Floor">2nd Floor</option>
                      <option value="3rd Floor">3rd Floor</option>
                      <option value="4th Floor">4th Floor</option>
                      <option value="Basement">Basement</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Allocation Date (Optional) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">
                Allocation Date <span className="text-xs text-gray-500 dark:text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                type="date"
                name="assignmentDate"
                value={form.assignmentDate}
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 transition-all duration-200"
              />
            </div>
          </div>

          {/* File Upload */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">Allocation Voucher (Picture/PDF)</label>
            <div className="flex items-center justify-center w-full">
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 dark:border-slate-700 border-dashed rounded-xl cursor-pointer bg-gray-50 dark:bg-slate-800/70 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors duration-200">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <FaFileAlt className="w-8 h-8 mb-4 text-gray-500 dark:text-slate-400" />
                  <p className="mb-2 text-sm text-gray-500 dark:text-slate-400">
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-xs text-gray-500 dark:text-slate-400">PNG, JPG, PDF (MAX. 10MB)</p>
                </div>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      setForm(prev => ({ ...prev, allocationVoucher: file }));
                    }
                  }}
                  className="hidden"
                />
              </label>
            </div>

            {form.allocationVoucher && (
              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center space-x-2">
                  <FaFileAlt className="text-blue-600" />
                  <span className="text-sm font-medium text-blue-900">{form.allocationVoucher.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setForm(prev => ({ ...prev, allocationVoucher: null }))}
                  className="p-1 text-blue-600 hover:text-blue-800 transition-colors duration-200"
                >
                  <FaTimes />
                </button>
              </div>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">
              {(form.assetType === 'Others' || form.assetType === 'Other')
                ? 'Deployment Comments (Optional)'
                : 'Comments (Optional)'}
            </label>
            <textarea
              name="notes"
              value={form.notes}
              onChange={handleChange}
              rows="3"
              placeholder={
                (form.assetType === 'Others' || form.assetType === 'Other')
                  ? 'e.g., Server Room rack / Record Room / Reception...'
                  : 'Add any additional notes or comments...'
              }
              className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 transition-all duration-200 resize-none"
            />
          </div>

          {/* Submit Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white rounded-xl hover:brightness-105 active:scale-95 shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 transition-all duration-200 font-bold disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 text-sm"
            >
              {loading ? (
                <>
                  <FaSpinner className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <FaUserCheck />
                  <span>{editingId ? 'Update Assignment' : 'Assign Asset'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Current Assignments Table */}
      <div className="bg-white dark:bg-slate-900/90 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 overflow-hidden relative">
        <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 absolute top-0 left-0"></div>
        <div className="bg-slate-50/80 dark:bg-slate-800/80 px-6 py-4 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Current Assignments</h3>
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white rounded-xl hover:brightness-105 active:scale-95 shadow-md shadow-emerald-500/30 transition-all duration-200 font-bold text-sm flex items-center space-x-2"
            >
              <FaEye />
              <span>View All</span>
            </button>
          </div>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-12">
            <div className="flex flex-col items-center space-y-4">
              <FaSpinner className="animate-spin text-4xl text-emerald-500" />
              <p className="text-gray-600 dark:text-slate-400 font-medium">Loading assignments...</p>
            </div>
          </div>
        )}

        {!loading && (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800">
              <thead className="bg-gray-50 dark:bg-slate-800">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Oracle Number</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Asset Tag</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Type</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Device</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Assigned To / Deployment</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Department</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Allocation Date</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Return Date</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Time Remaining</th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 dark:text-slate-300 uppercase tracking-wider">Voucher</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-slate-900 divide-y divide-gray-200 dark:divide-slate-800">
                {assignments.length === 0 ? (
                  <tr>
                    <td colSpan="11" className="px-6 py-12 text-center">
                      <div className="flex flex-col items-center">
                        <FaUserCheck className="w-12 h-12 text-gray-400 dark:text-slate-600 mb-4" />
                        <p className="text-gray-500 dark:text-slate-400 font-medium">No assignments found</p>
                        <p className="text-gray-400 dark:text-slate-500 text-sm">Start by creating your first asset assignment</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  assignments.slice(0, 10).map((assignment, index) => (
                    <tr key={assignment.id || assignment.oracleNumber} className={`hover:bg-gray-50 dark:hover:bg-slate-800/60 transition-colors duration-150 ${index % 2 === 0 ? 'bg-white dark:bg-slate-900' : 'bg-gray-50/50 dark:bg-slate-900/60'}`}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-slate-100">
                        {assignment.oracleNumber || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-600 dark:text-slate-300">
                        {assignment.assetTag || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-slate-300">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300">
                          {assignment.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-slate-300">
                        {assignment.deviceName}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {assignment.employeeName ? (
                          <>
                            <div className="text-sm font-medium text-gray-900 dark:text-slate-100">{assignment.employeeName}</div>
                            <div className="text-sm text-gray-500 dark:text-slate-400">{assignment.designation}</div>
                          </>
                        ) : (
                          <>
                            <div className="text-sm font-medium text-indigo-900 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded inline-block">
                              {assignment.officeBuilding || 'Shared Deployment'}
                            </div>
                            {(assignment.regionalOfficeCity || assignment.floor) && (
                              <div className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
                                {[assignment.regionalOfficeCity, assignment.floor].filter(Boolean).join(' • ')}
                              </div>
                            )}
                          </>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-slate-300">
                        {assignment.department}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-slate-300">
                        {assignment.assignmentDate ? assignment.assignmentDate.split('T')[0] : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-slate-300">
                        {assignment.expectedReturnDate ? assignment.expectedReturnDate.split('T')[0] : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(assignment.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getRemainingTimeBadge(assignment.remainingTime)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {assignment.allocationVoucher ? (
                          <button
                            onClick={() => setVoucherModal({
                              isOpen: true,
                              path: assignment.allocationVoucherPath,
                              filename: assignment.allocationVoucher
                            })}
                            className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 text-sm font-medium flex items-center space-x-1"
                          >
                            <FaFileAlt />
                            <span>View</span>
                          </button>
                        ) : (
                          <span className="text-gray-400 dark:text-slate-500 text-sm">No Voucher</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {assignments.length > 10 && (
          <div className="bg-gray-50 dark:bg-slate-800/70 px-6 py-3 border-t border-gray-200 dark:border-slate-800 text-center">
            <p className="text-sm text-gray-600 dark:text-slate-300">
              Showing 10 of {assignments.length} assignments.
              <button
                onClick={() => setIsModalOpen(true)}
                className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 font-medium ml-1"
              >
                View all assignments
              </button>
            </p>
          </div>
        )}
      </div>

      {/* Modals */}
      <ViewAllAssignmentsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />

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
