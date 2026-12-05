import React, { useState, useEffect, useRef } from 'react';
import { FaChevronDown, FaSearch, FaPlus, FaTimes, FaCheck, FaUser } from 'react-icons/fa';

const PREDEFINED_DESIGNATIONS = [
  'Addl. Director', 'HSE', 'Deputy Director', 'ALA', 'Assistant Director', 'Account Officer',
  'Sr. Protocol Officer', 'Web Master', 'Protocol Officer', 'Sr. Librarian', 'Media Officer',
  'Private Secretary', 'Record Officer', 'Audit Officer', 'Admin. Officer', 'Technical Officer',
  'Sr. Executive Secretary', 'Executive Secretary', 'Technical Assistant', 'Director General',
  'Assistant Database Administrator', 'Personal Assistant', 'Sr. Computer Operator', 'Sr. Caretaker',
  'Office Assistant', 'Medical Assistant', 'Junior Executive', 'Sr. Front Desk Executive',
  'Front Desk Executive', 'Control Room Operator', 'Addl. DG', 'Sub-Engineer (Civil)',
  'Sub-Engineer (HVAC)', 'Sub-Engineer (E&M)', 'Sr. Security Officer', 'Baggage Scanner Operator',
  'Office Boy', 'Qasid', 'Naib Qasid', 'R&I Supervisor', 'R&I Clerk', 'Director',
  'Sr. Dispatch Rider', 'Dispatch Rider', 'Sr. Driver', 'Driver', 'Transport Supervisor',
  'Dispatch Supervisor', 'BMS Technician', 'Sr. Security Guard', 'Security Guard', 'Sanitary Worker',
  'Registrar', 'Photocopier Operator', 'Lift Operator', 'Sr. Gardener', 'Gardener',
  'Generator Operator', 'Machine Room Technician', 'Plumber', 'Painter', 'Electrician',
  'Fire Watcher', 'Legal Advisor', 'Aya/Maid', 'Chowkidar', 'Carpenter', 'Imam Khateeb',
  'Tea Boy', 'Mason', 'Helper', 'Contingent Employee', 'Sr. Sweeper', 'Sweeper',
  'Sr. Advisor', 'Intern', 'Sr. Legal Advisor', 'Sr. R&I Clerk', 'Sr. Photocopier',
  'Sr. Lift Operator', 'Sr. Aya', 'Sr. Office Boy cum Chowkidar', 'Sr. Generator Operator',
  'Sr. Electrician', 'Supervisor', 'Advisor', 'Worker', 'DLA'
];

const DesignationDropdown = ({
  value = '',
  onChange,
  placeholder = "Select Designation",
  required = false,
  disabled = false,
  error = ''
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [showOtherInput, setShowOtherInput] = useState(() =>
    Boolean(value && !PREDEFINED_DESIGNATIONS.includes(value))
  );
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (value && !PREDEFINED_DESIGNATIONS.includes(value)) {
      setShowOtherInput(true);
    }
  }, [value]);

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
    setShowOtherInput(false);
    onChange(newSearchTerm);
  };

  const handleDesignationSelect = (designation) => {
    onChange(designation);
    setSearchTerm('');
    setShowDropdown(false);
    setShowOtherInput(false);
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
    setSearchTerm('');
    setSelectedIndex(-1);
    if (value && PREDEFINED_DESIGNATIONS.includes(value)) {
      onChange('');
    }
  };

  const getFilteredDesignations = () => {
    if (!searchTerm.trim()) {
      return PREDEFINED_DESIGNATIONS;
    }
    return PREDEFINED_DESIGNATIONS.filter(designation =>
      designation.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const filteredDesignations = getFilteredDesignations();

  const handleInputFocus = () => {
    if (disabled) return;
    setShowDropdown(true);
    setSelectedIndex(-1);
  };

  const handleToggleClick = () => {
    if (disabled) return;
    setShowDropdown(!showDropdown);
    if (!showDropdown) {
      inputRef.current?.focus();
    }
  };

  return (
    <div className="relative w-full" ref={dropdownRef}>
      {/* Main Input */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <FaUser className="text-gray-400 dark:text-slate-400 text-sm" />
        </div>
        <input
          ref={inputRef}
          type="text"
          placeholder={placeholder}
          value={showOtherInput && !showDropdown ? 'Other (Specify)' : value}
          onChange={handleSearchChange}
          onFocus={handleInputFocus}
          onKeyDown={handleKeyDown}
          required={required && !showOtherInput}
          disabled={disabled}
          className={`w-full pl-10 pr-10 py-3 border rounded-lg focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 placeholder-gray-500 dark:placeholder-slate-400 transition-all duration-200 ${
            error ? 'border-red-500 dark:border-red-500' : 'border-gray-300 dark:border-slate-700'
          } ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
          autoComplete="off"
        />
        <button
          type="button"
          onClick={handleToggleClick}
          disabled={disabled}
          className="absolute inset-y-0 right-0 pr-3 flex items-center disabled:opacity-50"
        >
          <FaChevronDown className={`text-gray-400 dark:text-slate-400 text-sm transition-transform duration-200 ${showDropdown ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Dropdown List */}
      {showDropdown && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-700 rounded-lg shadow-lg max-h-60 overflow-auto text-slate-900 dark:text-slate-100">
          {/* Search Header */}
          {searchTerm && (
            <div className="px-3 py-2 bg-gray-50 dark:bg-slate-900/60 border-b border-gray-200 dark:border-slate-700 text-sm text-gray-600 dark:text-slate-300">
              <div className="flex items-center space-x-2">
                <FaSearch className="text-gray-400" />
                <span>Search results for "{searchTerm}"</span>
              </div>
            </div>
          )}

          {/* Designation Options */}
          {filteredDesignations.length > 0 ? (
            <>
              {filteredDesignations.map((designation, index) => (
                <div
                  key={designation}
                  className={`px-4 py-3 cursor-pointer transition-colors duration-150 flex items-center justify-between ${
                    index === selectedIndex 
                      ? 'bg-emerald-50 dark:bg-slate-700 text-emerald-900 dark:text-emerald-200' 
                      : 'hover:bg-gray-100 dark:hover:bg-slate-700 text-gray-900 dark:text-slate-100'
                  }`}
                  onClick={() => handleDesignationSelect(designation)}
                  onMouseEnter={() => setSelectedIndex(index)}
                >
                  <span className="font-medium">{designation}</span>
                  {value === designation && (
                    <FaCheck className="text-emerald-600 dark:text-emerald-400 text-sm" />
                  )}
                </div>
              ))}
              
              {/* Separator */}
              <div className="border-t border-gray-200 dark:border-slate-700"></div>
            </>
          ) : (
            <div className="px-4 py-3 text-gray-500 dark:text-slate-400 text-center">
              <div className="flex flex-col items-center space-y-2">
                <FaSearch className="text-gray-300 dark:text-slate-600 text-lg" />
                <span className="text-sm">No designations found</span>
              </div>
            </div>
          )}
          
          {/* Other (Specify) Option */}
          <div 
            className="px-4 py-3 cursor-pointer hover:bg-emerald-50 dark:hover:bg-slate-700 text-emerald-700 dark:text-emerald-400 font-semibold border-t border-gray-200 dark:border-slate-700 flex items-center space-x-2 transition-colors"
            onClick={handleOtherSelect}
          >
            <FaPlus className="text-xs" />
            <span>Other (Specify)</span>
          </div>
        </div>
      )}
      
      {/* Inline Custom Designation Input */}
      {showOtherInput && (
        <div className="mt-2 flex items-center gap-2">
          <input
            type="text"
            placeholder="Enter custom designation..."
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            required={required}
            disabled={disabled}
            className="w-full px-3.5 py-2.5 text-sm border border-emerald-400/70 dark:border-emerald-500/40 rounded-lg focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 focus:outline-none bg-white dark:bg-slate-800 text-gray-900 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-400 transition-all duration-200"
            autoFocus
          />
          <button
            type="button"
            onClick={() => {
              setShowOtherInput(false);
              if (value && !PREDEFINED_DESIGNATIONS.includes(value)) {
                onChange('');
              }
            }}
            disabled={disabled}
            title="Cancel custom designation"
            className="p-2.5 rounded-lg border border-gray-300 dark:border-slate-700 text-gray-500 dark:text-slate-400 bg-white dark:bg-slate-800 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
          >
            <FaTimes className="text-xs" />
          </button>
        </div>
      )}

      {error && (
        <p className="mt-1 text-xs text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
};

export default DesignationDropdown;