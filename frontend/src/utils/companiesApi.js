import { apiRequest } from './apiClient.js';

export async function fetchCompaniesApi() {
  const res = await apiRequest('/companies');
  return Array.isArray(res?.data) ? res.data : [];
}

export async function fetchCompanyByIdApi(id) {
  const res = await apiRequest(`/companies/${id}`);
  return res?.data || null;
}

export async function updateMyCompanyApi(payload) {
  const res = await apiRequest('/companies/me', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return res?.data;
}
