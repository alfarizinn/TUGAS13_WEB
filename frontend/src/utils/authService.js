import { apiRequest, setAuthToken } from './apiClient.js';

export function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  const parts = email.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || !domain || local.includes(' ') || domain.includes(' ')) return false;
  const dotIndex = domain.indexOf('.');
  return dotIndex > 0 && dotIndex < domain.length - 1;
}

function mapPelamarUser(user, accessToken) {
  return {
    id: user.id,
    nama: user.name,
    username: user.username || '',
    email: user.email,
    telepon: user.phone || '',
    linkedin: user.linkedin || '',
    ringkasan: user.bio || '',
    resumeName: user.resumeName || '',
    accessToken,
  };
}

function mapPerusahaanUser(user, accessToken) {
  return {
    id: user.id,
    companyId: user.company?.id ?? null,
    namaPerusahaan: user.company?.name || user.name,
    email: user.email,
    industri: user.company?.industry || 'Teknologi Informasi & SaaS',
    lokasi: user.company?.location || 'Jakarta, Indonesia',
    website: user.company?.website || '',
    logo: user.company?.logo || '/assets/logo.png',
    accessToken,
  };
}

/**
 * Login pelamar ke endpoint POST /auth/login dan simpan JWT token.
 */
export async function authenticatePelamar(identifier, passwordInput) {
  const cleanIdentifier = String(identifier || '').trim().toLowerCase();
  const password = String(passwordInput || '');

  if (!cleanIdentifier) {
    throw new Error('Alamat email atau username pelamar wajib diisi.');
  }
  if (password.length < 6) {
    throw new Error('Kata sandi minimal terdiri dari 6 karakter.');
  }

  const res = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: cleanIdentifier, password }),
  });

  const { accessToken, user } = res.data;
  if (user?.role !== 'PELAMAR') {
    throw new Error('Akun ini terdaftar sebagai Perusahaan. Silakan login di portal Perusahaan.');
  }

  setAuthToken(accessToken);
  return mapPelamarUser(user, accessToken);
}

/**
 * Registrasi akun pelamar baru ke endpoint POST /auth/register.
 */
export async function registerPelamarAccount({ username, fullName, email, passwordInput }) {
  const cleanUsername = String(username || '').trim().toLowerCase();
  const cleanFullName = String(fullName || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const password = String(passwordInput || '');

  if (!cleanUsername || !cleanFullName || !cleanEmail) {
    throw new Error('Mohon lengkapi username, nama lengkap, dan alamat email.');
  }
  if (cleanUsername.includes(' ')) {
    throw new Error('Username tidak boleh mengandung spasi.');
  }
  if (!isValidEmail(cleanEmail)) {
    throw new Error('Format alamat email tidak valid.');
  }
  if (password.length < 6) {
    throw new Error('Kata sandi baru minimal harus 6 karakter.');
  }

  const res = await apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: cleanFullName,
      username: cleanUsername,
      email: cleanEmail,
      password,
      role: 'PELAMAR',
    }),
  });

  const { accessToken, user } = res.data;
  setAuthToken(accessToken);
  return mapPelamarUser(user, accessToken);
}

/**
 * Login perusahaan ke endpoint POST /auth/login dan simpan JWT token.
 */
export async function authenticatePerusahaan(emailInput, passwordInput) {
  const email = String(emailInput || '').trim().toLowerCase();
  const password = String(passwordInput || '');

  if (!isValidEmail(email)) {
    throw new Error('Masukkan alamat email resmi perusahaan yang valid.');
  }
  if (password.length < 6) {
    throw new Error('Kata sandi akun perusahaan minimal 6 karakter.');
  }

  const res = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  const { accessToken, user } = res.data;
  if (user?.role !== 'PERUSAHAAN') {
    throw new Error('Akun ini terdaftar sebagai Pelamar. Silakan login di portal Pelamar.');
  }

  setAuthToken(accessToken);
  return mapPerusahaanUser(user, accessToken);
}

/**
 * Registrasi akun perusahaan baru ke endpoint POST /auth/register.
 */
export async function registerPerusahaanAccount({ companyName, industry, phone, email, passwordInput }) {
  const cleanName = String(companyName || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPhone = String(phone || '').trim();
  const password = String(passwordInput || '');

  if (!cleanName || !cleanEmail || !cleanPhone) {
    throw new Error('Mohon lengkapi nama perusahaan, nomor telepon kantor, dan email PIC.');
  }
  if (!isValidEmail(cleanEmail)) {
    throw new Error('Format email PIC / HR Recruiter tidak valid.');
  }
  if (password.length < 6) {
    throw new Error('Kata sandi akun perusahaan minimal 6 karakter.');
  }

  const res = await apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      name: cleanName,
      companyName: cleanName,
      industry: industry || 'Teknologi & Bisnis Digital',
      phone: cleanPhone,
      email: cleanEmail,
      password,
      role: 'PERUSAHAAN',
    }),
  });

  const { accessToken, user } = res.data;
  setAuthToken(accessToken);
  return mapPerusahaanUser(user, accessToken);
}

/**
 * Mengambil profil user aktif dari GET /auth/me berdasarkan JWT token tersimpan.
 */
export async function fetchCurrentUserProfile() {
  const res = await apiRequest('/auth/me');
  return res?.data || null;
}
