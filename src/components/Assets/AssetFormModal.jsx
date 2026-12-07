import { useState, useEffect } from 'react';
import axiosClient from '../../api/axiosClient';
import { FaTimes, FaPlus, FaCheck, FaExclamationTriangle, FaSave } from 'react-icons/fa';
import { API_URL } from '../../config';

const inferWarrantyPeriod = (purchaseDate, expiryDate) => {
  if (!expiryDate || !purchaseDate) return '1 Year';
  const p = new Date(purchaseDate);
  const e = new Date(expiryDate);
  if (isNaN(p.getTime()) || isNaN(e.getTime())) return '1 Year';
  const diffYears = Math.round((e - p) / (365.25 * 24 * 60 * 60 * 1000));
  if (diffYears === 1) return '1 Year';
  if (diffYears === 2) return '2 Years';
  if (diffYears >= 3) return '3 Years';
  return 'No Warranty';
};

const calculateWarrantyExpiryDate = (purchaseDate, warrantyPeriod) => {
  if (!purchaseDate || !warrantyPeriod || warrantyPeriod === 'No Warranty') return '';
  const d = new Date(purchaseDate);
  if (isNaN(d.getTime())) return '';
  const years = parseInt(warrantyPeriod, 10);
  if (isNaN(years) || years <= 0) return '';
  d.setFullYear(d.getFullYear() + years);
  return d.toISOString().slice(0, 10);
};

const AssetFormModal = ({ asset, onClose, onSubmit }) => {
  const [form, setForm] = useState(() => ({
    oracle_number: /^AUTO[a-f0-9]{32}$/i.test(asset?.oracle_number || '') ? '' : asset?.oracle_number || '',
    device_type: asset?.device_type || '',
    model_name: asset?.model_name || '',
    serial_number: asset?.serial_number || '',
    unit_price: asset?.unit_price ?? '',
    purchase_date: asset?.purchase_date?.slice(0, 10) || '',
    warranty_period: inferWarrantyPeriod(asset?.purchase_date, asset?.warranty_expiry),
    vendor_name: asset?.vendor_name || '',
    tender_no: asset?.tender_no || '',
    notes: asset?.notes || ''
  }));

  const [deviceTypes, setDeviceTypes] = useState([]);
  const [referenceTypes, setReferenceTypes] = useState([
    'Direct Purchase',
    'Petty Cash',
    'Quotation',
    'Tender'
  ]);
  const [showReferenceSuggestions, setShowReferenceSuggestions] = useState(false);
  const [showAddType, setShowAddType] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [addingType, setAddingType] = useState(false);
  const [newTypeError, setNewTypeError] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [oracleExists, setOracleExists] = useState(false);
  const [serialExists, setSerialExists] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setOracleExists(false);
    if (form.oracle_number) {
      const checkOracle = async () => {
        try {
          const response = await axiosClient.get(`${API_URL}/api/assets/check-oracle/${encodeURIComponent(form.oracle_number)}`, {
            params: asset?.id ? { exclude_id: asset.id } : {}
          });
          if (!cancelled) setOracleExists(response.data.exists);
        } catch (error) {
          console.error('Error checking oracle number uniqueness:', error);
          if (!cancelled) setOracleExists(false);
        }
      };
      checkOracle();
    } else {
      setOracleExists(false);
    }
    return () => { cancelled = true; };
  }, [form.oracle_number, asset?.id]);

  useEffect(() => {
    let cancelled = false;
    setSerialExists(false);
    if (form.serial_number) {
      const checkSerial = async () => {
        try {
          const response = await axiosClient.get(`${API_URL}/api/assets/check-serial/${encodeURIComponent(form.serial_number)}`, {
            params: asset?.id ? { exclude_id: asset.id } : {}
          });
          if (!cancelled) setSerialExists(response.data.exists);
        } catch (error) {
          console.error('Error checking serial number existence:', error);
          if (!cancelled) setSerialExists(false);
        }
      };
      checkSerial();
    } else {
      setSerialExists(false);
    }
    return () => { cancelled = true; };
  }, [form.serial_number, asset?.id]);

  useEffect(() => {
    fetchDeviceTypes();
    fetchReferenceTypes();
  }, []);

  const fetchReferenceTypes = async () => {
    try {
      const response = await axiosClient.get(`${API_URL}/api/assets/reference-types`);
      if (Array.isArray(response.data?.reference_types)) {
        setReferenceTypes(response.data.reference_types);
      }
    } catch (error) {
      console.error('Error fetching reference types:', error);
    }
  };

  const fetchDeviceTypes = async () => {
    try {
      const response = await axiosClient.get(`${API_URL}/api/assets/device-types`);
      setDeviceTypes(response.data);
    } catch (error) {
      console.error('Error fetching device types:', error);
      setDeviceTypes([
        'Laptop', 'Desktop', 'All-in-One', 'Scanner', 'Printer', 'Screen', 'UPS', 
        'Access Point WiFi', 'Switches', 'Server', 'Routers', 
        'Firewall', 'Biometric', 'Other'
      ]);
    }
  };

  const validate = () => {
    const errs = {};
    if (form.oracle_number && form.oracle_number !== asset?.oracle_number && !/^[a-zA-Z0-9]+$/.test(form.oracle_number)) {
      errs.oracle_number = 'Oracle Number must be alphanumeric';
    } else if (form.oracle_number && oracleExists) {
      errs.oracle_number = 'Oracle Number already exists';
    }

    if (!form.device_type) errs.device_type = 'Item Type is required';

    if (form.serial_number && form.serial_number !== asset?.serial_number && !/^[a-zA-Z0-9]+$/.test(form.serial_number)) {
      errs.serial_number = 'Serial Number must be alphanumeric';
    } else if (serialExists) {
      errs.serial_number = 'Serial Number already exists (duplicate)';
    }

    if (!form.unit_price) {
      errs.unit_price = 'Unit Price is required';
    } else if (isNaN(form.unit_price) || Number(form.unit_price) <= 0) {
      errs.unit_price = 'Unit Price must be a positive number';
    }

    if (!form.vendor_name) {
      errs.vendor_name = 'Vendor Name is required';
    } else if (form.vendor_name !== asset?.vendor_name && !/^[a-zA-Z0-9\s]+$/.test(form.vendor_name)) {
      errs.vendor_name = 'Vendor Name must be alphanumeric';
    }

    return errs;
  };

  const handleAddNewType = async () => {
    const trimmed = newTypeName.trim();
    if (!trimmed) {
      setNewTypeError('Item type cannot be empty');
      return;
    }

    setAddingType(true);
    setNewTypeError('');
    try {
      const response = await axiosClient.post(`${API_URL}/api/assets/device-types`, {
        device_type: trimmed
      });
      const createdType = response.data?.device_type || trimmed;
      const updatedTypes = Array.isArray(response.data?.device_types)
        ? response.data.device_types
        : [...deviceTypes, createdType];
      setDeviceTypes(updatedTypes);
      setForm(f => ({ ...f, device_type: createdType }));
      setErrors(prev => {
        const next = { ...prev };
        delete next.device_type;
        return next;
      });
      setNewTypeName('');
      setShowAddType(false);
    } catch (error) {
      setNewTypeError(error.response?.data?.error || error.response?.data?.message || 'Failed to add item type');
    } finally {
      setAddingType(false);
    }
  };

  const handleChange = e => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));

  };

  const handleSubmit = async e => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    
    const calculatedExpiry = calculateWarrantyExpiryDate(form.purchase_date, form.warranty_period);

    const submitData = {
      oracle_number: form.oracle_number,
      device_type: form.device_type,
      model_name: form.model_name,
      serial_number: form.serial_number,
      unit_price: form.unit_price,
      purchase_date: form.purchase_date,
      warranty_expiry: calculatedExpiry || null,
      warranty_period: form.warranty_period,
      vendor_name: form.vendor_name,
      tender_no: form.tender_no,
      notes: form.notes
    };

    try {
      await onSubmit(submitData);
    } catch (error) {
      setErrors(previous => ({ ...previous, submit: error.response?.data?.error || error.message || 'Failed to save asset.' }));
      console.error('Error submitting asset:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const getInputClasses = (fieldName) => {
    const hasError = errors[fieldName];
    const baseClasses = "w-full px-4 py-3 border rounded-lg focus:ring-2 focus:outline-none transition-all duration-200 bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100";
    
    if (hasError) {
      return `${baseClasses} border-red-300 dark:border-red-700 focus:ring-red-500 focus:border-red-500 bg-red-50 dark:bg-red-950/30`;
    }
    
    if (fieldName === 'oracle_number' && form.oracle_number && !oracleExists) {
      return `${baseClasses} border-green-300 dark:border-green-700 focus:ring-green-500 focus:border-green-500 bg-green-50 dark:bg-green-950/30`;
    }
    
    if (fieldName === 'serial_number' && form.serial_number && !serialExists) {
      return `${baseClasses} border-green-300 dark:border-green-700 focus:ring-green-500 focus:border-green-500 bg-green-50 dark:bg-green-950/30`;
    }
    
    return `${baseClasses} border-gray-300 dark:border-slate-700 focus:ring-blue-500 focus:border-blue-500`;
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col border border-gray-200 dark:border-slate-800 relative overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 absolute top-0 left-0"></div>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-slate-800 bg-gradient-to-r from-emerald-50/50 to-teal-50/50 dark:from-slate-800 dark:to-slate-850">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/30 text-white">
              <FaPlus className="text-white text-xl" />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-slate-100">{asset ? 'Edit Asset' : 'Add New Asset'}</h3>
              <p className="text-sm text-gray-600 dark:text-slate-400">Please fill in the asset details below</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-white dark:bg-slate-800 hover:bg-gray-50 dark:hover:bg-slate-700 flex items-center justify-center transition-colors duration-200 shadow-md border border-gray-200 dark:border-slate-700"
          >
            <FaTimes className="text-gray-500 dark:text-slate-400" />
          </button>
        </div>

        {/* Form Content */}
        <div className="flex-1 overflow-auto p-6 bg-white dark:bg-slate-900">
          <form onSubmit={handleSubmit} className="space-y-6">
            {errors.submit && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{errors.submit}</p>}
            {/* Oracle Number */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">
                Oracle Asset Number
              </label>
              <div className="relative">
                <input 
                  type="text" 
                  name="oracle_number" 
                  value={form.oracle_number} 
                  onChange={handleChange} 
                  placeholder="Enter Oracle asset number"
                  className={getInputClasses('oracle_number')}
                />
                {form.oracle_number && (
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                    {oracleExists ? (
                      <FaExclamationTriangle className="text-red-500" />
                    ) : (
                      <FaCheck className="text-green-500" />
                    )}
                  </div>
                )}
              </div>
              {errors.oracle_number && (
                <p className="text-sm text-red-600 flex items-center">
                  <FaExclamationTriangle className="mr-1" />
                  {errors.oracle_number}
                </p>
              )}
            </div>

            {/* Reference Type */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">Reference Type</label>
              <div className="relative">
                <input
                  type="text"
                  name="tender_no"
                  value={form.tender_no}
                  onChange={(e) => {
                    handleChange(e);
                    setShowReferenceSuggestions(e.target.value.trim().length >= 1);
                  }}
                  onFocus={() => {
                    if ((form.tender_no || '').trim().length >= 1) {
                      setShowReferenceSuggestions(true);
                    }
                  }}
                  onBlur={() => setTimeout(() => setShowReferenceSuggestions(false), 200)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setShowReferenceSuggestions(false);
                  }}
                  autoComplete="off"
                  placeholder="Enter reference type (e.g., Tender, Direct Purchase, Quotation)"
                  className={getInputClasses('tender_no')}
                />
                {showReferenceSuggestions && (() => {
                  const query = (form.tender_no || '').trim().toLowerCase();
                  const matches = query
                    ? referenceTypes.filter(ref => ref.toLowerCase().includes(query))
                    : [];
                  if (matches.length === 0) return null;
                  return (
                    <div className="absolute z-50 w-full top-full mt-1 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg shadow-xl max-h-56 overflow-auto text-slate-900 dark:text-slate-100">
                      {matches.map((ref) => (
                        <div
                          key={ref}
                          onMouseDown={() => {
                            setForm(f => ({ ...f, tender_no: ref }));
                            setShowReferenceSuggestions(false);
                          }}
                          className="px-4 py-2.5 cursor-pointer hover:bg-emerald-50 dark:hover:bg-slate-700/80 border-b border-gray-100 dark:border-slate-700 last:border-b-0 text-sm font-medium text-gray-900 dark:text-slate-100 transition-colors"
                        >
                          {ref}
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
              {errors.tender_no && (
                <p className="text-sm text-red-600 dark:text-red-400 flex items-center">
                  <FaExclamationTriangle className="mr-1" />
                  {errors.tender_no}
                </p>
              )}
            </div>

            {/* Item Type */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">
                  Item Type <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddType(prev => !prev);
                    setNewTypeError('');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg border border-emerald-500/40 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-500/30 dark:hover:bg-emerald-900/60 transition-colors"
                >
                  <FaPlus className="text-[10px]" />
                  <span>Add New</span>
                </button>
              </div>
              <select 
                name="device_type" 
                value={form.device_type} 
                onChange={handleChange} 
                className={getInputClasses('device_type')}
                required
              >
                <option value="">Select Item Type</option>
                {deviceTypes.map(type => (
                  <option key={type} value={type}>{type === 'Other' ? 'Others' : type}</option>
                ))}
                {asset?.device_type && !deviceTypes.includes(asset.device_type) && (
                  <option value={asset.device_type}>{asset.device_type === 'Other' ? 'Others' : asset.device_type}</option>
                )}
              </select>
              {showAddType && (
                <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-slate-800/70 space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={newTypeName}
                      onChange={e => {
                        setNewTypeName(e.target.value);
                        if (newTypeError) setNewTypeError('');
                      }}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddNewType();
                        } else if (e.key === 'Escape') {
                          setShowAddType(false);
                          setNewTypeName('');
                          setNewTypeError('');
                        }
                      }}
                      placeholder="e.g., Docking Station, Projector"
                      className="flex-1 px-3 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 focus:outline-none bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400"
                      disabled={addingType}
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleAddNewType}
                        disabled={addingType}
                        className="px-3.5 py-2 text-xs font-bold rounded-lg bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white shadow-sm hover:brightness-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                      >
                        {addingType ? 'Saving...' : 'Save'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddType(false);
                          setNewTypeName('');
                          setNewTypeError('');
                        }}
                        disabled={addingType}
                        className="px-3 py-2 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                  {newTypeError && (
                    <p className="text-xs text-red-600 dark:text-red-400 flex items-center">
                      <FaExclamationTriangle className="mr-1" />
                      {newTypeError}
                    </p>
                  )}
                </div>
              )}
              {errors.device_type && (
                <p className="text-sm text-red-600 dark:text-red-400 flex items-center">
                  <FaExclamationTriangle className="mr-1" />
                  {errors.device_type}
                </p>
              )}
            </div>

            {/* Model and Serial Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">Model Name</label>
                <input 
                  name="model_name" 
                  value={form.model_name} 
                  onChange={handleChange} 
                  placeholder="Enter model name"
                  className={getInputClasses('model_name')}
                />
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">Serial Number</label>
                <div className="relative">
                  <input
                    name="serial_number"
                    value={form.serial_number}
                    onChange={handleChange}
                    placeholder="Enter serial number"
                    className={getInputClasses('serial_number')}
                  />
                  {form.serial_number && (
                    <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                      {serialExists ? (
                        <FaExclamationTriangle className="text-red-500" />
                      ) : (
                        <FaCheck className="text-green-500" />
                      )}
                    </div>
                  )}
                </div>
                {errors.serial_number && (
                  <p className="text-sm text-red-600 flex items-center">
                    <FaExclamationTriangle className="mr-1" />
                    {errors.serial_number}
                  </p>
                )}
              </div>
            </div>

            {/* Price and Purchase Date Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">
                  Unit Price (PKR) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  name="unit_price"
                  value={form.unit_price}
                  onChange={handleChange}
                  placeholder="Enter price in PKR"
                  className={getInputClasses('unit_price')}
                  required
                />
                {errors.unit_price && (
                  <p className="text-sm text-red-600 dark:text-red-400 flex items-center">
                    <FaExclamationTriangle className="mr-1" />
                    {errors.unit_price}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">Purchase Date</label>
                <input
                  type="date"
                  name="purchase_date"
                  value={form.purchase_date}
                  onChange={handleChange}
                  className={getInputClasses('purchase_date')}
                />
              </div>
            </div>

            {/* Warranty and Vendor Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">Warranty Period</label>
                <select
                  name="warranty_period"
                  value={form.warranty_period}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="1 Year" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">1 Year</option>
                  <option value="2 Years" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">2 Years</option>
                  <option value="3 Years" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">3 Years</option>
                  <option value="No Warranty" className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">No Warranty</option>
                </select>
                {calculateWarrantyExpiryDate(form.purchase_date, form.warranty_period) ? (
                  <p className="text-xs text-blue-700 dark:text-blue-400 font-medium flex items-center mt-1">
                    <span className="font-semibold mr-1">Calculated Expiry Date:</span> {calculateWarrantyExpiryDate(form.purchase_date, form.warranty_period)}
                  </p>
                ) : (
                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                    {form.warranty_period === 'No Warranty' ? 'No warranty coverage for this asset' : 'Select a purchase date to calculate expiry'}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">
                  Vendor Name <span className="text-red-500">*</span>
                </label>
                <input
                  name="vendor_name"
                  value={form.vendor_name}
                  onChange={handleChange}
                  placeholder="Enter vendor name"
                  className={getInputClasses('vendor_name')}
                  required
                />
                {errors.vendor_name && (
                  <p className="text-sm text-red-600 dark:text-red-400 flex items-center">
                    <FaExclamationTriangle className="mr-1" />
                    {errors.vendor_name}
                  </p>
                )}
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-slate-300">Comments (if any)</label>
              <textarea 
                name="notes" 
                value={form.notes} 
                onChange={handleChange} 
                placeholder="Enter any additional notes"
                rows="4"
                className={getInputClasses('notes')}
              />
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-4 p-6 border-t border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-900">
          <button 
            type="button" 
            onClick={onClose} 
            className="px-6 py-3 border border-gray-300 dark:border-slate-700 text-gray-700 dark:text-slate-300 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors duration-200 font-medium"
          >
            Cancel
          </button>
          <button 
            onClick={handleSubmit}
            disabled={submitting}
            className="px-8 py-3.5 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white rounded-xl hover:brightness-105 active:scale-95 shadow-lg shadow-emerald-500/30 hover:shadow-emerald-500/50 transition-all duration-200 font-bold disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 text-sm"
          >
            {submitting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                <span>Saving...</span>
              </>
            ) : (
              <>
                <FaSave />
                <span>Submit</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AssetFormModal;
