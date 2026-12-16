import { apiRequest } from './apiClient.js';

export async function fetchJobs(filters = {}) {
  const params = new URLSearchParams();
  if (filters.search) params.set('search', filters.search);
  if (filters.categoryKey) params.set('categoryKey', filters.categoryKey);
  if (filters.type) params.set('type', filters.type);

  const query = params.toString();
  const res = await apiRequest(`/jobs${query ? `?${query}` : ''}`);
  return Array.isArray(res?.data) ? res.data : [];
}

export async function fetchJobById(id) {
  const res = await apiRequest(`/jobs/${id}`);
  return res?.data || null;
}

export async function createJob(jobData) {
  const res = await apiRequest('/jobs', {
    method: 'POST',
    body: JSON.stringify(jobData),
  });
  return res?.data;
}

export async function updateJob(id, jobData) {
  const res = await apiRequest(`/jobs/${id}`, {
    method: 'PUT',
    body: JSON.stringify(jobData),
  });
  return res?.data;
}

export async function deleteJob(id) {
  const res = await apiRequest(`/jobs/${id}`, {
    method: 'DELETE',
  });
  return res?.data;
}

export async function fetchJobStatistics() {
  const res = await apiRequest('/jobs/statistics');
  return res?.data || { totalJobs: 0, activeJobs: 0, closedJobs: 0 };
}

export function parseSalaryRange(salaryText) {
  if (!salaryText || typeof salaryText !== 'string') {
    return { minSalary: 0, maxSalary: 0, showSalary: false };
  }
  const matches = salaryText.match(/\d+/g);
  if (!matches || matches.length === 0) {
    return { minSalary: 0, maxSalary: 0, showSalary: false };
  }
  const firstVal = Number(matches[0]) || 0;
  const secondVal = matches[1] !== undefined ? Number(matches[1]) || 0 : firstVal;
  if (firstVal <= 0 && secondVal <= 0) {
    return { minSalary: 0, maxSalary: 0, showSalary: false };
  }
  const minSalary = Math.min(firstVal, secondVal);
  const maxSalary = Math.max(firstVal, secondVal);
  return { minSalary, maxSalary, showSalary: true };
}

export function parseApplicantsCount(applicantsText) {
  if (typeof applicantsText === 'number') return applicantsText;
  if (!applicantsText || typeof applicantsText !== 'string') return 0;
  const match = applicantsText.match(/\d+/);
  return match ? Number(match[0]) : 0;
}

export function mapApiJobToCompanyJob(apiJob) {
  const { minSalary, maxSalary, showSalary } = parseSalaryRange(apiJob.salary);
  return {
    id: apiJob.id,
    title: apiJob.title,
    company: apiJob.company,
    logo: apiJob.logo || '/assets/logo.png',
    department: apiJob.categoryLabel || apiJob.categoryKey || 'General',
    categoryKey: apiJob.categoryKey || 'General',
    categoryLabel: apiJob.categoryLabel || apiJob.categoryKey || 'General',
    type: apiJob.type || 'Full-time',
    workPolicy: apiJob.type || 'Full-time',
    location: apiJob.location,
    minSalary,
    maxSalary,
    showSalary,
    salary: apiJob.salary,
    experienceLevel: 'Mid-Senior Level',
    deadline: apiJob.deadline || '2026-12-31',
    createdAt: apiJob.createdAt ? String(apiJob.createdAt).split('T')[0] : new Date().toISOString().split('T')[0],
    status: apiJob.isClosed ? 'Ditutup' : 'Aktif',
    isClosed: Boolean(apiJob.isClosed),
    description: apiJob.description || '-',
    qualifications: 'Memiliki pengalaman relevan di bidangnya dan kemampuan komunikasi yang baik.',
    skills: [apiJob.categoryLabel || apiJob.categoryKey || 'Profesional', apiJob.type || 'Full-time'],
    applicantsCount: parseApplicantsCount(apiJob.applicants),
    applicants: apiJob.applicants || '0 Pelamar',
  };
}

export function mapCompanyJobToApiPayload(companyJob, companyProfile = {}) {
  const minSal = Number(companyJob.minSalary) || 0;
  const maxSal = Number(companyJob.maxSalary) || 0;
  const hasNumericSalary = companyJob.showSalary !== false && (minSal > 0 || maxSal > 0);
  const salary = hasNumericSalary
    ? `Rp ${minSal} - ${maxSal} Juta`
    : companyJob.salary || 'Kompetitif';

  const department = companyJob.department || companyJob.categoryLabel || companyJob.categoryKey || 'General';

  return {
    title: companyJob.title,
    company: companyProfile?.name || companyJob.company || 'Perusahaan Mitra',
    logo: companyProfile?.logo || companyJob.logo || '/assets/logo.png',
    location: companyJob.location || 'Jakarta Selatan',
    categoryKey: companyJob.categoryKey || department,
    categoryLabel: department,
    type: companyJob.type || 'Full-time',
    salary,
    description: companyJob.description || '-',
    applicants: `${companyJob.applicantsCount ?? 0} Pelamar`,
    deadline: companyJob.deadline || '31 Des 2026',
    isClosed: companyJob.status === 'Ditutup' || Boolean(companyJob.isClosed),
  };
}
