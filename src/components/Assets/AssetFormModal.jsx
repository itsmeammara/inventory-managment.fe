import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './AssetFormModal.css';

const AssetFormModal = ({ asset, onClose, onSubmit }) => {
  const [form, setForm] = useState({
    oracle_number: '',
    device_type: '',
    brand_name: '',
    model_name: '',
    serial_number: '',
    unit_price: '',
    purchase_date: '',
    warranty_expiry: '',
    vendor_name: '',
    tender_no: '',
    notes: ''
  });

  const [deviceTypes, setDeviceTypes] = useState([]);
  const [brands, setBrands] = useState([]);
  const [customDeviceType, setCustomDeviceType] = useState('');
  const [customBrand, setCustomBrand] = useState('');
  const [showCustomDevice, setShowCustomDevice] = useState(false);
  const [showCustomBrand, setShowCustomBrand] = useState(false);
  const [selectedDeviceType, setSelectedDeviceType] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [oracleExists, setOracleExists] = useState(false);
  const [serialExists, setSerialExists] = useState(false);

  useEffect(() => {
    if (form.oracle_number) {
      const checkOracle = async () => {
        try {
          const response = await axios.get(`http://localhost:5000/api/assets/check-oracle/${form.oracle_number}`);
          setOracleExists(response.data.exists);
        } catch (error) {
          console.error('Error checking oracle number uniqueness:', error);
          setOracleExists(false);
        }
      };
      checkOracle();
    } else {
      setOracleExists(false);
    }
  }, [form.oracle_number]);

  useEffect(() => {
    if (form.serial_number) {
      const checkSerial = async () => {
        try {
          const response = await axios.get(`http://localhost:5000/api/assets/check-serial/${form.serial_number}`);
          setSerialExists(response.data.exists);
        } catch (error) {
          console.error('Error checking serial number existence:', error);
          setSerialExists(false);
        }
      };
      checkSerial();
    } else {
      setSerialExists(false);
    }
  }, [form.serial_number]);

  useEffect(() => {
    fetchDeviceTypes();
  }, []);

  useEffect(() => {
    if (form.device_type && form.device_type !== 'Other') {
      fetchBrandsByType(form.device_type);
    } else {
      setBrands([]);
    }
  }, [form.device_type]);

  const fetchDeviceTypes = async () => {
    try {
      const response = await axios.get('http://localhost:5000/api/assets/device-types');
      setDeviceTypes(response.data);
    } catch (error) {
      console.error('Error fetching device types:', error);
      // Fallback to predefined types
      setDeviceTypes([
        'Laptop', 'Desktop', 'Scanner', 'Printer', 'Screen', 'UPS', 
        'Access Point WiFi', 'Switches', 'Server', 'Routers', 
        'Firewall', 'Biometric', 'Other'
      ]);
    }
  };

  const fetchBrandsByType = async (deviceType) => {
    try {
      const response = await axios.get(`http://localhost:5000/api/assets/brands/${deviceType}`);
      const brandsData = response.data || [];
      setBrands(brandsData);
    } catch (error) {
      console.error('Error fetching brands:', error);
      setBrands([]);
    }
  };

  const validate = () => {
    const errs = {};
    // Oracle Number: required, alphanumeric
    if (!form.oracle_number) {
      errs.oracle_number = 'Oracle Number is required';
    } else if (!/^[a-zA-Z0-9]+$/.test(form.oracle_number)) {
      errs.oracle_number = 'Oracle Number must be alphanumeric';
    } else if (oracleExists) {
      errs.oracle_number = 'Oracle Number already exists';
    }

    // Device Type required
    if (!form.device_type) errs.device_type = 'Device Type is required';

    // Custom device type required if device_type is Other
    if (form.device_type === 'Other' && !customDeviceType) errs.customDeviceType = 'Custom device type is required';

    // Brand Name required if device_type is not Other
    if (!form.brand_name && form.device_type !== 'Other') errs.brand_name = 'Brand Name is required';

    // Custom brand required if brand_name is Other
    if (form.brand_name === 'Other' && !customBrand) errs.customBrand = 'Custom brand is required';

    // Serial Number: alphanumeric if provided
    if (form.serial_number && !/^[a-zA-Z0-9]+$/.test(form.serial_number)) {
      errs.serial_number = 'Serial Number must be alphanumeric';
    } else if (serialExists) {
      errs.serial_number = 'Serial Number already exists (duplicate)';
    }

    // Unit Price: required, positive number
    if (!form.unit_price) {
      errs.unit_price = 'Unit Price is required';
    } else if (isNaN(form.unit_price) || Number(form.unit_price) <= 0) {
      errs.unit_price = 'Unit Price must be a positive number';
    }

    // Vendor Name: required, alphanumeric and spaces
    if (!form.vendor_name) {
      errs.vendor_name = 'Vendor Name is required';
    } else if (!/^[a-zA-Z0-9\s]+$/.test(form.vendor_name)) {
      errs.vendor_name = 'Vendor Name must be alphanumeric';
    }

    // Tender No: alphanumeric if provided
    if (form.tender_no && !/^[a-zA-Z0-9]+$/.test(form.tender_no)) {
      errs.tender_no = 'Tender No must be alphanumeric';
    }

    return errs;
  };

  const handleChange = e => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));

    // Handle "Other" selections
    if (name === 'device_type') {
      setShowCustomDevice(value === 'Other');
      setShowCustomBrand(false);
      setCustomBrand('');

      if (value !== 'Other') {
        setForm(f => ({ ...f, brand_name: '' }));
        fetchBrandsByType(value);
      } else {
        // When "Other" is selected for device type
        setBrands([]);
        setForm(f => ({ ...f, brand_name: 'Other' }));
        setShowCustomBrand(true);
      }
    }

    if (name === 'brand_name') {
      setShowCustomBrand(value === 'Other');
      if (value !== 'Other') {
        setCustomBrand('');
      }
    }
  };

  const addNewBrandToDeviceType = async (deviceType, brandName) => {
    try {
      await axios.post('http://localhost:5000/api/assets/add-brand', {
        device_type: deviceType,
        brand_name: brandName
      });
    } catch (error) {
      console.error('Error adding new brand:', error);
    }
  };

  const handleSubmit = async e => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    
    const finalDeviceType = form.device_type === 'Other' ? customDeviceType : form.device_type;
    const finalBrand = form.brand_name === 'Other' ? customBrand : form.brand_name;

    // If a new brand was entered, add it to the device type
    if (form.brand_name === 'Other' && customBrand) {
      await addNewBrandToDeviceType(finalDeviceType, finalBrand);
    }

    const submitData = {
      oracle_number: form.oracle_number,
      device_type: finalDeviceType,
      brand_name: finalBrand,
      model_name: form.model_name,
      serial_number: form.serial_number,
      unit_price: form.unit_price,
      purchase_date: form.purchase_date,
      warranty_expiry: form.warranty_expiry,
      vendor_name: form.vendor_name,
      tender_no: form.tender_no,
      notes: form.notes
    };

    try {
      await onSubmit(submitData);
    } catch (error) {
      console.error('Error submitting asset:', error);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <button className="close-btn" onClick={onClose}>&times;</button>
        
        <div className="form-header">
          <h3 className="form-title">Add New Asset</h3>
          <p className="form-subtitle">Please fill in the asset details below</p>
        </div>
        
        <form onSubmit={handleSubmit} className="asset-form">
          <div className="form-group">
            <label className="required">Oracle Asset Number</label>
            <input 
              type="text" 
              name="oracle_number" 
              value={form.oracle_number} 
              onChange={handleChange} 
              required 
            />
            {errors.oracle_number && <span className="error">{errors.oracle_number}</span>}
          </div>

          <div className="form-group">
            <label className="required">Device Type</label>
            <select 
              name="device_type" 
              value={form.device_type} 
              onChange={handleChange} 
              required
            >
              <option value="">Select Device Type</option>
              {deviceTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
            {errors.device_type && <span className="error">{errors.device_type}</span>}
          </div>

          {showCustomDevice && (
            <div className="form-group">
              <label className="required">Custom Device Type</label>
              <input 
                name="customDeviceType" 
                value={customDeviceType} 
                onChange={(e) => setCustomDeviceType(e.target.value)} 
                placeholder="Enter custom device type"
                required 
              />
              {errors.customDeviceType && <span className="error">{errors.customDeviceType}</span>}
            </div>
          )}

          <div className="form-group">
            <label>Brand Name</label>
            <select 
              name="brand_name" 
              value={form.brand_name} 
              onChange={handleChange}
              disabled={!form.device_type || form.device_type === 'Other'}
            >
              <option value="">Select Brand</option>
              {brands.map(brand => (
                <option key={brand} value={brand}>{brand}</option>
              ))}
              {form.device_type && form.device_type !== 'Other' && (
                <option value="Other">Other</option>
              )}
            </select>
            {errors.brand_name && <span className="error">{errors.brand_name}</span>}
          </div>

          {showCustomBrand && (
            <div className="form-group">
              <label>Custom Brand</label>
              <input 
                name="customBrand" 
                value={customBrand} 
                onChange={(e) => setCustomBrand(e.target.value)} 
                placeholder="Enter custom brand"
              />
              {errors.customBrand && <span className="error">{errors.customBrand}</span>}
            </div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label>Model Name</label>
              <input 
                name="model_name" 
                value={form.model_name} 
                onChange={handleChange} 
                placeholder="Enter model name"
              />
            </div>

            <div className="form-group">
              <label>Serial Number</label>
              <input
                name="serial_number"
                value={form.serial_number}
                onChange={handleChange}
                placeholder="Enter serial number"
              />
              {errors.serial_number && <span className="error">{errors.serial_number}</span>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="required">Unit Price (PKR)</label>
              <input
                type="number"
                name="unit_price"
                value={form.unit_price}
                onChange={handleChange}
                placeholder="Enter price in PKR"
              />
              {errors.unit_price && <span className="error">{errors.unit_price}</span>}
            </div>

            <div className="form-group">
              <label>Purchase Date</label>
              <input
                type="date"
                name="purchase_date"
                value={form.purchase_date}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Warranty / Expiry</label>
              <input
                name="warranty_expiry"
                value={form.warranty_expiry}
                onChange={handleChange}
                placeholder="e.g., 3 years"
              />
            </div>

            <div className="form-group">
              <label className="required">Vendor Name</label>
              <input
                name="vendor_name"
                value={form.vendor_name}
                onChange={handleChange}
                placeholder="Enter vendor name"
              />
              {errors.vendor_name && <span className="error">{errors.vendor_name}</span>}
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Tender No</label>
              <input
                name="tender_no"
                value={form.tender_no}
                onChange={handleChange}
                placeholder="Enter tender number"
              />
              {errors.tender_no && <span className="error">{errors.tender_no}</span>}
            </div>
          </div>

          <div className="form-group">
            <label>Comments (if any)</label>
            <textarea 
              name="notes" 
              value={form.notes} 
              onChange={handleChange} 
              placeholder="Enter any additional notes"
              rows="4"
            />
          </div>

          <div className="modal-actions">
            <button type="button" onClick={onClose} className="btn cancel-btn">Cancel</button>
            <button type="submit" className="btn submit-btn" disabled={submitting}>
              {submitting ? 'Saving...' : 'Submit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AssetFormModal;
