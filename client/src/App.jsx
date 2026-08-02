import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Navbar from './components/Navbar';
import ToastContainer from './components/Toast';
import HomePage from './pages/HomePage';
import UploadPage from './pages/UploadPage';
import ProcessingPage from './pages/ProcessingPage';
import DashboardPage from './pages/DashboardPage';
import AnalyticsPage from './pages/AnalyticsPage';
import VendorsPage from './pages/VendorsPage';
import ScanPage from './pages/ScanPage';
import ContactPage from './pages/ContactPage';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <div className="hero-bg" style={{ minHeight: '100vh' }}>
          <Navbar />
          <main style={{ paddingBottom: 40 }}>
            <Routes>
              <Route path="/home"       element={<HomePage />} />
              <Route path="/upload"     element={<UploadPage />} />
              <Route path="/processing" element={<ProcessingPage />} />
              <Route path="/dashboard"  element={<DashboardPage />} />
              <Route path="/analytics"  element={<AnalyticsPage />} />
              <Route path="/vendors"    element={<VendorsPage />} />
              <Route path="/scan"       element={<ScanPage />} />
              <Route path="/contact"    element={<ContactPage />} />
              {/* Legacy redirect: old / → home */}
              <Route path="/"           element={<Navigate to="/home" replace />} />
              <Route path="*"           element={<Navigate to="/home" replace />} />
            </Routes>
          </main>
          <ToastContainer />
        </div>
      </BrowserRouter>
    </AppProvider>
  );
}
