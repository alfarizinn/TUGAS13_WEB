import { describe, it, expect } from 'vitest';
import { filterJobs, matchesProvinceOrCity } from './jobFilters.js';

const sampleJobs = [
  {
    id: 1,
    title: 'Senior Cloud & DevOps Engineer',
    company: 'PT Google Indonesia',
    location: 'SCBD, Jakarta Selatan',
    categoryKey: 'IT',
    categoryLabel: 'Cloud Infrastructure',
    type: 'Hybrid',
    isClosed: false,
  },
  {
    id: 2,
    title: 'Senior UI/UX & Visual Designer',
    company: 'PT Adobe Systems Indonesia',
    location: 'Bandung, Jawa Barat',
    categoryKey: 'Design',
    categoryLabel: 'UI/UX Design',
    type: 'Remote',
    isClosed: false,
  },
  {
    id: 3,
    title: 'Restaurant Operations & QA Lead',
    company: 'PT Sari Burger Indonesia',
    location: 'Surabaya, Jawa Timur',
    categoryKey: 'Operations',
    categoryLabel: 'Operations & F&B',
    type: 'Full-time',
    isClosed: true,
  },
];

describe('filterJobs & matchesProvinceOrCity', () => {
  it('menyaring lowongan berdasarkan kata kunci dan pemetaan kota ke provinsi', () => {
    // Arrange
    const filters = { search: 'designer', location: 'Jawa Barat' };

    // Act
    const hasil = filterJobs(sampleJobs, filters);
    const cocokScbdKeJakarta = matchesProvinceOrCity('SCBD, Jakarta Selatan', 'Jakarta');

    // Assert
    expect(hasil).toHaveLength(1);
    expect(hasil[0].company).toBe('PT Adobe Systems Indonesia');
    expect(cocokScbdKeJakarta).toBe(true);
  });

  it('menyembunyikan lowongan yang sudah tutup saat opsi onlyOpen bernilai true', () => {
    // Arrange
    const filters = { onlyOpen: true };

    // Act
    const hasilTerbuka = filterJobs(sampleJobs, filters);

    // Assert
    expect(hasilTerbuka).toHaveLength(2);
    expect(hasilTerbuka.some((job) => job.isClosed)).toBe(false);
  });

  it('mengembalikan array kosong jika tidak ada lowongan yang cocok tanpa mengubah data asli', () => {
    // Arrange
    const salinanAwal = [...sampleJobs];

    // Act
    const hasil = filterJobs(sampleJobs, { search: 'Data Scientist', location: 'Bali' });

    // Assert
    expect(hasil).toEqual([]);
    expect(sampleJobs).toEqual(salinanAwal);
  });

  it('menangani input tidak valid atau properti lowongan kosong tanpa error', () => {
    // Arrange
    const dataTidakLengkap = [null, { id: 99, title: null, company: undefined, location: null }];

    // Act
    const hasilNull = filterJobs(null, { search: 'cloud' });
    const hasilObjekRusak = filterJobs(dataTidakLengkap, { search: 'cloud' });

    // Assert
    expect(hasilNull).toEqual([]);
    expect(hasilObjekRusak).toEqual([]);
    expect(matchesProvinceOrCity(null, 'Jakarta')).toBe(false);
  });
});
