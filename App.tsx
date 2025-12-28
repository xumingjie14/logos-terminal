import React, { useState, useEffect } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import { CmePage, FedPage, BlsPage } from './pages/PortalPage';
import CalendarPage from './pages/CalendarPage';
import SuperChartPage from './pages/SuperChartPage';
import LoginPage from './pages/LoginPage';
import { authService } from './services/authService';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isChecking, setIsChecking] = useState<boolean>(true);

  useEffect(() => {
    // MODIFICATION: We do NOT auto-login (setIsAuthenticated(true)) even if session exists.
    // This forces the User to see the Login Page / Boot Sequence every time.
    // The "Remember Me" functionality will now just pre-fill the username in the Login Form.
    setIsChecking(false);
  }, []);

  if (isChecking) {
    return <div className="fixed inset-0 bg-black" />;
  }

  if (!isAuthenticated) {
    return <LoginPage onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  return (
    <HashRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/super-chart" element={<SuperChartPage />} />
          <Route path="/cme" element={<CmePage />} />
          <Route path="/fed" element={<FedPage />} />
          <Route path="/bls" element={<BlsPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
};

export default App;