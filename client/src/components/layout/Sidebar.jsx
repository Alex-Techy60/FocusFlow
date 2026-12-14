import React from 'react';
import {
  LayoutDashboard,
  CheckSquare,
  Tags,
  Clock,
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Zap,
  LogOut,
  LogIn,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const NAV_ITEMS = [
  { id: 'Dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { id: 'My Tasks', icon: CheckSquare, label: 'My Tasks' },
  { id: 'Categories', icon: Tags, label: 'Categories' },
  { id: 'Sessions', icon: Clock, label: 'Sessions' },
  { id: 'Progress', icon: BarChart3, label: 'Progress' },
  { id: 'History', icon: CalendarDays, label: 'History' },
];

function Sidebar() {
  const {
    activePage,
    setActivePage,
    sidebarOpen,
    setSidebarOpen,
    profile,
    authStatus,
    setShowAuthModal,
    logout,
  } = useApp();

  const initials = profile?.name
    ? profile.name
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'FF';

  const handleNav = (page) => {
    setActivePage(page);
    if (window.innerWidth <= 768) {
      setSidebarOpen(false);
    }
  };

  return (
    <>
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar ${sidebarOpen ? 'sidebar-open' : 'sidebar-collapsed'}`}
        aria-label="Sidebar"
      >
        <div className="sidebar-brand">
          <div className="sidebar-brand-mark" aria-hidden="true">
            <Zap size={18} strokeWidth={2.5} />
          </div>
          {sidebarOpen && (
            <div className="sidebar-brand-text">
              <span className="sidebar-logo-text">FocusFlow</span>
              <span className="sidebar-logo-sub">Productivity Suite</span>
            </div>
          )}
          <button
            type="button"
            className="sidebar-toggle-btn"
            onClick={() => setSidebarOpen((p) => !p)}
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-expanded={sidebarOpen}
            title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {sidebarOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <ul className="sidebar-list">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`sidebar-item ${isActive ? 'sidebar-item-active' : ''}`}
                    onClick={() => handleNav(item.id)}
                    title={!sidebarOpen ? item.label : undefined}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <Icon size={18} className="sidebar-item-icon" aria-hidden="true" />
                    {sidebarOpen && <span className="sidebar-item-label">{item.label}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className={`sidebar-profile-btn ${activePage === 'Profile' ? 'sidebar-item-active' : ''}`}
            onClick={() => handleNav('Profile')}
            title={!sidebarOpen ? 'Profile' : undefined}
            aria-current={activePage === 'Profile' ? 'page' : undefined}
          >
            <div className="sidebar-avatar">{initials}</div>
            {sidebarOpen && (
              <div className="sidebar-profile-info">
                <span className="sidebar-profile-name">
                  {profile?.name || 'Set up profile'}
                </span>
                <span className="sidebar-profile-role">
                  {profile?.profession || 'Personal workspace'}
                </span>
              </div>
            )}
          </button>

          {authStatus === 'authenticated' ? (
            <button
              type="button"
              className="sidebar-logout-btn"
              onClick={logout}
              title={!sidebarOpen ? 'Sign Out' : undefined}
            >
              <LogOut size={16} aria-hidden="true" />
              {sidebarOpen && <span>Sign Out</span>}
            </button>
          ) : (
            <button
              type="button"
              className="sidebar-login-btn"
              onClick={() => setShowAuthModal(true)}
              title={!sidebarOpen ? 'Sign In' : undefined}
            >
              <LogIn size={16} aria-hidden="true" />
              {sidebarOpen && <span>Sign In</span>}
            </button>
          )}
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
