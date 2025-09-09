import React from 'react';
import './ReportFilters.css';

const ReportFilters = ({ search, setSearch, statusFilter, setStatusFilter, onAdvancedToggle }) => (
  <div className="report-filters">
    <input
      type="text"
      placeholder="Search by Oracle Asset Number, Model, Type, Serial Number..."
      value={search}
      onChange={e => setSearch(e.target.value)}
      className="filter-input"
    />
    <select
      value={statusFilter}
      onChange={e => setStatusFilter(e.target.value)}
      className="status-dropdown"
    >
      <option>All Status</option>
      <option>New</option>
      <option>Assigned</option>
      <option>Damaged</option>
      <option>Under Repair</option>
      <option>Used</option>
      <option>Buyback</option>
      <option>auctioned</option>
    </select>
    <button className="advanced-filters-btn" onClick={onAdvancedToggle}>
      Advanced Filters
    </button>
  </div>
);

export default ReportFilters;
