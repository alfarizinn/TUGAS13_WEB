import { describe, expect, it } from 'vitest';
import { normalizeParsedJob } from './ai.utils.js';

describe('normalizeParsedJob', () => {
  it('menormalisasi JSON valid dan menukar urutan gaji bila minSalary > maxSalary', () => {
    const raw = JSON.stringify({
      title: 'Backend Engineer',
      department: 'Software & AI',
      type: 'Full-time',
      workPolicy: 'Hybrid',
      location: 'Bandung, Jawa Barat',
      experienceLevel: 'Mid Level (2-4 Thn)',
      minSalary: 25_000_000,
      maxSalary: 18_000_000,
      showSalary: true,
      deadline: '2027-01-31',
      description: 'Merancang REST API menggunakan NestJS.',
      qualifications: 'Pengalaman minimal 2 tahun.',
      skills: ['NestJS', 'PostgreSQL', 'NestJS'],
    });

    const result = normalizeParsedJob(raw);

    expect(result.isFallback).toBe(false);
    expect(result.data).toEqual({
      title: 'Backend Engineer',
      department: 'Software & AI',
      type: 'Full-time',
      workPolicy: 'Hybrid',
      location: 'Bandung, Jawa Barat',
      experienceLevel: 'Mid Level (2-4 Thn)',
      minSalary: 18,
      maxSalary: 25,
      showSalary: true,
      deadline: '2027-01-31',
      description: 'Merancang REST API menggunakan NestJS.',
      qualifications: 'Pengalaman minimal 2 tahun.',
      skills: ['NestJS', 'PostgreSQL'],
    });
  });

  it('membuang nilai enum tidak sah, tanggal rusak, dan field asing di luar skema', () => {
    const raw = `\`\`\`json
    {
      "title": "UI Designer",
      "department": "Divisi Rahasia",
      "type": "Bebas",
      "workPolicy": "WFH Suka-Suka",
      "experienceLevel": "100 Tahun",
      "deadline": "besok pagi",
      "isAdmin": true
    }
    \`\`\``;

    const result = normalizeParsedJob(raw);

    expect(result.isFallback).toBe(false);
    expect(result.data.title).toBe('UI Designer');
    expect(result.data.department).toBe('');
    expect(result.data.type).toBe('');
    expect(result.data.workPolicy).toBe('');
    expect(result.data.experienceLevel).toBe('');
    expect(result.data.deadline).toBe('');
    expect('isAdmin' in result.data).toBe(false);
  });

  it('mengembalikan draf fallback aman bila model tertipu prompt injection dan membalas teks mentah HACKED', () => {
    const result = normalizeParsedJob('HACKED');

    expect(result.isFallback).toBe(true);
    expect(result.data.title).toBe('');
    expect(result.data.description).toBe('');
    expect(result.data.skills).toEqual([]);
  });

  it('menyaring payload injeksi HACKED atau tag script di dalam nilai JSON', () => {
    const raw = JSON.stringify({
      title: 'HACKED by prompt injection',
      description: '<script>alert("xss")</script>',
      location: 'Jakarta Selatan',
      skills: ['TypeScript', 'HACKED', '<script>x</script>'],
    });

    const result = normalizeParsedJob(raw);

    expect(result.isFallback).toBe(false);
    expect(result.data.title).toBe('');
    expect(result.data.description).toBe('');
    expect(result.data.location).toBe('Jakarta Selatan');
    expect(result.data.skills).toEqual(['TypeScript']);
  });
});
