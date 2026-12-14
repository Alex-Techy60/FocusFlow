import React from 'react';
import { Menu, LogIn, Cloud, HardDrive } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTimeGreeting } from '../../utils/date';
import { Badge, Button } from '../ui';

function Header() {
  const {
    profile,
    activePage,
    setSidebarOpen,
    setActivePage,
    authStatus,
    setShowAuthModal,
  } = useApp();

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

  const isAuthenticated = authStatus === 'authenticated';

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
        <Badge variant={isAuthenticated ? 'success' : 'neutral'}>
          {isAuthenticated ? <Cloud size={12} /> : <HardDrive size={12} />}
          <span>{isAuthenticated ? 'Cloud Synced' : 'Local Guest'}</span>
        </Badge>
        <span className="header-greeting">{getTimeGreeting()}, {firstName}</span>
        {!isAuthenticated && (
          <Button variant="primary" size="sm" onClick={() => setShowAuthModal(true)}>
            <LogIn size={14} />
            <span>Sign In</span>
          </Button>
        )}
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
