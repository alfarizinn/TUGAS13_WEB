import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { filterJobs } from '../utils/jobFilters';
import { useDebounce } from '../utils/useDebounce';

import HeaderLowongan from '../components/HeaderLowongan';
import TabLowongan from '../components/TabLowongan';
import FilterLowongan from '../components/FilterLowongan';
import DaftarLowongan from '../components/DaftarLowongan';
import RiwayatLamaran from '../components/RiwayatLamaran';

import PeringatanWajibLogin from '../components/PeringatanWajibLogin';
import RincianLowongan from '../components/RincianLowongan';
import FormulirLamarLowongan from '../components/FormulirLamarLowongan';
import RincianLamaranTerkirim from '../components/RincianLamaranTerkirim';

export default function Lowongan({ jobs: propJobs = [], loadingJobs = false, jobsError = null, onRefreshJobs }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const { savedJobIds, toggleSaveJob, applyJob, withdrawApplication, appliedJobs, user } = useAuth();

  const allJobs = useMemo(() => {
    return Array.isArray(propJobs) ? propJobs : [];
  }, [propJobs]);

  const initialQ = searchParams.get('q') || '';
  const initialCategory = searchParams.get('kategori') || '';
  const initialLocation = searchParams.get('lokasi') || '';
  const filterParam = searchParams.get('filter');

  const [search, setSearch] = useState(initialQ);
  const [categoryFilter, setCategoryFilter] = useState(initialCategory);
  const [locationFilter, setLocationFilter] = useState(initialLocation);
  const [typeFilter, setTypeFilter] = useState('');
  const [visibleCount, setVisibleCount] = useState(8);

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    setVisibleCount(8);
  }, [debouncedSearch, categoryFilter, locationFilter, typeFilter, activeTab]);

  const [activeTab, setActiveTab] = useState(() => {
    if (filterParam === 'saved') return 'saved';
    if (filterParam === 'applied') return 'applied';
    return 'all';
  });

  useEffect(() => {
    if (filterParam === 'saved' || filterParam === 'applied') {
      setActiveTab((prev) => (prev !== filterParam ? filterParam : prev));
    } else if (!filterParam && searchParams.size === 0) {
      setActiveTab((prev) => (prev !== 'all' ? 'all' : prev));
    }
  }, [filterParam, searchParams]);

  const [authModal, setAuthModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    actionType: 'apply',
    jobTitle: '',
    companyName: '',
  });

  const [selectedJobDetail, setSelectedJobDetail] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  const [selectedJobToApply, setSelectedJobToApply] = useState(null);
  const [applyModalOpen, setApplyModalOpen] = useState(false);

  const [viewApplicationModal, setViewApplicationModal] = useState(null);

  const [candidateName, setCandidateName] = useState(user?.nama || '');
  const [candidateEmail, setCandidateEmail] = useState(user?.email || '');
  const [candidatePhone, setCandidatePhone] = useState(user?.telepon || '');
  const [resumeOption, setResumeOption] = useState('profile');
  const [uploadedResumeName, setUploadedResumeName] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [expectedSalary, setExpectedSalary] = useState('');

  const [toastMessage, setToastMessage] = useState('');
  const [toastVisible, setToastVisible] = useState(false);

  const showToast = (msg) => {
    setToastMessage(msg);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 3500);
  };

  const filteredJobs = useMemo(() => {
    const baseList =
      activeTab === 'saved'
        ? allJobs.filter((job) => savedJobIds.includes(job.id))
        : allJobs;

    return filterJobs(baseList, {
      search: debouncedSearch,
      category: categoryFilter,
      location: locationFilter,
      type: typeFilter,
    });
  }, [allJobs, activeTab, savedJobIds, debouncedSearch, categoryFilter, locationFilter, typeFilter]);

  const visibleJobs = useMemo(() => {
    return filteredJobs.slice(0, visibleCount);
  }, [filteredJobs, visibleCount]);

  const openJobDetail = useCallback((job) => {
    setSelectedJobDetail(job);
    setDetailModalOpen(true);
  }, []);

  const closeJobDetail = () => {
    setSelectedJobDetail(null);
    setDetailModalOpen(false);
    if (searchParams.get('detail')) {
      const newParams = new URLSearchParams(searchParams);
      newParams.delete('detail');
      navigate({ search: newParams.toString() ? `?${newParams.toString()}` : '' }, { replace: true });
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    const newParams = new URLSearchParams(searchParams);
    if (tab === 'saved') {
      newParams.set('filter', 'saved');
    } else if (tab === 'applied') {
      newParams.set('filter', 'applied');
    } else {
      newParams.delete('filter');
    }
    navigate({ search: newParams.toString() ? `?${newParams.toString()}` : '' }, { replace: true });
  };

  const handleWithdrawApplication = async (jobId, jobTitle) => {
    if (window.confirm(`Apakah Anda yakin ingin membatalkan/menarik berkas lamaran untuk posisi "${jobTitle}"?`)) {
      const ok = await withdrawApplication(jobId);
      if (ok) {
        showToast(`Lamaran untuk posisi "${jobTitle}" berhasil ditarik.`);
      } else {
        showToast('Gagal membatalkan lamaran.');
      }
    }
  };

  const handleSave = useCallback((job) => {
    if (!user || user.role !== 'pelamar') {
      setAuthModal({
        isOpen: true,
        title: 'Masuk Akun Pelamar Terlebih Dahulu',
        message: `Untuk menyimpan lowongan "${job.title}" ke daftar favorit, Anda harus masuk ke akun pelamar Anda terlebih dahulu.`,
        actionType: 'save',
        jobTitle: job.title,
        companyName: job.company,
      });
      return;
    }
    toggleSaveJob(job.id);
  }, [user, toggleSaveJob]);

  const handleApplyClick = useCallback((job) => {
    if (!user || user.role !== 'pelamar') {
      setAuthModal({
        isOpen: true,
        title: 'Masuk Akun Pelamar Terlebih Dahulu',
        message: `Untuk melamar posisi "${job.title}" di "${job.company}", Anda harus masuk ke akun pelamar Anda terlebih dahulu.`,
        actionType: 'apply',
        jobTitle: job.title,
        companyName: job.company,
      });
      return;
    }

    if (appliedJobs.some((item) => item.id === job.id)) {
      showToast(`Anda sudah melamar posisi "${job.title}" sebelumnya.`);
      return;
    }

    setCandidateName(user?.nama || '');
    setCandidateEmail(user?.email || '');
    setCandidatePhone(user?.telepon || '');
    setResumeOption('profile');
    setUploadedResumeName('');
    setCoverLetter('');
    setPortfolioUrl(user?.linkedin || '');
    setExpectedSalary(job.salary ? job.salary.split('-')[0].trim() : '');

    setSelectedJobToApply(job);
    setApplyModalOpen(true);
  }, [user, appliedJobs]);

  const handleResumeUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('Ukuran berkas melebihi batas maksimal 5MB.');
        return;
      }
      setUploadedResumeName(file.name);
      setResumeOption('upload');
      showToast(`Berkas resume "${file.name}" berhasil dipilih.`);
    }
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (!selectedJobToApply) return;

    const resumeName =
      resumeOption === 'upload' && uploadedResumeName
        ? uploadedResumeName
        : user?.resumeName || 'Resume_Pelamar.pdf';

    try {
      const success = await applyJob(selectedJobToApply, {
        candidateName,
        candidateEmail,
        candidatePhone,
        resumeOption,
        resumeName,
        coverLetter,
        portfolioUrl,
        expectedSalary,
      });

      if (success) {
        setApplyModalOpen(false);
        showToast(`Lamaran untuk "${selectedJobToApply.title}" berhasil dikirim!`);
      } else {
        showToast('Gagal mengajukan lamaran.');
      }
    } catch (err) {
      showToast(err.message || 'Gagal mengajukan lamaran ke server.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16 flex flex-col">
      <HeaderLowongan />

      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 w-full">

        <TabLowongan
          activeTab={activeTab}
          onTabChange={handleTabChange}
          totalCount={allJobs.length}
          savedCount={savedJobIds.length}
          appliedCount={appliedJobs.length}
        />

        <FilterLowongan
          search={search}
          onSearchChange={setSearch}
          categoryFilter={categoryFilter}
          onCategoryChange={setCategoryFilter}
          locationFilter={locationFilter}
          onLocationChange={setLocationFilter}
          typeFilter={typeFilter}
          onTypeChange={setTypeFilter}
          onReset={() => {
            setSearch('');
            setCategoryFilter('');
            setLocationFilter('');
            setTypeFilter('');
          }}
          activeTab={activeTab}
          filteredCount={activeTab === 'applied' ? appliedJobs.length : filteredJobs.length}
        />

        {activeTab === 'applied' ? (
          <RiwayatLamaran
            appliedJobs={appliedJobs}
            allJobs={allJobs}
            search={search}
            onOpenDetail={openJobDetail}
            onViewApplication={setViewApplicationModal}
            onWithdraw={handleWithdrawApplication}
            onExplore={() => handleTabChange('all')}
          />
        ) : (
          <>
            {loadingJobs && (
              <div className="mb-4 p-3 bg-teal-50 border border-teal-200 rounded-xl flex items-center justify-center gap-2 text-xs font-semibold text-teal-800 animate-pulse">
                <i className="fa-solid fa-arrows-rotate fa-spin text-teal-600"></i>
                <span>Memuat data lowongan dari server API...</span>
              </div>
            )}
            {jobsError && !loadingJobs && (
              <div className="mb-4 p-4 bg-rose-50 border border-rose-200 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-rose-800">
                <div className="flex items-center gap-2 font-semibold">
                  <i className="fa-solid fa-triangle-exclamation text-rose-600"></i>
                  <span>Gagal memuat lowongan dari backend: {jobsError}</span>
                </div>
                {onRefreshJobs && (
                  <button
                    type="button"
                    onClick={onRefreshJobs}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold transition-colors shrink-0"
                  >
                    Coba Lagi
                  </button>
                )}
              </div>
            )}
            <DaftarLowongan
              jobs={visibleJobs}
              savedJobIds={savedJobIds}
              appliedJobs={appliedJobs}
              onOpenDetail={openJobDetail}
              onToggleSave={handleSave}
              onApply={handleApplyClick}
              activeTab={activeTab}
              onTabChange={handleTabChange}
            />
            {filteredJobs.length > visibleCount && (
              <div className="mt-6 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 8)}
                  className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-[#00193F] hover:border-[#16B3A3] hover:text-[#16B3A3] font-semibold text-xs sm:text-sm shadow-sm transition-colors cursor-pointer"
                >
                  Muat Lebih Banyak ({filteredJobs.length - visibleCount} lowongan lagi)
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {toastVisible && (
        <div className="fixed top-24 right-5 z-50 bg-[#00193F] text-white px-5 py-3 rounded-2xl shadow-2xl border border-[#16B3A3] text-xs sm:text-sm font-semibold flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-200">
          <i className="fa-solid fa-circle-check text-[#16B3A3] text-base"></i>
          <span>{toastMessage}</span>
        </div>
      )}

      <RincianLowongan
        isOpen={detailModalOpen}
        job={selectedJobDetail}
        onClose={closeJobDetail}
        onApply={(job) => {
          closeJobDetail();
          handleApplyClick(job);
        }}
        onSave={handleSave}
        isSaved={selectedJobDetail ? savedJobIds.includes(selectedJobDetail.id) : false}
        isApplied={selectedJobDetail ? appliedJobs.some((item) => item.id === selectedJobDetail.id) : false}
      />

      <FormulirLamarLowongan
        isOpen={applyModalOpen}
        job={selectedJobToApply}
        onClose={() => setApplyModalOpen(false)}
        onSubmit={handleApplySubmit}
        user={user}
        candidateName={candidateName}
        setCandidateName={setCandidateName}
        candidateEmail={candidateEmail}
        setCandidateEmail={setCandidateEmail}
        candidatePhone={candidatePhone}
        setCandidatePhone={setCandidatePhone}
        resumeOption={resumeOption}
        setResumeOption={setResumeOption}
        uploadedResumeName={uploadedResumeName}
        onUploadResume={handleResumeUpload}
        coverLetter={coverLetter}
        setCoverLetter={setCoverLetter}
        portfolioUrl={portfolioUrl}
        setPortfolioUrl={setPortfolioUrl}
        expectedSalary={expectedSalary}
        setExpectedSalary={setExpectedSalary}
      />

      <RincianLamaranTerkirim
        application={viewApplicationModal}
        onClose={() => setViewApplicationModal(null)}
      />

      <PeringatanWajibLogin
        isOpen={authModal.isOpen}
        onClose={() => setAuthModal({ ...authModal, isOpen: false })}
        title={authModal.title}
        message={authModal.message}
        actionType={authModal.actionType}
        jobTitle={authModal.jobTitle}
        companyName={authModal.companyName}
      />
    </div>
  );
}
