import { apiRequest } from './apiClient';

export async function parseJobWithAiApi(text) {
  return apiRequest('/ai/parse-job', {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}