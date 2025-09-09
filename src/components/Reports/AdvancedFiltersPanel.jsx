import React from 'react';
import './AdvancedFiltersPanel.css';

const AdvancedFiltersPanel = ({ filters, setFilters }) => {
  const handleChange = (key, value) => {
    setFilters({ ...filters, [key]: value });
  };

  return (
    <div className="advanced-filters-panel">
      <h3>Advanced Filters</h3>
      <div className="filter-row">
        <label>Purchase Date From:</label>
        <input type="date" onChange={e => handleChange('purchase_date_from', e.target.value)} />
        <label>To:</label>
        <input type="date" onChange={e => handleChange('purchase_date_to', e.target.value)} />
      </div>
      <div className="filter-row">
        <label>Assignment Date From:</label>
        <input type="date" onChange={e => handleChange('assignment_date_from', e.target.value)} />
        <label>To:</label>
        <input type="date" onChange={e => handleChange('assignment_date_to', e.target.value)} />
      </div>
      <div className="filter-row">
        <label>Repair Date From:</label>
        <input type="date" onChange={e => handleChange('repair_date_from', e.target.value)} />
        <label>To:</label>
        <input type="date" onChange={e => handleChange('repair_date_to', e.target.value)} />
      </div>
      <div className="filter-row">
        <label>Return Date From:</label>
        <input type="date" onChange={e => handleChange('return_date_from', e.target.value)} />
        <label>To:</label>
        <input type="date" onChange={e => handleChange('return_date_to', e.target.value)} />
      </div>
      <div className="filter-row">
        <label>Auction Date From:</label>
        <input type="date" onChange={e => handleChange('auction_date_from', e.target.value)} />
        <label>To:</label>
        <input type="date" onChange={e => handleChange('auction_date_to', e.target.value)} />
      </div>
      <div className="filter-row">
        <label>Department:</label>
        <input type="text" onChange={e => handleChange('department', e.target.value)} />
      </div>
      <div className="filter-row">
        <label>Employee Name:</label>
        <input type="text" onChange={e => handleChange('employee_name', e.target.value)} />
      </div>
      <div className="filter-row">
        <label>Vendor Name:</label>
        <input type="text" onChange={e => handleChange('vendor_name', e.target.value)} />
      </div>
      <div className="filter-row">
        <label>Warranty Expiry Date:</label>
        <input type="date" onChange={e => handleChange('warranty_expiry', e.target.value)} />
      </div>
      <div className="filter-row">
        <label>Price Min:</label>
        <input type="number" onChange={e => handleChange('price_min', e.target.value)} />
        <label>Max:</label>
        <input type="number" onChange={e => handleChange('price_max', e.target.value)} />
      </div>
    </div>
  );
};

export default AdvancedFiltersPanel;
