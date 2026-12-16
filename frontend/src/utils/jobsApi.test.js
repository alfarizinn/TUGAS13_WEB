import { describe, it, expect } from 'vitest';
import { parseSalaryRange } from './jobsApi.js';

describe('parseSalaryRange', () => {
  it('mengekstrak nilai gaji minimum dan maksimum dari format teks rentang standar', () => {
    // Arrange
    const teksGaji = 'Rp 18 - 26 Juta';

    // Act
    const hasil = parseSalaryRange(teksGaji);

    // Assert
    expect(hasil).toEqual({
      minSalary: 18,
      maxSalary: 26,
      showSalary: true,
    });
  });

  it('menyamakan nilai minimum dan maksimum jika teks hanya berisi satu nominal', () => {
    // Arrange
    const teksNominalTunggal = 'Rp 15 Juta';

    // Act
    const hasil = parseSalaryRange(teksNominalTunggal);

    // Assert
    expect(hasil).toEqual({
      minSalary: 15,
      maxSalary: 15,
      showSalary: true,
    });
  });

  it('menormalisasi urutan angka jika batas bawah tertulis lebih besar dari batas atas', () => {
    // Arrange
    const teksTerbalik = 'Rp 35 - 20 Juta';

    // Act
    const hasil = parseSalaryRange(teksTerbalik);

    // Assert
    expect(hasil.minSalary).toBe(20);
    expect(hasil.maxSalary).toBe(35);
    expect(hasil.showSalary).toBe(true);
  });

  it('mengembalikan showSalary false untuk teks tanpa nominal positif atau input tidak valid', () => {
    // Arrange
    const tanpaAngka = 'Kompetitif';
    const gajiNol = 'Rp 0';

    // Act
    const hasilKompetitif = parseSalaryRange(tanpaAngka);
    const hasilNol = parseSalaryRange(gajiNol);
    const hasilNull = parseSalaryRange(null);

    // Assert
    expect(hasilKompetitif).toEqual({ minSalary: 0, maxSalary: 0, showSalary: false });
    expect(hasilNol).toEqual({ minSalary: 0, maxSalary: 0, showSalary: false });
    expect(hasilNull).toEqual({ minSalary: 0, maxSalary: 0, showSalary: false });
  });
});
