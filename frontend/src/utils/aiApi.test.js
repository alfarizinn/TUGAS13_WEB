import { describe, it, expect, vi, afterEach } from 'vitest';
import { parseJobWithAiApi } from './aiApi.js';

describe('parseJobWithAiApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mengirim request POST ke /ai/parse-job dan mengembalikan payload draf lowongan', async () => {
    // Arrange
    const mockResponse = {
      draft: {
        title: 'Backend Engineer',
        department: 'Software & AI',
        type: 'Full-time',
        workPolicy: 'Hybrid',
        location: 'Bandung',
        experienceLevel: 'Mid Level (2-4 Thn)',
        minSalary: 14,
        maxSalary: 20,
        showSalary: true,
        deadline: '2027-01-31',
        description: 'Membangun REST API.',
        qualifications: 'Pengalaman NestJS.',
        skills: ['NestJS', 'PostgreSQL'],
      },
      warning: null,
    };

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockResponse,
    });

    // Act
    const hasil = await parseJobWithAiApi('Dibutuhkan Backend Engineer Full-time di Bandung');

    // Assert
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [calledUrl, calledOptions] = fetchSpy.mock.calls[0];
    expect(calledUrl).toContain('/ai/parse-job');
    expect(calledOptions.method).toBe('POST');
    expect(JSON.parse(calledOptions.body)).toEqual({
      text: 'Dibutuhkan Backend Engineer Full-time di Bandung',
    });
    expect(hasil).toEqual(mockResponse);
  });

  it('melempar Error dengan pesan jelas dari backend ketika validasi DTO atau API gagal', async () => {
    // Arrange
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({
        message: ['Teks terlalu pendek (minimal 10 karakter).'],
      }),
    });

    // Act & Assert
    await expect(parseJobWithAiApi('pendek')).rejects.toThrow(
      'Teks terlalu pendek (minimal 10 karakter).'
    );
  });
});
