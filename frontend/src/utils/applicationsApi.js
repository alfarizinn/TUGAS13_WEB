import { apiRequest } from './apiClient.js';

const STAGE_LABEL_MAP = {
  BARU: 'Terkirim',
  REVIEW: 'Di-review',
  INTERVIEW: 'Interview',
  DITERIMA: 'Diterima',
  DITOLAK: 'Ditolak',
};

export function mapApiApplicationToPelamarItem(app) {
  const job = app.job || {};
  return {
    id: app.jobId,
    applicationId: app.id,
    title: job.title || 'Lowongan Kerja',
    company: job.company || 'Perusahaan',
    logo: job.logo || '/assets/logo.png',
    location: job.location || 'Indonesia',
    salary: job.salary || 'Kompetitif',
    type: job.type || 'Full-time',
    category: job.categoryLabel || job.categoryKey || 'Teknologi',
    date: app.createdAt ? String(app.createdAt).split('T')[0] : new Date().toISOString().split('T')[0],
    status: STAGE_LABEL_MAP[app.stage] || 'Terkirim',
    stage: app.stage,
    candidateName: app.candidateName,
    candidateEmail: app.candidateEmail,
    candidatePhone: app.candidatePhone || '',
    resumeName: app.resumeName || 'Resume.pdf',
    coverLetter: app.coverLetter || '',
    portfolioUrl: app.portfolioUrl || '',
    expectedSalary: app.expectedSalary || '',
  };
}

export function mapApiApplicationToCompanyApplicant(app) {
  const job = app.job || {};
  return {
    id: app.id,
    jobId: app.jobId,
    jobTitle: job.title || 'Posisi Lowongan',
    name: app.candidateName,
    email: app.candidateEmail,
    phone: app.candidatePhone || '-',
    appliedDate: app.createdAt ? String(app.createdAt).split('T')[0] : '',
    stage: (app.stage || 'BARU').toLowerCase(),
    matchScore: 90,
    skills: [job.categoryLabel || job.categoryKey || 'Profesional', job.type || 'Full-time'],
    resumeName: app.resumeName || 'CV_Pelamar.pdf',
    experience: 'Terverifikasi via AYOKERJA!',
    education: '-',
    coverNote: app.coverLetter || 'Tidak ada catatan tambahan.',
    portfolioUrl: app.portfolioUrl || '',
    expectedSalary: app.expectedSalary || '',
  };
}

export async function applyToJobApi(payload) {
  const res = await apiRequest('/applications', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res?.data;
}

export async function fetchMyApplicationsApi() {
  const res = await apiRequest('/applications/me');
  return Array.isArray(res?.data) ? res.data : [];
}

export async function withdrawApplicationApi(applicationId) {
  const res = await apiRequest(`/applications/${applicationId}`, {
    method: 'DELETE',
  });
  return res?.data;
}

export async function fetchCompanyApplicationsApi(filters = {}) {
  const params = new URLSearchParams();
  if (filters.jobId && filters.jobId !== 'all') params.set('jobId', String(filters.jobId));
  if (filters.stage) params.set('stage', String(filters.stage).toUpperCase());

  const query = params.toString();
  const res = await apiRequest(`/applications/company${query ? `?${query}` : ''}`);
  return Array.isArray(res?.data) ? res.data : [];
}

export async function updateApplicationStageApi(applicationId, stage) {
  const res = await apiRequest(`/applications/${applicationId}/stage`, {
    method: 'PATCH',
    body: JSON.stringify({ stage: String(stage).toUpperCase() }),
  });
  return res?.data;
}
