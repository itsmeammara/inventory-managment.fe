import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  FaHome,
  FaBox,
  FaUserCheck,
  FaTools,
  FaUndo,
  FaGavel,
  FaChartBar,
  FaUser,
  FaChevronLeft
} from 'react-icons/fa';

const navItems = [
  { name: 'Dashboard', path: '/dashboard', icon: FaHome },
  { name: 'Assets', path: '/assets', icon: FaBox },
  { name: 'Assignments', path: '/assignments', icon: FaUserCheck },
  { name: 'Repair', path: '/repair', icon: FaTools },
  { name: 'Return', path: '/return', icon: FaUndo },
  { name: 'Auction', path: '/auction', icon: FaGavel },
  { name: 'Reports', path: '/reports', icon: FaChartBar },
  { name: 'Admin Profile', path: '/admin-profile', icon: FaUser },
];

const Sidebar = ({ isOpen, onToggle }) => {
  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden"
          onClick={onToggle}
        ></div>
      )}

      {/* Sidebar */}
      <div className={`app-sidebar fixed left-0 top-0 h-full bg-gradient-to-b from-[#062822] via-[#0B3B32] to-[#071E1A] text-white shadow-2xl z-50 transition-all duration-300 ease-in-out border-r border-emerald-900/30 ${
        isOpen ? 'w-64' : 'w-20'
      }`}>
        
        {/* Logo Section */}
        <div className="flex items-center justify-center p-6 border-b border-emerald-800/40">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-white/95 backdrop-blur-sm rounded-xl flex items-center justify-center shadow-lg shadow-emerald-950/40 border border-emerald-400/30">
              <img 
                src="/nepra_logo.png" 
                alt="NEPRA Logo" 
                className="w-6 h-6 object-contain"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'block';
                }}
              />
              <div className="w-6 h-6 bg-emerald-600 rounded hidden items-center justify-center">
                <span className="text-white text-xs font-bold">N</span>
              </div>
            </div>
            {isOpen && (
              <div className="overflow-hidden">
                <h1 className="text-xl font-extrabold text-white tracking-wider whitespace-nowrap">NEPRA</h1>
                <p className="text-xs font-medium text-emerald-300/90 tracking-wide whitespace-nowrap">IT Asset Control</p>
              </div>
            )}
          </div>
        </div>

        {/* Sleek Floating Edge Toggle Button */}
        <button
          onClick={onToggle}
          title={isOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          aria-label={isOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          className="absolute -right-3.5 sm:-right-4 top-5 z-50 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#0B3B32] border border-emerald-400/60 text-emerald-200 hover:text-white hover:bg-emerald-800 hover:border-emerald-300 hover:scale-105 active:scale-95 shadow-lg shadow-emerald-950/60 transition-all duration-200 flex items-center justify-center cursor-pointer group focus:outline-none focus:ring-2 focus:ring-emerald-400/50"
        >
          <FaChevronLeft
            className={`w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-300 group-hover:text-white transition-transform duration-300 ease-in-out ${
              isOpen ? 'rotate-0' : 'rotate-180'
            }`}
          />
        </button>

        {/* Navigation */}
        <nav className="mt-8 px-4">
          <ul className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.name}>
                  <NavLink
                    to={item.path}
                    className={({ isActive }) => `
                      flex items-center px-4 py-3 rounded-xl transition-all duration-200 group relative font-medium
                      ${isActive 
                        ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-600 text-white shadow-lg shadow-emerald-500/30 transform scale-105 font-bold' 
                        : 'text-emerald-100/70 hover:text-white hover:bg-emerald-900/40 hover:backdrop-blur-sm'
                      }
                    `}
                    title={!isOpen ? item.name : ''}
                  >
                    {({ isActive }) => (
                      <>
                        <div className={`flex items-center justify-center w-5 h-5 ${isActive ? 'text-white' : 'text-emerald-300/80 group-hover:text-emerald-100'} transition-colors duration-200`}>
                          <Icon className="text-lg" />
                        </div>
                        
                        {isOpen && (
                          <span className="ml-4 font-medium whitespace-nowrap overflow-hidden">
                            {item.name}
                          </span>
                        )}

                        {/* Active Indicator */}
                        {isActive && (
                          <div className="absolute right-2 w-2 h-2 bg-emerald-300 rounded-full shadow-[0_0_8px_#34d399]"></div>
                        )}

                        {/* Tooltip for collapsed state */}
                        {!isOpen && (
                          <div className="absolute left-full ml-2 px-3 py-2 bg-slate-900 border border-emerald-500/30 text-white text-sm rounded-lg shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-50">
                            {item.name}
                            <div className="absolute left-0 top-1/2 transform -translate-y-1/2 -translate-x-1 w-2 h-2 bg-slate-900 border-l border-b border-emerald-500/30 rotate-45"></div>
                          </div>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Bottom Section */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-emerald-800/40 bg-gradient-to-t from-[#062822] to-transparent">
          {isOpen ? (
            <div className="text-center">
              <p className="text-xs text-emerald-300/60 mb-2 font-mono">v1.0.0 · IT Operations</p>
              <div className="flex items-center justify-center space-x-2">
                <div className="w-2.5 h-2.5 bg-emerald-400 rounded-full shadow-[0_0_8px_#10b981] animate-pulse"></div>
                <p className="text-xs font-semibold text-emerald-200">System Online</p>
              </div>
            </div>
          ) : (
            <div className="flex justify-center">
              <div className="w-2.5 h-2.5 bg-emerald-400 rounded-full shadow-[0_0_8px_#10b981] animate-pulse"></div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Spacer */}
      <div className={`transition-all duration-300 ${isOpen ? 'ml-64' : 'ml-20'} md:block hidden`}></div>
    </>
  );
};

export default Sidebar;