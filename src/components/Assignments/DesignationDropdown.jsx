import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './DepartmentDropdown.css'; // Reuse the same CSS

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const DesignationDropdown = ({ value, onChange, placeholder = "Select Designation" }) => {
  const [designations, setDesignations] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [showOtherInput, setShowOtherInput] = useState(false);
  const [newDesignation, setNewDesignation] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  // Predefined designations
  const predefinedDesignations = [
    'Addl. Director',
    'HSE',
    'Deputy Director',
    'ALA',
    'Assistant Director',
    'Account Officer',
    'Sr. Protocol Officer',
    'Web Master',
    'Protocol Officer',
    'Sr. Librarian',
    'Media Officer',
    'Private Secretary',
    'Record Officer',
    'Audit Officer',
    'Admin. Officer',
    'Technical Officer',
    'Sr. Executive Secretary',
    'Executive Secretary',
    'Technical Assistant',
    'Director General',
    'Assistant Database Administrator',
    'Personal Assistant',
    'Sr. Computer Operator',
    'Sr. Caretaker',
    'Office Assistant',
    'Medical Assistant',
    'Junior Executive',
    'Sr. Front Desk Executive',
    'Front Desk Executive',
    'Control Room Operator',
    'Addl. DG',
    'Sub-Engineer (Civil)',
    'Sub-Engineer (HVAC)',
    'Sub-Engineer (E&M)',
    'Sr. Security Officer',
    'Baggage Scanner Operator',
    'Office Boy',
    'Qasid',
    'Naib Qasid',
    'R&I Supervisor',
    'R&I Clerk',
    'Director',
    'Sr. Dispatch Rider',
    'Dispatch Rider',
    'Sr. Driver',
    'Driver',
    'Transport Supervisor',
    'Dispatch Supervisor',
    'BMS Technician',
    'Sr. Security Guard',
    'Security Guard',
    'Sanitary Worker',
    'Registrar',
    'Photocopier Operator',
    'Lift Operator',
    'Sr. Gardener',
    'Gardener',
    'Generator Operator',
    'Machine Room Technician',
    'Plumber',
    'Painter',
    'Electrician',
    'Fire Watcher',
    'Legal Advisor',
    'Aya/Maid',
    'Chowkidar',
    'Carpenter',
    'Imam Khateeb',
    'Tea Boy',
    'Mason',
    'Helper',
    'Contingent Employee',
    'Sr. Sweeper',
    'Sweeper',
    'Sr. Advisor',
    'Intern',
    'Sr. Legal Advisor',
    'Sr. R&I Clerk',
    'Sr. Photocopier',
    'Sr. Lift Operator',
    'Sr. Aya',
    'Sr. Office Boy cum Chowkidar',
    'Sr. Generator Operator',
    'Sr. Electrician',
    'Supervisor',
    'Advisor',
    'Worker',
    'DLA'
  ];

  useEffect(() => {
    setDesignations(predefinedDesignations);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchChange = (e) => {
    const newSearchTerm = e.target.value;
    setSearchTerm(newSearchTerm);
    setShowDropdown(true);
    setSelectedIndex(-1);
    
    // If user types, update the value in the parent
    onChange(newSearchTerm);
  };

  const handleDesignationSelect = (designation) => {
    onChange(designation);
    setSearchTerm('');
    setShowDropdown(false);
    setShowOtherInput(false);
    setNewDesignation('');
    setSelectedIndex(-1);
  };

  const handleKeyDown = (e) => {
    const filteredDesignations = getFilteredDesignations();
    
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < filteredDesignations.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < filteredDesignations.length) {
          handleDesignationSelect(filteredDesignations[selectedIndex]);
        } else if (searchTerm.trim()) {
          handleDesignationSelect(searchTerm.trim());
        }
        break;
      case 'Escape':
        setShowDropdown(false);
        setSelectedIndex(-1);
        break;
      default:
        break;
    }
  };

  const handleOtherSelect = () => {
    setShowOtherInput(true);
    setShowDropdown(false);
    setSelectedIndex(-1);
  };

  const handleNewDesignationSubmit = () => {
    if (newDesignation.trim()) {
      onChange(newDesignation.trim());
      setShowOtherInput(false);
      setNewDesignation('');
    }
  };

  const getFilteredDesignations = () => {
    if (!searchTerm.trim()) {
      return designations;
    }
    return designations.filter(designation =>
      designation.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const filteredDesignations = getFilteredDesignations();

  const handleInputFocus = () => {
    setShowDropdown(true);
    setSelectedIndex(-1);
  };

  const handleToggleClick = () => {
    setShowDropdown(!showDropdown);
    if (!showDropdown) {
      inputRef.current?.focus();
    }
  };

  return (
    <div className="department-dropdown-container" ref={dropdownRef}>
      <div className="dropdown-input-container">
        <input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={handleSearchChange}
          onFocus={handleInputFocus}
          onKeyDown={handleKeyDown}
          className="department-input"
          autoComplete="off"
        />
        <button
          type="button"
          className="dropdown-toggle"
          onClick={handleToggleClick}
        >
          ▼
        </button>
      </div>
      
      {showDropdown && (
        <div className="dropdown-list">
          {filteredDesignations.length > 0 ? (
            filteredDesignations.map((designation, index) => (
              <div
                key={index}
                className={`dropdown-item ${index === selectedIndex ? 'selected' : ''}`}
                onClick={() => handleDesignationSelect(designation)}
                onMouseEnter={() => setSelectedIndex(index)}
              >
                {designation}
              </div>
            ))
          ) : (
            <div className="dropdown-item no-results">No designations found</div>
          )}
          
          <div 
            className="dropdown-item other-option"
            onClick={handleOtherSelect}
          >
            Other...
          </div>
        </div>
      )}
      
      {showOtherInput && (
        <div className="other-input-container">
          <input
            type="text"
            placeholder="Enter new designation"
            value={newDesignation}
            onChange={(e) => setNewDesignation(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleNewDesignationSubmit();
              }
            }}
            className="department-input"
            autoFocus
          />
          <button
            type="button"
            className="submit-btn"
            onClick={handleNewDesignationSubmit}
          >
            Add
          </button>
          <button
            type="button"
            className="cancel-btn"
            onClick={() => {
              setShowOtherInput(false);
              setNewDesignation('');
            }}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
};

export default DesignationDropdown;
