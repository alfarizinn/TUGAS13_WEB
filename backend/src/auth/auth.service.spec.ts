import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AuthService } from './auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('AuthService', () => {
  let service: AuthService;
  let prismaMock: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
      findFirst: ReturnType<typeof vi.fn>;
    };
    $transaction: ReturnType<typeof vi.fn>;
  };
  let jwtServiceMock: {
    sign: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    prismaMock = {
      user: {
        findUnique: vi.fn(),
        findFirst: vi.fn(),
      },
      $transaction: vi.fn(),
    };
    jwtServiceMock = {
      sign: vi.fn().mockReturnValue('mock-jwt-token'),
    };
    service = new AuthService(
      prismaMock as unknown as PrismaService,
      jwtServiceMock as unknown as JwtService,
    );
  });

  it('should register a new PELAMAR user and return accessToken', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.$transaction.mockImplementation(async (callback: any) => {
      return callback({
        user: {
          create: vi.fn().mockResolvedValue({
            id: 1,
            name: 'Budi',
            email: 'budi@example.com',
            password: 'hashed-password',
            role: Role.PELAMAR,
            phone: null,
            bio: null,
            linkedin: null,
            resumeName: null,
            createdAt: new Date(),
          }),
        },
        company: { create: vi.fn() },
      });
    });

    const result = await service.register({
      name: 'Budi',
      email: 'budi@example.com',
      password: 'password123',
      role: Role.PELAMAR,
    });

    expect(result.statusCode).toBe(201);
    expect(result.data.accessToken).toBe('mock-jwt-token');
    expect(result.data.user.email).toBe('budi@example.com');
    expect((result.data.user as Record<string, unknown>).password).toBeUndefined();
  });

  it('should throw ConflictException if email is already registered', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 1, email: 'budi@example.com' });

    await expect(
      service.register({
        name: 'Budi',
        email: 'budi@example.com',
        password: 'password123',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('should login with valid email or username and return JWT token', async () => {
    const hashedPassword = await bcrypt.hash('secret123', 10);
    prismaMock.user.findFirst.mockResolvedValue({
      id: 2,
      name: 'Siti',
      username: 'siti99',
      email: 'siti@example.com',
      password: hashedPassword,
      role: Role.PELAMAR,
      phone: null,
      bio: null,
      linkedin: null,
      resumeName: null,
      company: null,
      createdAt: new Date(),
    });

    const result = await service.login({
      identifier: 'siti99',
      password: 'secret123',
    });

    expect(result.statusCode).toBe(200);
    expect(result.data.accessToken).toBe('mock-jwt-token');
    expect(result.data.user.name).toBe('Siti');
    expect(result.data.user.username).toBe('siti99');
  });

  it('should throw UnauthorizedException when password is wrong', async () => {
    const hashedPassword = await bcrypt.hash('correct-password', 10);
    prismaMock.user.findFirst.mockResolvedValue({
      id: 2,
      email: 'siti@example.com',
      password: hashedPassword,
    });

    await expect(
      service.login({
        identifier: 'siti@example.com',
        password: 'wrong-password',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
