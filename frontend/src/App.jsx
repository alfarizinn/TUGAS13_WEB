import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Beranda from './pages/Beranda';
import { fetchJobs } from './utils/jobsApi';

const Lowongan = lazy(() => import('./pages/Lowongan'));
const Perusahaan = lazy(() => import('./pages/Perusahaan'));
const LoginPelamar = lazy(() => import('./pages/LoginPelamar'));
const LoginPerusahaan = lazy(() => import('./pages/LoginPerusahaan'));
const ProfilePelamar = lazy(() => import('./pages/ProfilePelamar'));
const DashboardPerusahaan = lazy(() => import('./pages/DashboardPerusahaan'));

function PageLoader() {
  return (
    <div className="py-16 text-center text-xs sm:text-sm text-slate-500">
      Memuat halaman...
    </div>
  );
}

function AppContent() {
  const location = useLocation();

  const [jobs, setJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [jobsError, setJobsError] = useState(null);

  const loadJobs = useCallback(async () => {
    try {
      setLoadingJobs(true);
      setJobsError(null);
      const apiJobs = await fetchJobs();
      setJobs(apiJobs);
    } catch (err) {
      console.error('Gagal memuat lowongan dari backend NestJS:', err);
      setJobsError(err.message || 'Gagal terhubung ke server backend.');
    } finally {
      setLoadingJobs(false);
    }
  }, []);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  const isDedicatedAuthOrDashboard =
    location.pathname === '/login-pelamar' ||
    location.pathname === '/login-perusahaan' ||
    location.pathname === '/company-dashboard';

  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC] text-[#0F172A] font-sans antialiased">
      {!isDedicatedAuthOrDashboard && <Navbar />}

      <main className="flex-grow">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Beranda jobs={jobs} loadingJobs={loadingJobs} />} />
            <Route
              path="/jobs"
              element={
                <Lowongan
                  jobs={jobs}
                  loadingJobs={loadingJobs}
                  jobsError={jobsError}
                  onRefreshJobs={loadJobs}
                />
              }
            />
            <Route path="/companies" element={<Perusahaan />} />
            <Route path="/login-pelamar" element={<LoginPelamar />} />
            <Route path="/login-perusahaan" element={<LoginPerusahaan />} />
            <Route path="/profile" element={<ProfilePelamar />} />
            <Route
              path="/company-dashboard"
              element={<DashboardPerusahaan onJobsMutated={loadJobs} />}
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>

      {!isDedicatedAuthOrDashboard && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
}
