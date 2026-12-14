import React from 'react';
import { Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/layout/Layout';
import { ToastContainer } from './components/ui/ToastContainer';
import { Alert, Button } from './components/ui';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import MyTasks from './pages/MyTasks';
import Categories from './pages/Categories';
import Sessions from './pages/Sessions';
import Progress from './pages/Progress';
import History from './pages/History';
import Profile from './pages/Profile';
import './App.css';

const PAGE_MAP = {
  Dashboard: <Dashboard />,
  'My Tasks': <MyTasks />,
  Categories: <Categories />,
  Sessions: <Sessions />,
  Progress: <Progress />,
  History: <History />,
  Profile: <Profile />,
};

function AppContent() {
  const { authStatus, dataLoading, dataError, retrySync, activePage } = useApp();

  if (authStatus === 'loading') {
    return (
      <div className="app-loading-screen">
        <Loader2 size={28} className="ui-spinner" color="var(--color-brand-600)" />
        <span>Loading FocusFlow...</span>
      </div>
    );
  }

  if (authStatus === 'unauthenticated') {
    return (
      <>
        <AuthPage />
        <ToastContainer />
      </>
    );
  }

  return (
    <Layout>
      {dataError && (
        <div className="page-container" style={{ marginBottom: 'var(--space-4)' }}>
          <Alert variant="error" icon={<AlertCircle size={18} />}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <span>{dataError}</span>
              <Button variant="secondary" size="sm" onClick={retrySync}>
                <RefreshCw size={14} />
                <span>Retry</span>
              </Button>
            </div>
          </Alert>
        </div>
      )}
      {dataLoading ? (
        <div className="app-loading-inline">
          <Loader2 size={22} className="ui-spinner" color="var(--color-brand-600)" />
          <span>Syncing workspace...</span>
        </div>
      ) : (
        PAGE_MAP[activePage] || <Dashboard />
      )}
    </Layout>
  );
}

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
