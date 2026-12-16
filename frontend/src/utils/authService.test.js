import { describe, it, expect } from 'vitest';
import { isValidEmail } from './authService.js';

describe('isValidEmail', () => {
  it('mengembalikan true untuk format email standar dan subdomain yang valid', () => {
    // Arrange
    const emailPelamar = 'pelamar@ayokerja.id';
    const emailPerusahaan = 'hr@careers.google.co.id';

    // Act
    const hasilPelamar = isValidEmail(emailPelamar);
    const hasilPerusahaan = isValidEmail(emailPerusahaan);

    // Assert
    expect(hasilPelamar).toBe(true);
    expect(hasilPerusahaan).toBe(true);
  });

  it('mengembalikan false jika tidak ada simbol @ atau terdapat lebih dari satu @', () => {
    // Arrange
    const tanpaAt = 'daniramadh47.gmail.com';
    const doubleAt = 'hr@@google.co.id';

    // Act
    const hasilTanpaAt = isValidEmail(tanpaAt);
    const hasilDoubleAt = isValidEmail(doubleAt);

    // Assert
    expect(hasilTanpaAt).toBe(false);
    expect(hasilDoubleAt).toBe(false);
  });

  it('mengembalikan false jika bagian domain tidak punya ekstensi titik yang benar', () => {
    // Arrange
    const tanpaTitik = 'admin@localhost';
    const titikDiAwal = 'user@.id';
    const titikDiAkhir = 'user@ayokerja.';

    // Act & Assert
    expect(isValidEmail(tanpaTitik)).toBe(false);
    expect(isValidEmail(titikDiAwal)).toBe(false);
    expect(isValidEmail(titikDiAkhir)).toBe(false);
  });

  it('mengembalikan false untuk input kosong, mengandung spasi, atau bukan string', () => {
    // Arrange
    const denganSpasi = 'pelamar baru@ayokerja.id';

    // Act & Assert
    expect(isValidEmail(denganSpasi)).toBe(false);
    expect(isValidEmail('')).toBe(false);
    expect(isValidEmail(null)).toBe(false);
    expect(isValidEmail(1030223)).toBe(false);
  });
});
