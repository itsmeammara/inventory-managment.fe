import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './DepartmentDropdown.css';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

const DepartmentDropdown = ({ value, onChange, placeholder = "Select Department" }) => {
  const [departments, setDepartments] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [showOtherInput, setShowOtherInput] = useState(false);
  const [newDepartment, setNewDepartment] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  // Predefined departments
  const predefinedDepartments = [
    'Administration',
    'Human Resource',
    'Finance',
    'Information Technology',
    'Legal',
    'Media Affairs',
    'Registrar',
    'Consumer Affairs',
    'Licensing',
    'Technical',
    'Tariff',
    'M&E',
    'Standards',
    'C&I',
    'O&M',
    'Health & Safety',
    'CTBCM',
    'Chairman Office',
    'CAD-Faisalabad',
    'CAD-Peshawar',
    'CAD-Lahore',
    'CAD-Karachi',
    'CAD-Quetta',
    'CAD-Sukkur',
    'CAD-Hyderabad',
    'CAD-Multan',
    'CAD-Gujranwala',
    'CAD-Gwadar',
    'Appellate Tribunal',
    'Office of Chairman',
    'Office of Member Law',
    'Office of Member Tariff',
    'Office of Member Licensing',
    'Office of Member Technical'
  ];

  useEffect(() => {
    setDepartments(predefinedDepartments);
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

  const handleDepartmentSelect = (department) => {
    onChange(department);
    setSearchTerm('');
    setShowDropdown(false);
    setShowOtherInput(false);
    setNewDepartment('');
    setSelectedIndex(-1);
  };

  const handleKeyDown = (e) => {
    const filteredDepartments = getFilteredDepartments();
    
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < filteredDepartments.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < filteredDepartments.length) {
          handleDepartmentSelect(filteredDepartments[selectedIndex]);
        } else if (searchTerm.trim()) {
          handleDepartmentSelect(searchTerm.trim());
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

  const handleNewDepartmentSubmit = () => {
    if (newDepartment.trim()) {
      onChange(newDepartment.trim());
      setShowOtherInput(false);
      setNewDepartment('');
    }
  };

  const getFilteredDepartments = () => {
    if (!searchTerm.trim()) {
      return departments;
    }
    return departments.filter(dept =>
      dept.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const filteredDepartments = getFilteredDepartments();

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
          {filteredDepartments.length > 0 ? (
            filteredDepartments.map((dept, index) => (
              <div
                key={index}
                className={`dropdown-item ${index === selectedIndex ? 'selected' : ''}`}
                onClick={() => handleDepartmentSelect(dept)}
                onMouseEnter={() => setSelectedIndex(index)}
              >
                {dept}
              </div>
            ))
          ) : (
            <div className="dropdown-item no-results">No departments found</div>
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
            placeholder="Enter new department"
            value={newDepartment}
            onChange={(e) => setNewDepartment(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleNewDepartmentSubmit();
              }
            }}
            className="department-input"
            autoFocus
          />
          <button
            type="button"
            className="submit-btn"
            onClick={handleNewDepartmentSubmit}
          >
            Add
          </button>
          <button
            type="button"
            className="cancel-btn"
            onClick={() => {
              setShowOtherInput(false);
              setNewDepartment('');
            }}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
};

export default DepartmentDropdown;
