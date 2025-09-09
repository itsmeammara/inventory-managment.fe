import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import './Header.css';

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/assets': 'Assets',
  '/assignments': 'Assignments',
  '/repair': 'Repairs',
  '/reports': 'Reports',
  '/ReturnPage': 'Returns',
  '/Auction': 'Auction',
};

const Header = ({ toggleSidebar, sidebarOpen }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const currentPath = location.pathname.toLowerCase();
  const pageTitle = pageTitles[currentPath] || '';

  const toggleDropdown = () => {
    setDropdownOpen(!dropdownOpen);
  };

  const handleMenuClick = (option) => {
    setDropdownOpen(false);
    if (option === 'Logout') {
      // Implement logout logic here
      alert('Logged out');
      navigate('/login');
    } else if (option === 'Profile') {
      navigate('/profile');
    }
  };

  return (
    <header className="app-header">
      <button className="sidebar-toggle" onClick={toggleSidebar} aria-label="Toggle sidebar">
        {sidebarOpen ? '\u2630' /*icon */ : '\u2630' /* Hamburger icon */}
      </button>
      <div className="page-title">{pageTitle}</div>
      <div className="user-profile" onClick={toggleDropdown} tabIndex={0} onBlur={() => setDropdownOpen(false)}>
        <div className="avatar">U</div>
        <div className="user-name">User</div>
        {dropdownOpen && (
          <ul className="dropdown-menu">
            <li onClick={() => handleMenuClick('Profile')}>Profile</li>
            <li onClick={() => handleMenuClick('/')}>Logout</li>
          </ul>
        )}
      </div>
    </header>
  );
};

export default Header;
