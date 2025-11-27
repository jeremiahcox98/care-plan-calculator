import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, Link } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import CarePlanWizard from './pages/CarePlanWizard';
import AdminPanel from './pages/AdminPanel';
import CarePlanDetail from './pages/CarePlanDetail';
import InsuranceContracts from './pages/InsuranceContracts';
import logoWhite from './assets/logo-white.svg';
import './App.css';

// Sidebar Component
const Sidebar = () => {
  const location = useLocation();
  
  return (
    <div className="sidebar">
      <div className="brand">
        <img src={logoWhite} alt="Mason Chiropractic" className="brand-logo" style={{ width: '100%', maxWidth: '180px', background: 'transparent' }} />
      </div>
      <nav className="nav-links">
        <Link to="/" className={`nav-link ${location.pathname === '/' ? 'active' : ''}`}>
          <span className="nav-icon">📊</span>
          <span>Dashboard</span>
        </Link>
        <Link to="/wizard" className={`nav-link ${location.pathname === '/wizard' ? 'active' : ''}`}>
          <span className="nav-icon">✨</span>
          <span>New Care Plan</span>
        </Link>
        <Link to="/admin" className={`nav-link ${location.pathname === '/admin' ? 'active' : ''}`}>
          <span className="nav-icon">⚙️</span>
          <span>Admin Panel</span>
        </Link>
        <Link to="/insurance" className={`nav-link ${location.pathname === '/insurance' ? 'active' : ''}`}>
          <span className="nav-icon">🏥</span>
          <span>Insurance Contracts</span>
        </Link>
      </nav>
    </div>
  );
};

// Layout Component
const Layout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        {children}
      </main>
    </div>
  );
};

function App() {
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    // Check if electronAPI is available
    if (typeof window !== 'undefined' && window.electronAPI) {
      // Initialize default services on first load
      window.electronAPI.initializeServices()
        .then(() => {
          setInitialized(true);
        })
        .catch((error) => {
          console.error('Error initializing services:', error);
          setInitialized(true); // Still allow app to load
        });
    } else {
      // If not in Electron, just set initialized to true
      console.warn('electronAPI not available - running in browser mode');
      setInitialized(true);
    }
  }, []);

  if (!initialized) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#F3F6F9' }}>
        <div>Loading...</div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/wizard" element={<CarePlanWizard />} />
          <Route path="/admin" element={<AdminPanel />} />
          <Route path="/insurance" element={<InsuranceContracts />} />
          <Route path="/care-plan/:id" element={<CarePlanDetail />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
