import React from 'react';
import { Menu } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTimeGreeting } from '../../utils/date';

function Header() {
  const { profile, activePage, setSidebarOpen, setActivePage } = useApp();

  const firstName = profile?.name ? profile.name.trim().split(/\s+/)[0] : 'there';
  const initials = profile?.name
    ? profile.name
        .trim()
        .split(/\s+/)
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'FF';

  return (
    <header className="header">
      <div className="header-left">
        <button
          type="button"
          className="header-menu-btn"
          onClick={() => setSidebarOpen((p) => !p)}
          aria-label="Toggle navigation menu"
        >
          <Menu size={20} />
        </button>
        <div className="header-breadcrumb">
          <span className="header-app-name">FocusFlow</span>
          <span className="header-sep" aria-hidden="true">/</span>
          <span className="header-page-name">{activePage}</span>
        </div>
      </div>

      <div className="header-right">
        <span className="header-greeting">{getTimeGreeting()}, {firstName}</span>
        <button
          type="button"
          className="header-profile-btn"
          onClick={() => setActivePage('Profile')}
          aria-label="Open profile"
          title="Profile"
        >
          {initials}
        </button>
      </div>
    </header>
  );
}

export default Header;
