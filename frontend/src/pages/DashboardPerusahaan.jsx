import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { safeGetStorageItem, safeSetStorageItem } from '../utils/storage';
import { getAuthToken } from '../utils/apiClient';
import {
  fetchCompanyApplicationsApi,
  updateApplicationStageApi,
  mapApiApplicationToCompanyApplicant,
} from '../utils/applicationsApi';
import {
  fetchJobs,
  createJob,
  updateJob,
  deleteJob,
  mapApiJobToCompanyJob,
  mapCompanyJobToApiPayload,
} from '../utils/jobsApi';
import RincianKandidat from '../components/RincianKandidat';
import FormulirEditLowongan from '../components/FormulirEditLowongan';
import TabelLowonganPerusahaan from '../components/TabelLowonganPerusahaan';
import FormulirPasangLowongan from '../components/FormulirPasangLowongan';

const VALID_TABS = new Set(['dashboard', 'jobs', 'create-job', 'applicants', 'profile']);

const STAGES = [
  { key: 'baru', label: 'Terkirim / Baru', color: 'border-blue-400 bg-blue-50/50 text-blue-700', badge: 'bg-blue-100 text-blue-700' },
  { key: 'review', label: 'Di-review', color: 'border-amber-400 bg-amber-50/50 text-amber-700', badge: 'bg-amber-100 text-amber-700' },
  { key: 'interview', label: 'Interview', color: 'border-purple-400 bg-purple-50/50 text-purple-700', badge: 'bg-purple-100 text-purple-700' },
  { key: 'diterima', label: 'Diterima', color: 'border-emerald-400 bg-emerald-50/50 text-emerald-700', badge: 'bg-emerald-100 text-emerald-700' },
  { key: 'ditolak', label: 'Ditolak', color: 'border-rose-300 bg-rose-50/50 text-rose-700', badge: 'bg-rose-100 text-rose-700' },
];

function getStageLabel(stageKey) {
  const found = STAGES.find((s) => s.key === stageKey);
  return found ? found.label : stageKey;
}

function getInitialCompanyProfile(user) {
  const saved = safeGetStorageItem('ayokerja_current_company', null);
  if (saved && typeof saved === 'object' && (!user?.email || saved.email === user.email)) {
    return saved;
  }

  const rawName = user?.namaPerusahaan;
  const emailPrefix = user?.email?.split('@')[0];
  const isUsername = rawName === 'daniramadh47' || (emailPrefix && rawName === emailPrefix);

  return {
    name: rawName && !isUsername ? rawName : 'Perusahaan Mitra',
    email: user?.email || 'recruitment@perusahaan.co.id',
    industry: user?.industri || 'Teknologi Informasi & SaaS',
    employeeSize: user?.ukuranKaryawan || '50 - 200 Karyawan',
    address: user?.lokasi || 'Jakarta, Indonesia',
    website: user?.website || '',
    linkedin: user?.linkedin || '',
    instagram: user?.instagram || '',
    description:
      user?.deskripsi ||
      'Perusahaan mitra resmi yang membuka peluang karir melalui platform rekrutmen AYOKERJA!.',
    logo: user?.logo || '/assets/logo.png',
    banner: user?.banner || 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
  };
}

function filterApplicantsList(applicants, filterJobId, searchQuery) {
  const normalizedQuery = searchQuery.toLowerCase();
  return applicants.filter((app) => {
    const matchJob = filterJobId === 'all' || String(app.jobId) === String(filterJobId);
    const matchSearch =
      app.name.toLowerCase().includes(normalizedQuery) ||
      app.jobTitle.toLowerCase().includes(normalizedQuery) ||
      app.skills.some((s) => s.toLowerCase().includes(normalizedQuery));
    return matchJob && matchSearch;
  });
}

function buildUpdatedCompanyPayload(profileForm) {
  return {
    namaPerusahaan: profileForm.name,
    email: profileForm.email,
    industri: profileForm.industry,
    ukuranKaryawan: profileForm.employeeSize,
    lokasi: profileForm.address,
    website: profileForm.website,
    linkedin: profileForm.linkedin,
    instagram: profileForm.instagram,
    deskripsi: profileForm.description,
    logo: profileForm.logo,
    banner: profileForm.banner,
  };
}

export default function DashboardPerusahaan({ onJobsMutated }) {
  const { user, logout, updateCompanyProfile } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabFromUrl = searchParams.get('tab');

  const [activeTab, setActiveTab] = useState(() =>
    VALID_TABS.has(tabFromUrl) ? tabFromUrl : 'dashboard'
  );

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams(tab === 'dashboard' ? {} : { tab }, { replace: true });
  };

  useEffect(() => {
    const resolved = VALID_TABS.has(tabFromUrl) ? tabFromUrl : 'dashboard';
    setActiveTab((prev) => (prev !== resolved ? resolved : prev));
  }, [tabFromUrl]);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastVisible, setToastVisible] = useState(false);

  const showToast = (msg) => {
    setToastMessage(msg);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 3500);
  };

  const [companyProfile, setCompanyProfile] = useState(() => getInitialCompanyProfile(user));

  useEffect(() => {
    safeSetStorageItem('ayokerja_current_company', companyProfile);
  }, [companyProfile]);

  // State daftar lowongan dari backend NestJS (/jobs)
  const [jobs, setJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [jobsError, setJobsError] = useState(null);

  const loadCompanyJobs = async () => {
    try {
      setLoadingJobs(true);
      setJobsError(null);
      const apiJobs = await fetchJobs();
      setJobs(apiJobs.map(mapApiJobToCompanyJob));
    } catch (err) {
      console.error('Gagal memuat lowongan perusahaan dari backend:', err);
      setJobsError(err.message || 'Gagal terhubung ke server backend.');
    } finally {
      setLoadingJobs(false);
    }
  };

  useEffect(() => {
    void loadCompanyJobs();
  }, []);

  // State data pelamar dari backend (/applications/company)
  const [applicants, setApplicants] = useState([]);

  useEffect(() => {
    let isMounted = true;
    const loadCompanyApplicants = async () => {
      if (!getAuthToken()) return;
      try {
        const apiApps = await fetchCompanyApplicationsApi();
        if (isMounted) {
          setApplicants(apiApps.map(mapApiApplicationToCompanyApplicant));
        }
      } catch (err) {
        console.warn('Gagal memuat daftar pelamar dari backend:', err);
      }
    };
    void loadCompanyApplicants();
    return () => {
      isMounted = false;
    };
  }, []);

  // Modal edit lowongan
  const [editJobModalOpen, setEditJobModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [editJobError, setEditJobError] = useState('');

  const openEditJob = (job) => {
    setEditJobError('');
    setEditingJob({ ...job });
    setEditJobModalOpen(true);
  };

  const handleSaveEditedJob = async (e) => {
    e.preventDefault();
    setEditJobError('');

    if (!editingJob?.title?.trim()) {
      setEditJobError('Judul posisi lowongan wajib diisi.');
      return;
    }

    const minSal = Number(editingJob.minSalary) || 0;
    const maxSal = Number(editingJob.maxSalary) || 0;
    if (minSal < 0 || maxSal < 0) {
      setEditJobError('Nominal gaji tidak boleh bernilai negatif.');
      return;
    }
    if (maxSal > 0 && minSal > maxSal) {
      setEditJobError('Gaji maksimum tidak boleh lebih kecil dari gaji minimum.');
      return;
    }

    try {
      const payload = mapCompanyJobToApiPayload(editingJob, companyProfile);
      const updated = await updateJob(editingJob.id, payload);
      const mapped = mapApiJobToCompanyJob(updated);
      setJobs((prev) => prev.map((j) => (j.id === editingJob.id ? { ...editingJob, ...mapped } : j)));
      setEditJobModalOpen(false);
      showToast(`Perubahan lowongan "${editingJob.title}" berhasil disimpan!`);
      onJobsMutated?.();
    } catch (err) {
      setEditJobError(err.message || 'Gagal menyimpan perubahan lowongan.');
    }
  };

  const toggleJobStatus = async (id) => {
    const target = jobs.find((j) => j.id === id);
    if (!target) return;
    const nextIsClosed = target.status === 'Aktif';
    const nextStatus = nextIsClosed ? 'Ditutup' : 'Aktif';
    try {
      const updated = await updateJob(id, { isClosed: nextIsClosed });
      const mapped = mapApiJobToCompanyJob(updated);
      setJobs((prev) => prev.map((j) => (j.id === id ? { ...j, ...mapped, status: nextStatus } : j)));
      showToast(`Status lowongan diubah menjadi "${nextStatus}"`);
      onJobsMutated?.();
    } catch (err) {
      showToast(`Gagal mengubah status: ${err.message}`);
    }
  };

  const handleDeleteJob = async (id, title) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus lowongan "${title}"?`)) return;
    try {
      await deleteJob(id);
      setJobs((prev) => prev.filter((j) => j.id !== id));
      showToast(`Lowongan "${title}" berhasil dihapus.`);
      onJobsMutated?.();
    } catch (err) {
      showToast(`Gagal menghapus lowongan: ${err.message}`);
    }
  };

  // State seleksi pelamar
  const [atsViewMode, setAtsViewMode] = useState('kanban');
  const [atsFilterJobId, setAtsFilterJobId] = useState('all');
  const [atsSearchQuery, setAtsSearchQuery] = useState('');
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [candidateModalOpen, setCandidateModalOpen] = useState(false);

  const filteredApplicants = useMemo(
    () => filterApplicantsList(applicants, atsFilterJobId, atsSearchQuery),
    [applicants, atsFilterJobId, atsSearchQuery]
  );

  const handleStageChange = async (applicantId, newStage) => {
    if (getAuthToken()) {
      try {
        await updateApplicationStageApi(applicantId, newStage);
      } catch (err) {
        showToast(`Gagal memperbarui tahap pelamar: ${err.message}`);
        return;
      }
    }
    setApplicants((prev) =>
      prev.map((a) => (a.id === applicantId ? { ...a, stage: newStage } : a))
    );
    showToast(`Status pelamar berhasil diperbarui ke tahap "${getStageLabel(newStage)}"`);
  };

  const openCandidateDetail = (candidate) => {
    setSelectedCandidate(candidate);
    setCandidateModalOpen(true);
  };

  // State form profil
  const [profileForm, setProfileForm] = useState({ ...companyProfile });

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    setCompanyProfile({ ...profileForm });
    updateCompanyProfile?.(buildUpdatedCompanyPayload(profileForm));
    showToast('Profil dan informasi perusahaan berhasil diperbarui!');
  };

  const handleLogoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Mohon pilih berkas gambar yang valid (PNG, JPG, JPEG, WEBP, atau SVG).');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert('Ukuran gambar terlalu besar! Maksimal ukuran berkas adalah 2MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setProfileForm((prev) => ({
        ...prev,
        logo: event.target.result,
      }));
      showToast('Foto logo berhasil dipilih! Pratinjau langsung diperbarui.');
    };
    reader.readAsDataURL(file);
  };

  const handleLogout = () => {
    logout();
    alert('Anda telah keluar dari Portal Perusahaan.');
    navigate('/');
  };

  // Metrik Ringkasan
  const totalActiveJobs = jobs.filter((j) => j.status === 'Aktif').length;
  const totalApplicants = applicants.length;
  const totalInterviews = applicants.filter((a) => a.stage === 'interview').length;
  const totalHired = applicants.filter((a) => a.stage === 'diterima').length;



  return (
    <div className="bg-[#F8FAFC] text-[#0F172A] font-sans antialiased min-h-screen flex flex-col">
      {toastVisible && (
        <div className="fixed top-24 right-5 z-50 bg-[#00193F] text-white px-5 py-3 rounded-2xl shadow-2xl border border-[#16B3A3] text-xs sm:text-sm font-semibold flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-200">
          <i className="fa-solid fa-circle-check text-[#16B3A3] text-base"></i>
          <span>{toastMessage}</span>
        </div>
      )}

      <header className="w-full bg-gradient-to-r from-[#00193F] to-[#16B3A3] sticky top-0 z-50 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            <Link to="/" className="flex items-center gap-3 group">
              <img
                src="/assets/logo.png"
                alt="AYOKERJA! Logo"
                className="h-9 w-auto object-contain transition-transform group-hover:scale-105"
              />
              <span className="text-2xl font-extrabold text-white tracking-wide">AYOKERJA!</span>
            </Link>

            <nav className="hidden md:flex items-center gap-7">
              <button
                type="button"
                onClick={() => switchTab('dashboard')}
                className={
                  activeTab === 'dashboard'
                    ? 'text-white font-bold text-sm border-b-2 border-white pb-1 transition-all'
                    : 'text-white/90 hover:text-white text-sm font-medium transition-colors'
                }
              >
                Dashboard
              </button>

              <button
                type="button"
                onClick={() => switchTab('jobs')}
                className={
                  activeTab === 'jobs'
                    ? 'text-white font-bold text-sm border-b-2 border-white pb-1 transition-all'
                    : 'text-white/90 hover:text-white text-sm font-medium transition-colors'
                }
              >
                Kelola Lowongan
              </button>

              <button
                type="button"
                onClick={() => switchTab('create-job')}
                className={
                  activeTab === 'create-job'
                    ? 'text-white font-bold text-sm border-b-2 border-white pb-1 transition-all'
                    : 'text-white/90 hover:text-white text-sm font-medium transition-colors'
                }
              >
                Pasang Lowongan
              </button>

              <button
                type="button"
                onClick={() => switchTab('applicants')}
                className={
                  activeTab === 'applicants'
                    ? 'text-white font-bold text-sm border-b-2 border-white pb-1 transition-all'
                    : 'text-white/90 hover:text-white text-sm font-medium transition-colors'
                }
              >
                Kelola Pelamar
              </button>

              <button
                type="button"
                onClick={() => switchTab('profile')}
                className={
                  activeTab === 'profile'
                    ? 'text-white font-bold text-sm border-b-2 border-white pb-1 transition-all'
                    : 'text-white/90 hover:text-white text-sm font-medium transition-colors'
                }
              >
                Profil Perusahaan
              </button>
            </nav>

            <div className="flex items-center gap-2.5 sm:gap-3">
              <div
                className="flex items-center gap-2.5 bg-white/15 text-white pl-2 pr-3.5 py-1.5 rounded-xl border border-white/25 shadow-sm select-none"
              >
                <div className="w-7 h-7 rounded-lg bg-white p-0.5 flex items-center justify-center font-bold text-xs ring-2 ring-white/80 overflow-hidden shrink-0 shadow-sm">
                  <img
                    src={companyProfile.logo || '/assets/company-google.png'}
                    alt="Logo Perusahaan"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-xs font-bold text-white max-w-[130px] sm:max-w-[170px] truncate leading-tight">
                    {companyProfile.name === 'daniramadh47' ? 'PT Google Indonesia' : companyProfile.name}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-rose-600/90 text-white border border-white/20 hover:border-rose-400 text-xs font-semibold transition-colors shadow-sm cursor-pointer group"
                title="Keluar dari Portal Perusahaan"
              >
                <i className="fa-solid fa-arrow-right-from-bracket text-xs text-white/80 group-hover:text-white transition-colors"></i>
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>

            <div className="flex md:hidden items-center">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                type="button"
                className="p-2 rounded-lg text-white hover:bg-white/10 focus:outline-none"
                aria-label="Toggle navigation"
              >
                <i className={`fa-solid ${mobileMenuOpen ? 'fa-xmark' : 'fa-bars'} text-xl`}></i>
              </button>
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden bg-[#00193F] border-t border-white/15 px-4 pt-3 pb-6 space-y-2 shadow-xl">
            <button
              onClick={() => {
                switchTab('dashboard');
                setMobileMenuOpen(false);
              }}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-bold ${activeTab === 'dashboard' ? 'bg-white/15 text-white' : 'text-white/80 hover:bg-white/10'
                }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => {
                switchTab('jobs');
                setMobileMenuOpen(false);
              }}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-bold ${activeTab === 'jobs' ? 'bg-white/15 text-white' : 'text-white/80 hover:bg-white/10'
                }`}
            >
              Kelola Lowongan
            </button>
            <button
              onClick={() => {
                switchTab('create-job');
                setMobileMenuOpen(false);
              }}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-bold ${activeTab === 'create-job' ? 'bg-white/15 text-white' : 'text-white/80 hover:bg-white/10'
                }`}
            >
              Pasang Lowongan Baru
            </button>
            <button
              onClick={() => {
                switchTab('applicants');
                setMobileMenuOpen(false);
              }}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-bold ${activeTab === 'applicants' ? 'bg-white/15 text-white' : 'text-white/80 hover:bg-white/10'
                }`}
            >
              Kelola Pelamar
            </button>
            <button
              onClick={() => {
                switchTab('profile');
                setMobileMenuOpen(false);
              }}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-bold ${activeTab === 'profile' ? 'bg-white/15 text-white' : 'text-white/80 hover:bg-white/10'
                }`}
            >
              Profil Perusahaan
            </button>
            <div className="pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-bold text-rose-300 hover:bg-rose-500/20 flex items-center gap-2"
              >
                <i className="fa-solid fa-arrow-right-from-bracket"></i> Keluar
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full space-y-8">
        
        
        {activeTab === 'dashboard' && (
          <div className="space-y-8 animate-in fade-in duration-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="text-2xl sm:text-3xl font-extrabold text-[#00193F]">{totalActiveJobs}</div>
                <div className="text-xs text-slate-500 font-semibold mt-1">Lowongan Aktif Tayang</div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="text-2xl sm:text-3xl font-extrabold text-[#00193F]">{totalApplicants}</div>
                <div className="text-xs text-slate-500 font-semibold mt-1">Total Lamaran Masuk</div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="text-2xl sm:text-3xl font-extrabold text-[#00193F]">{totalInterviews}</div>
                <div className="text-xs text-slate-500 font-semibold mt-1">Jadwal Interview Mendatang</div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
                <div className="text-2xl sm:text-3xl font-extrabold text-[#00193F]">{totalHired}</div>
                <div className="text-xs text-slate-500 font-semibold mt-1">Kandidat Diterima (Hired)</div>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/80 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 mb-6 gap-3">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-[#00193F] flex items-center gap-2.5">
                    <span>Jadwal Interview Mendatang</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Daftar kandidat pelamar yang telah dijadwalkan untuk sesi wawancara teknis dan manajerial
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => switchTab('applicants')}
                    className="text-xs font-semibold text-[#16B3A3] hover:text-[#109485] px-3 py-1.5 rounded-lg hover:bg-teal-50 transition-colors"
                  >
                    Buka ATS Kanban
                  </button>
                </div>
              </div>

              {applicants.filter((a) => a.stage === 'interview').length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  <i className="fa-solid fa-calendar-xmark text-3xl text-slate-300 mb-2"></i>
                  <p className="text-sm font-bold text-slate-600">Belum ada sesi wawancara yang dijadwalkan</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                    Kandidat yang Anda pindahkan ke tahap Interview di ATS akan otomatis muncul dalam agenda wawancara ini.
                  </p>
                  <button
                    type="button"
                    onClick={() => switchTab('applicants')}
                    className="mt-4 px-4 py-2 rounded-xl bg-[#16B3A3] hover:bg-[#109485] text-white text-xs font-bold shadow-sm transition-all"
                  >
                    Buka Kelola Pelamar
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {applicants
                    .filter((a) => a.stage === 'interview')
                    .map((cand) => (
                      <div
                        key={cand.id}
                        className="p-5 rounded-2xl bg-slate-50/70 hover:bg-slate-50 border border-slate-200/80 flex flex-col justify-between transition-all hover:shadow-sm"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3 mb-2.5">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#00193F] to-[#16B3A3] text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-sm">
                                {cand.name.charAt(0)}
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-[#00193F]">{cand.name}</h4>
                                <p className="text-xs text-slate-500 font-medium">{cand.jobTitle}</p>
                              </div>
                            </div>
                          </div>

                          <div className="space-y-1.5 text-xs text-slate-600 bg-white p-3 rounded-xl border border-slate-100 my-3">
                            <div className="flex items-center gap-2 text-purple-700 font-semibold">
                              <i className="fa-solid fa-video text-xs w-4 text-center"></i>
                              <span>Online via Google Meet</span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-500 text-[11px]">
                              <i className="fa-solid fa-clock text-xs w-4 text-center"></i>
                              <span>Terjadwal: {cand.coverNote.includes('Kamis') ? 'Kamis, 29 Okt 2026' : 'Besok, 10:00 WIB'}</span>
                            </div>
                            <div className="flex items-center gap-2 text-slate-500 text-[11px]">
                              <i className="fa-solid fa-graduation-cap text-xs w-4 text-center"></i>
                              <span className="truncate">{cand.education}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-xs">
                          <span className="text-[11px] text-slate-400">
                            <i className="fa-solid fa-phone mr-1"></i> {cand.phone}
                          </span>
                          <button
                            type="button"
                            onClick={() => openCandidateDetail(cand)}
                            className="px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-[#16B3A3] font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>Lihat Detail Berkas</span>
                            <i className="fa-solid fa-arrow-right text-[10px]"></i>
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'jobs' && (
          <div className="space-y-4">
            {loadingJobs && (
              <div className="p-3 bg-teal-50 border border-teal-200 rounded-2xl flex items-center justify-center gap-2 text-xs font-semibold text-teal-800 animate-pulse">
                <i className="fa-solid fa-arrows-rotate fa-spin text-teal-600"></i>
                <span>Memuat daftar lowongan perusahaan dari backend...</span>
              </div>
            )}
            {jobsError && !loadingJobs && (
              <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-rose-800">
                <div className="flex items-center gap-2 font-semibold">
                  <i className="fa-solid fa-triangle-exclamation text-rose-600"></i>
                  <span>Gagal memuat lowongan: {jobsError}</span>
                </div>
                <button
                  type="button"
                  onClick={loadCompanyJobs}
                  className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold transition-colors shrink-0"
                >
                  Coba Lagi
                </button>
              </div>
            )}
            <TabelLowonganPerusahaan
              jobs={jobs}
              openEditJob={openEditJob}
              toggleJobStatus={toggleJobStatus}
              handleDeleteJob={handleDeleteJob}
              onPasangLowongan={() => switchTab('create-job')}
            />
          </div>
        )}

        {activeTab === 'create-job' && (
          <FormulirPasangLowongan
            companyProfile={companyProfile}
            onTambahLowongan={async (createdJob) => {
              try {
                const payload = mapCompanyJobToApiPayload(createdJob, companyProfile);
                const savedJob = await createJob(payload);
                const mapped = mapApiJobToCompanyJob(savedJob);
                setJobs((prev) => [{ ...createdJob, ...mapped }, ...prev]);
                showToast(`Lowongan "${mapped.title}" berhasil dipublikasikan!`);
                onJobsMutated?.();
                switchTab('jobs');
              } catch (err) {
                showToast(`Gagal mempublikasikan lowongan: ${err.message}`);
              }
            }}
          />
        )}

        {activeTab === 'applicants' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-extrabold text-[#00193F] flex items-center gap-2">
                  Sistem Pelacak Pelamar
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pantau alur seleksi pelamar, filter berdasarkan lowongan, dan ubah status kandidat secara real-time.
                </p>
              </div>

              <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl self-start md:self-auto">
                <button
                  type="button"
                  onClick={() => setAtsViewMode('kanban')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${atsViewMode === 'kanban' ? 'bg-white text-[#00193F] shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                  <i className="fa-solid fa-table-columns"></i> Kanban Board
                </button>
                <button
                  type="button"
                  onClick={() => setAtsViewMode('list')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${atsViewMode === 'list' ? 'bg-white text-[#00193F] shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                  <i className="fa-solid fa-list-ul"></i> Tampilan List
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row items-center gap-3">
              <div className="w-full sm:w-72">
                <select
                  value={atsFilterJobId}
                  onChange={(e) => setAtsFilterJobId(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#16B3A3]/20 focus:border-[#16B3A3] bg-white text-slate-700"
                >
                  <option value="all">Semua Posisi Lowongan ({applicants.length} Pelamar)</option>
                  {jobs.map((j) => (
                    <option key={j.id} value={String(j.id)}>
                      {j.title} ({applicants.filter((a) => a.jobId === j.id).length} Pelamar)
                    </option>
                  ))}
                </select>
              </div>

              <div className="w-full sm:flex-1 relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <i className="fa-solid fa-magnifying-glass text-xs"></i>
                </div>
                <input
                  type="text"
                  placeholder="Cari nama kandidat atau keahlian..."
                  value={atsSearchQuery}
                  onChange={(e) => setAtsSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#16B3A3]/20 focus:border-[#16B3A3]"
                />
              </div>

              {atsFilterJobId !== 'all' || atsSearchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setAtsFilterJobId('all');
                    setAtsSearchQuery('');
                  }}
                  className="text-xs font-bold text-rose-600 hover:underline px-2 py-1"
                >
                  Reset Filter
                </button>
              ) : null}
            </div>

            {atsViewMode === 'kanban' && (
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 items-start">
                {STAGES.map((stage) => {
                  const stageApplicants = filteredApplicants.filter((a) => a.stage === stage.key);
                  return (
                    <div key={stage.key} className="bg-slate-100/90 rounded-2xl p-3 border border-slate-200 flex flex-col min-h-[500px]">
                      <div className="pb-2 mb-3 border-b border-slate-200/80 px-1">
                        <span className="text-xs font-extrabold text-[#00193F]">{stage.label}</span>
                      </div>

                      <div className="space-y-3 flex-1">
                        {stageApplicants.map((cand) => (
                          <div
                            key={cand.id}
                            className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs hover:shadow-md transition-all group"
                          >
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div>
                                <h4 className="text-xs font-bold text-[#00193F] leading-tight group-hover:text-[#16B3A3] transition-colors">
                                  {cand.name}
                                </h4>
                                <div className="text-[11px] text-slate-500 mt-0.5 leading-snug line-clamp-1">
                                  {cand.jobTitle}
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-1 mb-3">
                              {cand.skills.slice(0, 3).map((sk) => (
                                <span key={sk} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                  {sk}
                                </span>
                              ))}
                              {cand.skills.length > 3 && (
                                <span className="text-[10px] px-1 py-0.5 text-slate-400">+{cand.skills.length - 3}</span>
                              )}
                            </div>

                            <div className="text-[10px] text-slate-400 mb-3 flex items-center gap-1">
                              <i className="fa-regular fa-clock"></i> Melamar: {cand.appliedDate}
                            </div>

                            <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-1 text-xs">
                              <button
                                type="button"
                                onClick={() => openCandidateDetail(cand)}
                                className="px-2 py-1 rounded-lg text-[11px] font-bold text-[#16B3A3] hover:bg-[#CCFBF1] transition-colors"
                              >
                                Lihat CV
                              </button>

                              <select
                                value={cand.stage}
                                onChange={(e) => handleStageChange(cand.id, e.target.value)}
                                className="text-[10px] font-bold px-1.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none cursor-pointer"
                              >
                                {STAGES.map((st) => (
                                  <option key={st.key} value={st.key}>
                                    {st.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                        ))}

                        {stageApplicants.length === 0 && (
                          <div className="h-28 rounded-xl border-2 border-dashed border-slate-200 flex items-center justify-center text-[11px] text-slate-400 italic">
                            Belum ada kandidat
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {atsViewMode === 'list' && (
              <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                        <th className="py-4 px-5">Nama Pelamar</th>
                        <th className="py-4 px-4">Posisi Dilamar</th>
                        <th className="py-4 px-4">Tanggal Melamar</th>
                        <th className="py-4 px-4">Tahapan Seleksi</th>
                        <th className="py-4 px-5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredApplicants.map((cand) => (
                        <tr key={cand.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-4 px-5">
                            <div className="font-bold text-[#00193F]">{cand.name}</div>
                            <div className="text-[11px] text-slate-400">{cand.email} • {cand.phone}</div>
                          </td>
                          <td className="py-4 px-4 font-semibold text-slate-700">{cand.jobTitle}</td>
                          <td className="py-4 px-4 text-slate-500">{cand.appliedDate}</td>
                          <td className="py-4 px-4">
                            <select
                              value={cand.stage}
                              onChange={(e) => handleStageChange(cand.id, e.target.value)}
                              className="text-xs font-bold px-2 py-1 rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none cursor-pointer"
                            >
                              {STAGES.map((st) => (
                                <option key={st.key} value={st.key}>
                                  {st.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-4 px-5 text-right">
                            <button
                              type="button"
                              onClick={() => openCandidateDetail(cand)}
                              className="px-3.5 py-1.5 rounded-lg bg-[#16B3A3] hover:bg-[#109485] text-white font-semibold text-xs transition-colors shadow-xs"
                            >
                              Detail &amp; Resume
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        
        
        {activeTab === 'profile' && (
          <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-200">
            <form onSubmit={handleProfileSubmit} className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-8">
              <div>
                <h2 className="text-xl font-extrabold text-[#00193F] flex items-center gap-2">
                  Pengaturan Profil Perusahaan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Lengkapi data profil, banner, logo, dan tautan sosial untuk memperkuat Employer Branding di AYOKERJA!.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center gap-5 pt-1">
                  <div className="relative group shrink-0">
                    <img
                      src={profileForm.logo || '/assets/company-google.png'}
                      alt="Logo Preview"
                      className="w-20 h-20 rounded-2xl bg-white p-2 object-contain border-2 border-slate-200 shadow-md transition-all group-hover:border-[#16B3A3]"
                    />
                  </div>

                  <div className="flex-1 space-y-2">
                    <label htmlFor="companyLogoUpload" className="block text-xs font-bold text-slate-700 cursor-pointer">Logo Resmi Perusahaan</label>
                    <div className="flex flex-wrap items-center gap-3">
                      <label
                        htmlFor="companyLogoUpload"
                        className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#00193F] text-xs font-bold cursor-pointer transition-colors border border-slate-200/80 flex items-center gap-2 shadow-xs"
                      >
                        <i className="fa-solid fa-arrow-up-from-bracket text-[#16B3A3]"></i>
                        <span>Pilih Foto dari Galeri</span>
                      </label>
                      <input
                        type="file"
                        id="companyLogoUpload"
                        accept="image/png, image/jpeg, image/jpg, image/webp, image/svg+xml"
                        className="hidden"
                        onChange={handleLogoFileChange}
                      />
                      {profileForm.logo && profileForm.logo !== '/assets/company-google.png' && (
                        <button
                          type="button"
                          onClick={() => setProfileForm({ ...profileForm, logo: '/assets/company-google.png' })}
                          className="px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Reset ke Default
                        </button>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Pilih berkas logo langsung dari perangkat Anda (PNG, JPG, WEBP, atau SVG, maks. 2MB).
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-4 border-t border-slate-100">
                <div>
                  <label htmlFor="profileCompName" className="block text-xs font-bold text-slate-700 mb-1.5">Nama Resmi Perusahaan *</label>
                  <input
                    id="profileCompName"
                    type="text"
                    required
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#16B3A3]/20"
                  />
                </div>

                <div>
                  <label htmlFor="profileCompIndustry" className="block text-xs font-bold text-slate-700 mb-1.5">Kategori Industri *</label>
                  <select
                    id="profileCompIndustry"
                    value={profileForm.industry}
                    onChange={(e) => setProfileForm({ ...profileForm, industry: e.target.value })}
                    className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#16B3A3]/20 bg-white"
                  >
                    <option value="Teknologi Informasi & SaaS">Teknologi Informasi &amp; SaaS</option>
                    <option value="Cloud & Infrastruktur">Cloud &amp; Infrastruktur</option>
                    <option value="Finansial & Perbankan Digital">Finansial &amp; Perbankan Digital</option>
                    <option value="E-Commerce & Ritel">E-Commerce &amp; Ritel</option>
                    <option value="Telekomunikasi & Satelit">Telekomunikasi &amp; Satelit</option>
                    <option value="F&B & Kuliner Nasional">F&B &amp; Kuliner Nasional</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="profileCompEmpSize" className="block text-xs font-bold text-slate-700 mb-1.5">Ukuran / Jumlah Karyawan *</label>
                  <select
                    id="profileCompEmpSize"
                    value={profileForm.employeeSize}
                    onChange={(e) => setProfileForm({ ...profileForm, employeeSize: e.target.value })}
                    className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#16B3A3]/20 bg-white"
                  >
                    <option value="1 - 10 Karyawan">1 - 10 Karyawan (Startup Awal)</option>
                    <option value="11 - 50 Karyawan">11 - 50 Karyawan (Berkembang)</option>
                    <option value="51 - 200 Karyawan">51 - 200 Karyawan (Menengah)</option>
                    <option value="201 - 500 Karyawan">201 - 500 Karyawan (Besar)</option>
                    <option value="500 - 1.000 Karyawan">500 - 1.000 Karyawan (Enterprise)</option>
                    <option value="1.000+ Karyawan">1.000+ Karyawan (Korporasi Multinasional)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="profileCompEmail" className="block text-xs font-bold text-slate-700 mb-1.5">Email Rekrutmen Resmi *</label>
                  <input
                    id="profileCompEmail"
                    type="email"
                    required
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                    className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#16B3A3]/20"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="profileCompAddress" className="block text-xs font-bold text-slate-700 mb-1.5">Alamat Kantor Pusat *</label>
                  <input
                    id="profileCompAddress"
                    type="text"
                    required
                    value={profileForm.address}
                    onChange={(e) => setProfileForm({ ...profileForm, address: e.target.value })}
                    className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#16B3A3]/20"
                  />
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-slate-100">
                <h3 className="text-sm font-bold text-[#00193F]">Tautan Eksternal &amp; Media Sosial</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="profileCompWebsite" className="block text-[11px] font-bold text-slate-600 mb-1">
                      <i className="fa-solid fa-globe mr-1 text-slate-400"></i> Website Resmi
                    </label>
                    <input
                      id="profileCompWebsite"
                      type="url"
                      value={profileForm.website}
                      onChange={(e) => setProfileForm({ ...profileForm, website: e.target.value })}
                      placeholder="https://company.com"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#16B3A3]/20"
                    />
                  </div>

                  <div>
                    <label htmlFor="profileCompLinkedin" className="block text-[11px] font-bold text-slate-600 mb-1">
                      <i className="fa-brands fa-linkedin mr-1 text-blue-600"></i> LinkedIn Perusahaan
                    </label>
                    <input
                      id="profileCompLinkedin"
                      type="url"
                      value={profileForm.linkedin}
                      onChange={(e) => setProfileForm({ ...profileForm, linkedin: e.target.value })}
                      placeholder="https://linkedin.com/company/..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#16B3A3]/20"
                    />
                  </div>

                  <div>
                    <label htmlFor="profileCompInstagram" className="block text-[11px] font-bold text-slate-600 mb-1">
                      <i className="fa-brands fa-instagram mr-1 text-pink-600"></i> Instagram
                    </label>
                    <input
                      id="profileCompInstagram"
                      type="text"
                      value={profileForm.instagram}
                      onChange={(e) => setProfileForm({ ...profileForm, instagram: e.target.value })}
                      placeholder="@company_id"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#16B3A3]/20"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <label htmlFor="profileCompDesc" className="block text-xs font-bold text-slate-700 mb-1.5">Deskripsi Profil Perusahaan ('Tentang Kami') *</label>
                <textarea
                  id="profileCompDesc"
                  rows="4"
                  required
                  value={profileForm.description}
                  onChange={(e) => setProfileForm({ ...profileForm, description: e.target.value })}
                  placeholder="Ceritakan profil, budaya kerja, misi, dan produk unggulan perusahaan Anda..."
                  className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#16B3A3]/20 leading-relaxed"
                ></textarea>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-8 py-3 rounded-xl bg-[#16B3A3] hover:bg-[#109485] text-white font-bold text-xs sm:text-sm shadow-sm transition-colors flex items-center gap-2"
                >
                  <i className="fa-solid fa-floppy-disk text-xs"></i> Simpan Perubahan Profil Perusahaan
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      <RincianKandidat
        isOpen={candidateModalOpen}
        candidate={selectedCandidate}
        onClose={() => setCandidateModalOpen(false)}
      />

      <FormulirEditLowongan
        isOpen={editJobModalOpen}
        job={editingJob}
        errorMessage={editJobError}
        onClose={() => {
          setEditJobError('');
          setEditJobModalOpen(false);
        }}
        onChange={setEditingJob}
        onSave={handleSaveEditedJob}
      />

      <footer className="bg-[#00193F] text-slate-400 py-6 border-t border-white/10 mt-auto text-center text-xs">
        &copy; 2026 AYOKERJA!. Portal Manajemen Rekrutmen Perusahaan Mitra Indonesia.
      </footer>
    </div>
  );
}
