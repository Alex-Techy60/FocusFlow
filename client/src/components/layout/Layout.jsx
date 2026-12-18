import React, { useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { ToastContainer } from '../ui/ToastContainer';
import Header from './Header';
import Sidebar from './Sidebar';
import './Layout.css';

function Layout({ children }) {
  const { sidebarOpen, setSidebarOpen } = useApp();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && sidebarOpen && window.innerWidth <= 768) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sidebarOpen, setSidebarOpen]);

  return (
    <div className={`app-layout ${sidebarOpen ? 'layout-sidebar-open' : 'layout-sidebar-collapsed'}`}>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Sidebar />
      <div className="layout-body">
        <Header />
        <main id="main-content" className="main-content" tabIndex={-1}>
          {children}
        </main>
      </div>
      <ToastContainer />
    </div>
  );
}

export default Layout;
