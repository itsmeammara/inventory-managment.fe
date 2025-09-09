import React from 'react';
import { NavLink } from 'react-router-dom';
import './sidebar.css';

const navItems = [
  { name: 'Dashboard', path: '/dashboard' },
  { name: 'Assets', path: '/assets' },
  { name: 'Assignments', path: '/assignments' },
  { name: 'Repair', path: '/repair' },
  { name: 'Return', path: '/return' },
  { name: 'Auction', path: '/auction' },
  { name: 'Reports', path: '/reports' },
];

const Sidebar = ({ isOpen }) => {
  return (
    <div className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="logo-space">
        <img src="/nepra_logo.png" alt="nepra logo" className="logo-image" />
      </div>
      <div className="sidebar-title">IT Asset Control</div>
      <nav>
        {navItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) => `sidebar-item${isActive ? ' active' : ''}`}
            title={item.name}
          >
            {item.name}
          </NavLink>
        ))}
      </nav>
    </div>
  );
};

export default Sidebar;
