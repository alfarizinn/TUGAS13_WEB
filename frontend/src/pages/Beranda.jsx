import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PeringatanWajibLogin from '../components/PeringatanWajibLogin';
import { filterJobs } from '../utils/jobFilters';
import { useDebounce } from '../utils/useDebounce';

const INITIAL_VISIBLE_CARDS = 6;

const KartuLowonganBeranda = React.memo(function KartuLowonganBeranda({
  job,
  isSaved,
  isApplied,
  onOpenDetail,
  onSave,
  onApply,
}) {
  return (
    <article className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-md hover:border-[#16B3A3]/50 transition-all flex flex-col justify-between">
      <div>
        <div className="flex items-start gap-3.5 mb-3">
          <img
            src={job.logo}
            alt={job.company}
            width="44"
            height="44"
            loading="lazy"
            decoding="async"
            className="w-11 h-11 object-contain shrink-0"
          />
          <div>
            <button
              type="button"
              onClick={() => onOpenDetail(job.id)}
              className="text-base font-bold text-[#00193F] leading-snug hover:text-[#16B3A3] text-left transition-colors cursor-pointer hover:underline block"
              title="Klik posisi untuk melihat detail lowongan"
            >
              {job.title}
            </button>
            <p className="text-xs text-slate-500 font-medium mt-0.5">{job.company}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-3">
          {job.tags.map((t) => (
            <span
              key={t.label}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium ${t.bg} ${t.text}`}
            >
              {t.label}
            </span>
          ))}
        </div>

        <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed mb-4">{job.desc}</p>
      </div>

      <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
        <span className="text-slate-500 flex items-center gap-1.5 truncate max-w-[150px] sm:max-w-none">
          <i className="fa-solid fa-location-dot text-slate-400"></i> {job.location}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSave(job)}
            className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors border cursor-pointer ${
              isSaved
                ? 'text-amber-500 bg-amber-50 border-amber-200'
                : 'text-slate-400 hover:text-amber-500 hover:bg-slate-50 border-slate-200'
            }`}
            title={isSaved ? 'Tersimpan di Favorit' : 'Simpan ke Favorit'}
            aria-label={isSaved ? 'Tersimpan di Favorit' : 'Simpan ke Favorit'}
          >
            <i
              className={`fa-bookmark ${
                isSaved ? 'fa-solid text-amber-500' : 'fa-regular'
              } text-sm`}
            ></i>
          </button>
          {isApplied ? (
            <span className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold text-xs border border-emerald-200">
              <i className="fa-solid fa-circle-check text-emerald-500 text-[11px]"></i> Dilamar
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onApply(job)}
              className="h-9 px-4 rounded-lg bg-[#16B3A3] hover:bg-[#109485] text-white font-medium text-xs transition-colors shadow-sm cursor-pointer"
            >
              Lamar Lowongan
            </button>
          )}
        </div>
      </div>
    </article>
  );
});

export default function Beranda({ jobs: propJobs = [], loadingJobs = false }) {
  const navigate = useNavigate();
  const { user, appliedJobs, savedJobIds, toggleSaveJob } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [activeCategoryPill, setActiveCategoryPill] = useState('Semua');
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_CARDS);

  const debouncedSearch = useDebounce(searchQuery, 300);

  const [authModal, setAuthModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    actionType: 'apply',
    jobTitle: '',
    companyName: '',
  });

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_CARDS);
  }, [debouncedSearch, selectedLocation, activeCategoryPill]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const section = document.getElementById('lowongan-unggulan');
    if (section) {
      section.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenDetail = useCallback(
    (jobId) => {
      navigate(`/jobs?detail=${jobId}`);
    },
    [navigate]
  );

  const handleApply = useCallback(
    (job) => {
      navigate(`/jobs?apply=${job.id}`);
    },
    [navigate]
  );

  const handleSave = useCallback(
    (job) => {
      if (user?.role !== 'pelamar') {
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
    },
    [user?.role, toggleSaveJob]
  );

  const jobCards = useMemo(() => {
    return filterJobs(propJobs, { onlyOpen: true }).map((job) => {
      const categoryText = job.categoryLabel || job.categoryKey || 'General';
      return {
        id: job.id,
        title: job.title,
        company: job.company,
        logo: job.logo || '/assets/logo.png',
        category: categoryText,
        categoryKey: job.categoryKey || categoryText,
        categoryLabel: categoryText,
        type: job.type || 'Full-time',
        tags: [
          { label: categoryText, bg: 'bg-[#CCFBF1]', text: 'text-[#16B3A3]' },
          { label: job.type || 'Full-time', bg: 'bg-[#EFF6FF]', text: 'text-[#1D4ED8]' },
          { label: job.salary || 'Kompetitif', bg: 'bg-slate-100', text: 'text-slate-700' },
        ],
        desc:
          job.description && job.description !== '-'
            ? job.description
            : `Lowongan ${job.title} di ${job.company}.`,
        location: job.location || 'Indonesia',
      };
    });
  }, [propJobs]);

  const categoryPills = useMemo(() => {
    const uniqueCats = Array.from(new Set(jobCards.map((j) => j.category).filter(Boolean)));
    return ['Semua', ...uniqueCats];
  }, [jobCards]);

  const filteredJobCards = useMemo(() => {
    return filterJobs(jobCards, {
      search: debouncedSearch,
      category: activeCategoryPill,
      location: selectedLocation,
    });
  }, [jobCards, debouncedSearch, activeCategoryPill, selectedLocation]);

  const visibleJobCards = useMemo(() => {
    return filteredJobCards.slice(0, visibleCount);
  }, [filteredJobCards, visibleCount]);

  const savedSet = useMemo(() => new Set(savedJobIds), [savedJobIds]);
  const appliedSet = useMemo(() => new Set(appliedJobs.map((a) => a.id)), [appliedJobs]);

  return (
    <div>
      <section className="w-full bg-gradient-to-r from-[#00193F] to-[#16B3A3] pt-14 pb-16 px-4 text-center text-white shadow-md mb-10">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight mb-3">
            Temukan Karir Impianmu di <span className="text-[#99F6E4]">AYOKERJA!</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-200 max-w-2xl mx-auto mb-8 leading-relaxed">
            Platform job recruitment online resmi untuk menghubungkan pencari kerja dengan perusahaan terverifikasi di
            seluruh Indonesia.
          </p>

          <form
            onSubmit={handleSearchSubmit}
            className="bg-white p-2 sm:p-2.5 rounded-2xl sm:rounded-xl shadow-lg flex flex-col sm:flex-row items-center gap-3 max-w-3xl mx-auto border border-slate-200/80"
          >
            <div className="flex-1 flex items-center gap-3 px-3 py-1.5 sm:py-0 w-full">
              <i className="fa-solid fa-magnifying-glass text-slate-400 text-sm"></i>
              <input
                type="text"
                name="q"
                placeholder="Cari posisi pekerjaan atau nama perusahaan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none bg-transparent"
              />
            </div>

            <div className="flex items-center gap-2 px-3 py-2 sm:py-0 w-full sm:w-auto border-t sm:border-t-0 sm:border-l border-slate-200 text-slate-600 text-xs sm:text-sm">
              <i className="fa-solid fa-location-dot text-slate-400 text-xs"></i>
              <select
                name="lokasi"
                aria-label="Filter Provinsi"
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="bg-transparent focus:outline-none cursor-pointer text-slate-700 text-xs sm:text-sm pr-2 w-full sm:w-auto"
              >
                <option value="">Semua Provinsi</option>
                <option value="Jakarta">DKI Jakarta</option>
                <option value="Jawa Barat">Jawa Barat</option>
                <option value="Jawa Tengah">Jawa Tengah</option>
                <option value="Jawa Timur">Jawa Timur</option>
                <option value="Sulawesi Selatan">Sulawesi Selatan</option>
                <option value="Bali">Bali</option>
                <option value="Remote">Remote</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-[#16B3A3] hover:bg-[#109485] text-white font-semibold text-xs sm:text-sm transition-colors shadow-sm"
            >
              Cari Lowongan
            </button>
          </form>
        </div>
      </section>

      <div className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <section id="statistik-platform" className="mb-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-xl shrink-0">
                <i className="fa-solid fa-city"></i>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-[#00193F]">300+</div>
                <div className="text-xs text-slate-500 font-medium">Perusahaan Terverifikasi</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-[#00193F] text-xl shrink-0">
                <i className="fa-solid fa-users"></i>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-[#00193F]">10.000+</div>
                <div className="text-xs text-slate-500 font-medium">Pelamar Terdaftar</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-xl shrink-0">
                <i className="fa-solid fa-briefcase"></i>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-[#00193F]">1.200+</div>
                <div className="text-xs text-slate-500 font-medium">Lowongan Aktif</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-xl shrink-0">
                <i className="fa-solid fa-circle-check"></i>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-[#00193F]">94%</div>
                <div className="text-xs text-slate-500 font-medium">Tingkat Kelulusan</div>
              </div>
            </div>
          </div>
        </section>

        <section id="lowongan-unggulan" className="mb-14 scroll-mt-24">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#00193F]">Rekomendasi Pekerjaan Unggulan</h2>
              <p className="text-xs text-slate-500 mt-1">
                Pilihan posisi terbaik yang disesuaikan dengan kebutuhan industri saat ini
              </p>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-2 md:pb-0 text-xs">
              {categoryPills.map((pill) => (
                <button
                  type="button"
                  key={pill}
                  onClick={() => setActiveCategoryPill(pill)}
                  className={`px-3.5 py-1.5 rounded-lg font-semibold shrink-0 cursor-pointer transition-colors ${
                    activeCategoryPill === pill
                      ? 'bg-[#16B3A3] text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-600 hover:border-[#16B3A3] hover:text-[#16B3A3]'
                  }`}
                >
                  {pill}
                </button>
              ))}
            </div>
          </div>

          {(debouncedSearch || selectedLocation || activeCategoryPill !== 'Semua') && (
            <div className="flex flex-wrap items-center gap-2 mb-6 bg-slate-50 p-3 rounded-2xl border border-slate-200/80 text-xs">
              <span className="text-slate-500 font-semibold">Filter aktif:</span>
              {debouncedSearch && (
                <span className="bg-white border border-slate-200 px-2.5 py-1 rounded-lg text-slate-800 font-bold">
                  "{debouncedSearch}"
                </span>
              )}
              {selectedLocation && (
                <span className="bg-white border border-teal-200 text-[#16B3A3] px-2.5 py-1 rounded-lg font-bold flex items-center gap-1">
                  <i className="fa-solid fa-location-dot text-[10px]"></i> {selectedLocation}
                </span>
              )}
              {activeCategoryPill !== 'Semua' && (
                <span className="bg-white border border-slate-200 text-slate-700 px-2.5 py-1 rounded-lg font-bold">
                  Kategori: {activeCategoryPill}
                </span>
              )}
              <span className="text-slate-400 font-medium ml-1">
                ({filteredJobCards.length} lowongan ditemukan)
              </span>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedLocation('');
                  setActiveCategoryPill('Semua');
                }}
                className="ml-auto text-xs font-bold text-rose-600 hover:underline flex items-center gap-1"
              >
                <i className="fa-solid fa-arrow-rotate-left text-[10px]"></i> Reset Filter
              </button>
            </div>
          )}

          {loadingJobs && jobCards.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 shadow-sm text-xs sm:text-sm text-slate-500">
              <i className="fa-solid fa-arrows-rotate fa-spin text-[#16B3A3] mr-2"></i>
              Memuat rekomendasi lowongan dari database...
            </div>
          ) : filteredJobCards.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-3xl border border-slate-200/80 p-8 shadow-sm">
              <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-200 text-slate-400 mx-auto flex items-center justify-center text-xl mb-3">
                <i className="fa-solid fa-magnifying-glass"></i>
              </div>
              <h3 className="text-base font-bold text-[#00193F] mb-1">Tidak Ditemukan Lowongan</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mb-4">
                Belum ada lowongan yang sesuai dengan kata kunci atau daerah yang Anda cari. Coba pilih provinsi lain atau reset filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedLocation('');
                  setActiveCategoryPill('Semua');
                }}
                className="px-5 py-2.5 rounded-lg bg-[#16B3A3] text-white font-semibold text-xs hover:bg-[#109485] transition-all shadow-sm"
              >
                Tampilkan Semua Lowongan
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {visibleJobCards.map((job) => (
                  <KartuLowonganBeranda
                    key={job.id}
                    job={job}
                    isSaved={savedSet.has(job.id)}
                    isApplied={appliedSet.has(job.id)}
                    onOpenDetail={handleOpenDetail}
                    onSave={handleSave}
                    onApply={handleApply}
                  />
                ))}
              </div>

              {filteredJobCards.length > visibleCount && (
                <div className="mt-8 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + INITIAL_VISIBLE_CARDS)}
                    className="px-6 py-2.5 rounded-xl bg-white border border-slate-200 text-[#00193F] hover:border-[#16B3A3] hover:text-[#16B3A3] font-semibold text-xs sm:text-sm shadow-sm transition-colors cursor-pointer"
                  >
                    Muat Lebih Banyak ({filteredJobCards.length - visibleCount} tersisa)
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <PeringatanWajibLogin
        isOpen={authModal.isOpen}
        onClose={() => setAuthModal((prev) => ({ ...prev, isOpen: false }))}
        title={authModal.title}
        message={authModal.message}
        actionType={authModal.actionType}
        jobTitle={authModal.jobTitle}
        companyName={authModal.companyName}
      />
    </div>
  );
}
