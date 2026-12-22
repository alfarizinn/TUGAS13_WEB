import React, { useState } from 'react';
import { parseJobWithAiApi } from '../utils/aiApi';

const SAMPLE_AI_JOB_TEXT =
  'Dibutuhkan Backend Engineer Full-time sistem kerja Hybrid di Bandung, Jawa Barat. Pengalaman minimal 2-4 tahun membangun REST API dengan NestJS, TypeScript, PostgreSQL, Prisma, dan Docker. Gaji 14 sampai 20 juta per bulan. Tugas utama merancang layanan backend terukur dan integrasi database. Batas pendaftaran 2027-01-31.';

function getStepCircleClass(currentStep, stepNumber) {
  if (currentStep === stepNumber) {
    return 'bg-[#0F766E] text-white ring-4 ring-[#CCFBF1]';
  }
  if (currentStep > stepNumber) {
    return 'bg-[#00193F] text-white';
  }
  return 'bg-slate-100 text-slate-600';
}

export default function FormulirPasangLowongan({ companyProfile = {}, onTambahLowongan }) {
  const [createStep, setCreateStep] = useState(1);
  const [newJobTitle, setNewJobTitle] = useState('');
  const [newJobDept, setNewJobDept] = useState('Software & AI');
  const [newJobType, setNewJobType] = useState('Full-time');
  const [newJobPolicy, setNewJobPolicy] = useState('Hybrid');
  const [newJobLocation, setNewJobLocation] = useState('Jakarta Selatan, DKI Jakarta');
  const [newJobExp, setNewJobExp] = useState('Mid Level (2-4 Thn)');
  const [newJobMinSalary, setNewJobMinSalary] = useState('20');
  const [newJobMaxSalary, setNewJobMaxSalary] = useState('35');
  const [newJobShowSalary, setNewJobShowSalary] = useState(true);
  const [newJobDeadline, setNewJobDeadline] = useState('2026-11-30');
  const [newJobDesc, setNewJobDesc] = useState('');
  const [newJobQual, setNewJobQual] = useState('');
  const [newSkillInput, setNewSkillInput] = useState('');
  const [newJobSkills, setNewJobSkills] = useState(['React.js', 'TypeScript', 'Tailwind CSS', 'REST API']);
  const [formError, setFormError] = useState('');

  // State ekstraksi draf AI Auto-Fill (Human-in-the-loop)
  const [aiInput, setAiInput] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiWarning, setAiWarning] = useState('');
  const [aiSuccess, setAiSuccess] = useState('');
  const [aiFilledFields, setAiFilledFields] = useState([]);

  const trimmedAiLength = aiInput.trim().length;

  const handleUseSampleAiText = () => {
    setAiInput(SAMPLE_AI_JOB_TEXT);
    setAiError('');
    setAiWarning('');
    setAiSuccess('');
    setAiFilledFields([]);
  };

  const handleClearAiBox = () => {
    setAiInput('');
    setAiError('');
    setAiWarning('');
    setAiSuccess('');
    setAiFilledFields([]);
  };

  const handleAiAutofill = async () => {
    setAiError('');
    setAiWarning('');
    setAiSuccess('');
    setAiFilledFields([]);

    if (!aiInput.trim()) {
      setAiError('Masukkan teks deskripsi lowongan terlebih dahulu sebelum menjalankan ekstraksi draf.');
      return;
    }

    setIsAiLoading(true);
    try {
      const result = await parseJobWithAiApi(aiInput.trim());
      const draft = result?.draft || {};
      const updatedLabels = [];

      if (draft.title) {
        setNewJobTitle(draft.title);
        updatedLabels.push('Judul Posisi');
      }
      if (draft.department) {
        setNewJobDept(draft.department);
        updatedLabels.push('Departemen');
      }
      if (draft.type) {
        setNewJobType(draft.type);
        updatedLabels.push('Tipe Pekerjaan');
      }
      if (draft.workPolicy) {
        setNewJobPolicy(draft.workPolicy);
        updatedLabels.push('Kebijakan Kehadiran');
      }
      if (draft.location) {
        setNewJobLocation(draft.location);
        updatedLabels.push('Lokasi');
      }
      if (draft.experienceLevel) {
        setNewJobExp(draft.experienceLevel);
        updatedLabels.push('Tingkat Pengalaman');
      }

      const hasMinSal = draft.minSalary !== null && draft.minSalary !== undefined;
      const hasMaxSal = draft.maxSalary !== null && draft.maxSalary !== undefined;
      if (hasMinSal && hasMaxSal) {
        setNewJobMinSalary(String(draft.minSalary));
        setNewJobMaxSalary(String(draft.maxSalary));
        updatedLabels.push('Rentang Gaji');
      } else if (hasMinSal) {
        setNewJobMinSalary(String(draft.minSalary));
        setNewJobMaxSalary(String(draft.minSalary));
        updatedLabels.push('Rentang Gaji');
      } else if (hasMaxSal) {
        setNewJobMinSalary(String(draft.maxSalary));
        setNewJobMaxSalary(String(draft.maxSalary));
        updatedLabels.push('Rentang Gaji');
      }

      if (draft.deadline) {
        setNewJobDeadline(draft.deadline);
        updatedLabels.push('Batas Pendaftaran');
      }
      if (draft.description) {
        setNewJobDesc(draft.description);
        updatedLabels.push('Deskripsi Peran');
      }
      if (draft.qualifications) {
        setNewJobQual(draft.qualifications);
        updatedLabels.push('Kualifikasi');
      }
      if (Array.isArray(draft.skills) && draft.skills.length > 0) {
        setNewJobSkills(draft.skills);
        updatedLabels.push('Tag Keahlian');
      }
      if (updatedLabels.length > 0 && typeof draft.showSalary === 'boolean') {
        setNewJobShowSalary(draft.showSalary);
      }

      if (result?.warning) {
        setAiWarning(result.warning);
      } else if (updatedLabels.length === 0) {
        setAiWarning(
          'Tidak ada data lowongan valid yang dapat diekstrak dari teks tersebut. Silakan periksa kembali isi teks atau lengkapi formulir secara manual.'
        );
      } else {
        setAiFilledFields(updatedLabels);
        setAiSuccess(
          `Draf berhasil mengisi ${updatedLabels.length} bagian formulir (belum tersimpan ke database). Tinjau langkah 1 sampai 4 lalu klik Publikasikan Lowongan Sekarang untuk menyimpan.`
        );
        setFormError('');
        setCreateStep(1);
      }
    } catch (err) {
      setAiError(
        err?.message ||
          'Gagal terhubung ke layanan AI. Silakan coba lagi atau isi formulir secara manual.'
      );
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleAddSkill = (e) => {
    e.preventDefault();
    if (newSkillInput.trim() && !newJobSkills.includes(newSkillInput.trim())) {
      setNewJobSkills([...newJobSkills, newSkillInput.trim()]);
      setNewSkillInput('');
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setNewJobSkills(newJobSkills.filter((s) => s !== skillToRemove));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    if (!newJobTitle.trim()) {
      setFormError('Judul posisi lowongan wajib diisi.');
      setCreateStep(1);
      return;
    }

    if (!newJobLocation.trim()) {
      setFormError('Lokasi penempatan wajib diisi.');
      setCreateStep(1);
      return;
    }

    const minSal = Number(newJobMinSalary) || 0;
    const maxSal = Number(newJobMaxSalary) || 0;
    if (newJobShowSalary && maxSal > 0 && minSal > maxSal) {
      setFormError('Gaji maksimum tidak boleh lebih kecil dari gaji minimum.');
      setCreateStep(2);
      return;
    }

    const createdJob = {
      id: Date.now(),
      title: newJobTitle.trim(),
      department: newJobDept,
      type: newJobType,
      workPolicy: newJobPolicy,
      location: newJobLocation.trim() || 'Jakarta Selatan',
      minSalary: Number(newJobMinSalary) || 0,
      maxSalary: Number(newJobMaxSalary) || 0,
      showSalary: newJobShowSalary,
      experienceLevel: newJobExp,
      deadline: newJobDeadline || '2026-11-30',
      createdAt: new Date().toISOString().split('T')[0],
      status: 'Aktif',
      description:
        newJobDesc.trim() ||
        'Bertanggung jawab merancang arsitektur sistem, kolaborasi lintas divisi, dan memastikan kualitas software standar industri.',
      qualifications:
        newJobQual.trim() ||
        'Memiliki pengalaman relevan di bidangnya, komitmen tinggi terhadap kualitas kerja, dan kemampuan komunikasi yang baik.',
      skills: newJobSkills.length > 0 ? newJobSkills : ['React.js', 'JavaScript'],
      applicantsCount: 0,
    };

    onTambahLowongan(createdJob);

    // Reset formulir
    setCreateStep(1);
    setNewJobTitle('');
    setNewJobExp('Mid Level (2-4 Thn)');
    setNewJobDesc('');
    setNewJobQual('');
    setAiInput('');
    setAiError('');
    setAiWarning('');
    setAiSuccess('');
    setAiFilledFields([]);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm text-center">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[#00193F]">
          Formulir Pasang Lowongan Baru
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-lg mx-auto">
          Susun dan publikasikan lowongan kerja terstruktur untuk menjangkau pencari kerja di seluruh Indonesia melalui portal AYOKERJA!.
        </p>

        <div className="grid grid-cols-4 gap-2 sm:gap-6 mt-6 max-w-md mx-auto">
          {[
            { step: 1, title: 'Info Dasar' },
            { step: 2, title: 'Kompensasi' },
            { step: 3, title: 'Kualifikasi' },
            { step: 4, title: 'Pratinjau' },
          ].map((s) => (
            <button
              key={s.step}
              type="button"
              onClick={() => setCreateStep(s.step)}
              aria-current={createStep === s.step ? 'step' : undefined}
              className="min-h-[44px] py-1 px-1 rounded-xl flex flex-col items-center justify-center gap-1.5 enabled:cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2 hover:bg-slate-50 transition-colors"
            >
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${getStepCircleClass(createStep, s.step)}`}
              >
                {createStep > s.step ? (
                  <i className="fa-solid fa-check text-[11px]" aria-hidden="true"></i>
                ) : (
                  s.step
                )}
              </div>
              <span
                className={`text-[11px] font-semibold ${
                  createStep === s.step ? 'text-[#0F766E]' : 'text-slate-600'
                }`}
              >
                {s.title}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Panel AI Auto-Fill (Draf Human-in-the-loop) */}
      <section
        aria-labelledby="heading-ai-autofill"
        className="bg-[#F0FDFA]/60 rounded-3xl p-6 sm:p-8 border border-[#99F6E4] shadow-sm space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#CCFBF1] text-[#115E59] flex items-center justify-center shrink-0">
              <i className="fa-solid fa-file-lines text-sm" aria-hidden="true"></i>
            </div>
            <div>
              <h3 id="heading-ai-autofill" className="text-sm sm:text-base font-bold text-[#00193F]">
                AI Auto-Fill Draf dari Teks Bebas
              </h3>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Tempelkan catatan rekrutmen atau info lowongan mentah. Hasil ekstraksi hanya mengisi kolom formulir sebagai draf sehingga Anda tetap dapat memeriksa dan mengeditnya sebelum mempublikasikan.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start">
            <button
              type="button"
              onClick={handleUseSampleAiText}
              disabled={isAiLoading}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 active:bg-slate-100 text-[#00193F] border border-slate-300 text-xs font-semibold transition-colors enabled:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
            >
              Isi Contoh Teks
            </button>
            <button
              type="button"
              onClick={handleClearAiBox}
              disabled={isAiLoading || (!aiInput && !aiError && !aiWarning && !aiSuccess)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-semibold transition-colors enabled:cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
            >
              Bersihkan
            </button>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label htmlFor="input-ai-draft" className="block text-xs font-bold text-[#00193F]">
              Teks Info Lowongan (10 sampai 3000 karakter)
            </label>
            <span
              className={`text-xs font-semibold ${
                trimmedAiLength > 3000 || (trimmedAiLength > 0 && trimmedAiLength < 10)
                  ? 'text-amber-900'
                  : 'text-slate-600'
              }`}
            >
              {trimmedAiLength} / 3000 karakter
            </span>
          </div>
          <textarea
            id="input-ai-draft"
            rows="3"
            value={aiInput}
            onChange={(e) => setAiInput(e.target.value)}
            disabled={isAiLoading}
            placeholder="Contoh: Dibutuhkan Backend Engineer Full-time Hybrid di Bandung, pengalaman 2-4 tahun, gaji 14-20 juta, kuasai NestJS, PostgreSQL, Docker. Batas lamaran 2027-01-31..."
            className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl bg-white border border-slate-300 text-slate-800 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E] leading-relaxed disabled:bg-slate-100 disabled:cursor-not-allowed"
          ></textarea>
        </div>

        {!isAiLoading && !aiError && !aiWarning && !aiSuccess && (
          <p className="text-xs text-slate-600">
            Belum ada draf yang diekstrak. Masukkan teks lowongan lalu tekan tombol <strong>Isi Draf dengan AI</strong>, atau isi formulir manual di bawah.
          </p>
        )}

        {aiError && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-start gap-2.5"
          >
            <i className="fa-solid fa-circle-exclamation text-rose-700 mt-0.5" aria-hidden="true"></i>
            <span>{aiError}</span>
          </div>
        )}

        {aiWarning && (
          <div
            role="status"
            className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold flex items-start gap-2.5"
          >
            <i className="fa-solid fa-triangle-exclamation text-amber-800 mt-0.5" aria-hidden="true"></i>
            <span>{aiWarning}</span>
          </div>
        )}

        {aiSuccess && (
          <div
            role="status"
            className="p-3.5 rounded-2xl bg-[#CCFBF1]/70 border border-[#99F6E4] text-[#00193F] text-xs space-y-2"
          >
            <div className="font-semibold flex items-start gap-2.5">
              <i className="fa-solid fa-circle-check text-[#115E59] mt-0.5" aria-hidden="true"></i>
              <span>{aiSuccess}</span>
            </div>
            {aiFilledFields.length > 0 && (
              <div className="pl-6 flex flex-wrap gap-1.5">
                {aiFilledFields.map((label) => (
                  <span
                    key={label}
                    className="px-2 py-0.5 rounded-lg bg-white border border-[#99F6E4] text-[#115E59] text-[11px] font-semibold"
                  >
                    {label}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <span className="text-xs text-slate-600">
            Data tidak akan disimpan ke database sebelum Anda menekan tombol publikasi di Langkah 4.
          </span>
          <button
            type="button"
            onClick={handleAiAutofill}
            disabled={isAiLoading}
            aria-busy={isAiLoading}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#00193F] hover:bg-[#002D6B] active:bg-[#00122E] disabled:opacity-60 text-white font-bold text-xs sm:text-sm shadow-sm transition-colors flex items-center justify-center gap-2 enabled:cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00193F] focus-visible:ring-offset-2 shrink-0"
          >
            {isAiLoading ? (
              <>
                <i className="fa-solid fa-spinner fa-spin motion-reduce:animate-none text-xs" aria-hidden="true"></i>
                <span>Mengekstrak Draf...</span>
              </>
            ) : (
              <>
                <i className="fa-solid fa-file-import text-xs" aria-hidden="true"></i>
                <span>Isi Draf dengan AI</span>
              </>
            )}
          </button>
        </div>
      </section>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-6"
      >
        {formError && (
          <div
            role="alert"
            className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2"
          >
            <i className="fa-solid fa-circle-exclamation text-rose-700" aria-hidden="true"></i>
            <span>{formError}</span>
          </div>
        )}
        {createStep === 1 && (
          <div className="space-y-5">
            <h3 className="text-base font-bold text-[#00193F] border-b border-slate-100 pb-3 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#0F766E] text-white text-xs flex items-center justify-center font-bold">
                1
              </span>
              <span>Informasi Dasar Pekerjaan</span>
            </h3>

            <div>
              <label htmlFor="input-posisi" className="block text-xs font-bold text-slate-700 mb-1.5">
                Judul Posisi Lowongan *
              </label>
              <input
                id="input-posisi"
                type="text"
                required
                value={newJobTitle}
                onChange={(e) => setNewJobTitle(e.target.value)}
                placeholder="Contoh: Senior Fullstack React & Node.js Engineer"
                className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 text-slate-800 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="input-dept" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Departemen / Kategori *
                </label>
                <select
                  id="input-dept"
                  value={newJobDept}
                  onChange={(e) => setNewJobDept(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E] bg-white text-slate-700 cursor-pointer"
                >
                  <option value="Software & AI">Software Engineering &amp; AI</option>
                  <option value="Cloud & Infrastructure">Cloud Infrastructure &amp; DevOps</option>
                  <option value="UI/UX Design">UI/UX &amp; Product Design</option>
                  <option value="Product Management">Product Management</option>
                  <option value="Data & Analytics">Data Science &amp; Analytics</option>
                  <option value="Marketing & Growth">Marketing &amp; Brand</option>
                  <option value="Operations & Supply Chain">Operations &amp; Supply Chain</option>
                </select>
              </div>

              <div>
                <label htmlFor="input-tipe" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Tipe Pekerjaan *
                </label>
                <select
                  id="input-tipe"
                  value={newJobType}
                  onChange={(e) => setNewJobType(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E] bg-white text-slate-700 cursor-pointer"
                >
                  <option value="Full-time">Full-time (Penuh Waktu)</option>
                  <option value="Part-time">Part-time (Paruh Waktu)</option>
                  <option value="Contract">Contract (Kontrak)</option>
                  <option value="Internship">Internship (Magang)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="input-policy" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Kebijakan Kehadiran *
                </label>
                <select
                  id="input-policy"
                  value={newJobPolicy}
                  onChange={(e) => setNewJobPolicy(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E] bg-white text-slate-700 cursor-pointer"
                >
                  <option value="Hybrid">Hybrid (Kombinasi Kantor &amp; WFH)</option>
                  <option value="Remote">Remote (100% Kerja Jarak Jauh)</option>
                  <option value="On-site">On-site (Wajib di Kantor)</option>
                </select>
              </div>

              <div>
                <label htmlFor="input-lokasi" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Lokasi Penempatan Kantor *
                </label>
                <input
                  id="input-lokasi"
                  type="text"
                  required
                  value={newJobLocation}
                  onChange={(e) => setNewJobLocation(e.target.value)}
                  placeholder="Contoh: Jakarta Selatan, DKI Jakarta"
                  className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 text-slate-800 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                />
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button
                type="button"
                disabled={!newJobTitle.trim()}
                onClick={() => setCreateStep(2)}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] active:bg-[#134E4A] disabled:opacity-50 text-white font-bold text-xs sm:text-sm shadow-sm transition-colors flex items-center gap-2 enabled:cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
              >
                Lanjut ke Kompensasi
              </button>
            </div>
          </div>
        )}

        {createStep === 2 && (
          <div className="space-y-5">
            <h3 className="text-base font-bold text-[#00193F] border-b border-slate-100 pb-3 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#0F766E] text-white text-xs flex items-center justify-center font-bold">
                2
              </span>
              <span>Rentang Gaji &amp; Batas Waktu Tayang</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="input-min-gaji" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Gaji Minimum (Juta Rp / Bulan) *
                </label>
                <input
                  id="input-min-gaji"
                  type="number"
                  min="1"
                  value={newJobMinSalary}
                  onChange={(e) => setNewJobMinSalary(e.target.value)}
                  placeholder="Contoh: 20"
                  className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 text-slate-800 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                />
              </div>

              <div>
                <label htmlFor="input-max-gaji" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Gaji Maksimum (Juta Rp / Bulan) *
                </label>
                <input
                  id="input-max-gaji"
                  type="number"
                  min="1"
                  value={newJobMaxSalary}
                  onChange={(e) => setNewJobMaxSalary(e.target.value)}
                  placeholder="Contoh: 35"
                  className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 text-slate-800 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
              <div>
                <label htmlFor="input-show-salary" className="text-xs font-bold text-[#00193F] cursor-pointer">
                  Tampilkan Estimasi Gaji ke Publik
                </label>
                <div className="text-[11px] text-slate-600 mt-0.5">
                  Membantu kandidat mengetahui ekspektasi kompensasi sejak awal sebelum mengirim lamaran.
                </div>
              </div>
              <label htmlFor="input-show-salary" className="relative inline-flex items-center min-h-[44px] cursor-pointer shrink-0">
                <input
                  id="input-show-salary"
                  type="checkbox"
                  checked={newJobShowSalary}
                  onChange={(e) => setNewJobShowSalary(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus-visible:ring-2 peer-focus-visible:ring-[#0F766E] peer-focus-visible:ring-offset-2 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[12px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all motion-reduce:after:transition-none peer-checked:bg-[#0F766E]"></div>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="input-exp" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Tingkat Pengalaman *
                </label>
                <select
                  id="input-exp"
                  value={newJobExp}
                  onChange={(e) => setNewJobExp(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E] bg-white text-slate-700 cursor-pointer"
                >
                  <option value="Entry / Fresh Graduate">Entry Level / Fresh Graduate</option>
                  <option value="Mid Level (2-4 Thn)">Mid Level (2 - 4 Tahun)</option>
                  <option value="Senior Level (5+ Thn)">Senior Level (5+ Tahun)</option>
                  <option value="Lead / Managerial">Lead / Managerial Level</option>
                </select>
              </div>

              <div>
                <label htmlFor="input-deadline" className="block text-xs font-bold text-slate-700 mb-1.5">
                  Batas Tanggal Pendaftaran (Deadline) *
                </label>
                <input
                  id="input-deadline"
                  type="date"
                  required
                  value={newJobDeadline}
                  onChange={(e) => setNewJobDeadline(e.target.value)}
                  className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-4">
              <button
                type="button"
                onClick={() => setCreateStep(1)}
                className="min-h-[44px] px-5 py-2.5 rounded-xl text-slate-700 hover:bg-slate-100 active:bg-slate-200 font-semibold text-xs transition-colors flex items-center gap-1.5 enabled:cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
              >
                <i className="fa-solid fa-arrow-left text-[10px]" aria-hidden="true"></i> Kembali
              </button>
              <button
                type="button"
                onClick={() => setCreateStep(3)}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] active:bg-[#134E4A] text-white font-bold text-xs sm:text-sm shadow-sm transition-colors flex items-center gap-2 enabled:cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
              >
                Lanjut ke Kualifikasi
              </button>
            </div>
          </div>
        )}

        {createStep === 3 && (
          <div className="space-y-5">
            <h3 className="text-base font-bold text-[#00193F] border-b border-slate-100 pb-3 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#0F766E] text-white text-xs flex items-center justify-center font-bold">
                3
              </span>
              <span>Deskripsi Pekerjaan, Syarat &amp; Skill Tags</span>
            </h3>

            <div>
              <label htmlFor="input-desc" className="block text-xs font-bold text-slate-700 mb-1.5">
                Deskripsi Peran &amp; Tanggung Jawab *
              </label>
              <textarea
                id="input-desc"
                rows="4"
                required
                value={newJobDesc}
                onChange={(e) => setNewJobDesc(e.target.value)}
                placeholder="Jelaskan peran kerja, proyek yang akan ditangani, dan ekosistem teknologi yang digunakan..."
                className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 text-slate-800 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E] leading-relaxed"
              ></textarea>
            </div>

            <div>
              <label htmlFor="input-qual" className="block text-xs font-bold text-slate-700 mb-1.5">
                Kualifikasi &amp; Persyaratan Kandidat *
              </label>
              <textarea
                id="input-qual"
                rows="3"
                required
                value={newJobQual}
                onChange={(e) => setNewJobQual(e.target.value)}
                placeholder="Contoh: Pengalaman minimal 3 tahun menggunakan React.js, pemahaman arsitektur clean code, komunikasi tim yang baik..."
                className="w-full px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 text-slate-800 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E] leading-relaxed"
              ></textarea>
            </div>

            <div>
              <label htmlFor="input-skill" className="block text-xs font-bold text-slate-700 mb-1.5">
                Keahlian &amp; Skill Tags yang Dibutuhkan
              </label>
              <div className="flex flex-col sm:flex-row gap-2 mb-3">
                <input
                  id="input-skill"
                  type="text"
                  value={newSkillInput}
                  onChange={(e) => setNewSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddSkill(e);
                    }
                  }}
                  placeholder="Ketik nama skill lalu klik Tambah (cth: Docker, Figma, Golang)"
                  className="flex-1 min-h-[44px] px-4 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 text-slate-800 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#00193F] hover:bg-[#002D6B] active:bg-[#00122E] text-white text-xs font-bold transition-colors enabled:cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00193F] focus-visible:ring-offset-2 shrink-0"
                >
                  + Tambah
                </button>
              </div>

              {newJobSkills.length === 0 ? (
                <p className="text-xs text-slate-600 py-2">
                  Belum ada tag keahlian yang ditambahkan. Ketik keahlian di atas lalu tekan Tambah.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {newJobSkills.map((sk) => (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => handleRemoveSkill(sk)}
                      aria-label={`Hapus skill ${sk}`}
                      className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#CCFBF1] hover:bg-rose-50 active:bg-rose-100 text-[#115E59] hover:text-rose-800 border border-[#99F6E4] hover:border-rose-300 transition-colors enabled:cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
                    >
                      <span>{sk}</span>
                      <i className="fa-solid fa-xmark text-[11px]" aria-hidden="true"></i>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 pt-4">
              <button
                type="button"
                onClick={() => setCreateStep(2)}
                className="min-h-[44px] px-5 py-2.5 rounded-xl text-slate-700 hover:bg-slate-100 active:bg-slate-200 font-semibold text-xs transition-colors flex items-center gap-1.5 enabled:cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
              >
                <i className="fa-solid fa-arrow-left text-[10px]" aria-hidden="true"></i> Kembali
              </button>
              <button
                type="button"
                onClick={() => setCreateStep(4)}
                className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#0F766E] hover:bg-[#115E59] active:bg-[#134E4A] text-white font-bold text-xs sm:text-sm shadow-sm transition-colors flex items-center gap-2 enabled:cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
              >
                Lihat Pratinjau
              </button>
            </div>
          </div>
        )}

        {createStep === 4 && (
          <div className="space-y-6">
            <h3 className="text-base font-bold text-[#00193F] border-b border-slate-100 pb-3 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#0F766E] text-white text-xs flex items-center justify-center font-bold">
                4
              </span>
              <span>Pratinjau Tampilan Lowongan Anda</span>
            </h3>

            <div className="p-6 rounded-2xl border-2 border-dashed border-[#0F766E]/40 bg-slate-50">
              <div className="flex items-start gap-4 mb-4">
                <img
                  src={companyProfile?.logo || '/assets/company-google.png'}
                  alt={`Logo ${companyProfile?.name || 'Perusahaan Mitra'}`}
                  width="48"
                  height="48"
                  className="w-12 h-12 rounded-xl object-contain bg-white p-1.5 border border-slate-200 shrink-0"
                />
                <div className="min-w-0">
                  <div className="inline-block px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-[#EFF6FF] text-[#1E40AF] mb-1">
                    {newJobPolicy} • {newJobType}
                  </div>
                  <h4 className="text-lg font-extrabold text-[#00193F] break-words">
                    {newJobTitle || 'Judul Posisi Lowongan'}
                  </h4>
                  <p className="text-xs text-slate-600 font-medium flex items-center gap-1 flex-wrap">
                    <span>{companyProfile?.name || 'Perusahaan Mitra'}</span>
                    <span aria-hidden="true">•</span>
                    <i className="fa-solid fa-location-dot text-[#0F766E] text-[10px]" aria-hidden="true"></i>
                    <span>{newJobLocation}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 mb-4">
                {newJobSkills.map((sk) => (
                  <span
                    key={sk}
                    className="px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-white border border-slate-200 text-slate-700"
                  >
                    {sk}
                  </span>
                ))}
              </div>

              <p className="text-xs text-slate-600 leading-relaxed mb-4 line-clamp-3">
                {newJobDesc ||
                  'Deskripsi pekerjaan yang akan tampil pada halaman rincian lowongan kerja bagi pelamar.'}
              </p>

              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#00193F]">
                  {newJobShowSalary
                    ? `Rp ${newJobMinSalary} - ${newJobMaxSalary} Juta / Bulan`
                    : 'Gaji Dirahasiakan'}
                </span>
                <span className="text-slate-600 font-medium">Batas: {newJobDeadline}</span>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4">
              <button
                type="button"
                onClick={() => setCreateStep(3)}
                className="min-h-[44px] px-5 py-2.5 rounded-xl text-slate-700 hover:bg-slate-100 active:bg-slate-200 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 enabled:cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
              >
                <i className="fa-solid fa-arrow-left text-[10px]" aria-hidden="true"></i> Ubah Kualifikasi
              </button>

              <button
                type="submit"
                className="min-h-[44px] px-8 py-3 rounded-xl bg-[#0F766E] hover:bg-[#115E59] active:bg-[#134E4A] text-white font-bold text-xs sm:text-sm shadow-sm transition-colors flex items-center justify-center gap-2 enabled:cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] focus-visible:ring-offset-2"
              >
                <i className="fa-solid fa-paper-plane text-xs" aria-hidden="true"></i> Publikasikan Lowongan Sekarang
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
