import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import useWindowSize from '../utils/useWindowSize';


const Layout = () => {
  const { width } = useWindowSize();
  const [sidebarOpen, setSidebarOpen] = useState(width > 767);

  useEffect(() => {
    // Auto-close sidebar on small screens
    if (width <= 767) {
      setSidebarOpen(false);
    } else {
      setSidebarOpen(true);
    }
  }, [width]);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className="app-layout" style={{ display: 'flex', height: '100vh', flexDirection: 'column' }}>
      <div className="app-frame" style={{ display: 'flex', height: '100%' }}>
        <Sidebar isOpen={sidebarOpen} onToggle={toggleSidebar} />
        {sidebarOpen && <div className="sidebar-backdrop md:hidden fixed inset-0 z-40 bg-black/50 backdrop-blur-sm" onClick={toggleSidebar} />}
        <div
          className={`main-content ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}
          style={{
            flexGrow: 1,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <Header toggleSidebar={toggleSidebar} sidebarOpen={sidebarOpen} />
          <main className="app-main bg-slate-100/90 dark:bg-[#060D13] bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(16,185,129,0.08),rgba(255,255,255,0))] dark:bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(16,185,129,0.12),rgba(6,13,19,0))] transition-colors duration-200" style={{ flexGrow: 1, padding: 0, overflow: 'auto' }}>
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};

export default Layout;
