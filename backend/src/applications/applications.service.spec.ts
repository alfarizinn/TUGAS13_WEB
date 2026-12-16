import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { ApplicationStage } from '@prisma/client';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ApplicationsService } from './applications.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('ApplicationsService', () => {
  let service: ApplicationsService;
  let prismaMock: {
    job: { findUnique: ReturnType<typeof vi.fn> };
    user: { findUnique: ReturnType<typeof vi.fn> };
    application: {
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };

  beforeEach(() => {
    prismaMock = {
      job: { findUnique: vi.fn() },
      user: { findUnique: vi.fn() },
      application: {
        findUnique: vi.fn(),
        create: vi.fn(),
        findMany: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    };
    service = new ApplicationsService(prismaMock as unknown as PrismaService);
  });

  it('should reject applying to a closed job', async () => {
    prismaMock.job.findUnique.mockResolvedValue({ id: 1, isClosed: true });

    await expect(service.apply(10, { jobId: 1 })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('should reject duplicate applications for the same job and user', async () => {
    prismaMock.job.findUnique.mockResolvedValue({ id: 1, isClosed: false });
    prismaMock.application.findUnique.mockResolvedValue({ id: 99 });

    await expect(service.apply(10, { jobId: 1 })).rejects.toThrow(
      ConflictException,
    );
  });

  it('should create an application when valid', async () => {
    prismaMock.job.findUnique.mockResolvedValue({ id: 1, isClosed: false });
    prismaMock.application.findUnique.mockResolvedValue(null);
    prismaMock.user.findUnique.mockResolvedValue({
      id: 10,
      name: 'Andi',
      email: 'andi@example.com',
      phone: '081234',
      resumeName: 'CV.pdf',
      linkedin: null,
    });
    const createdApp = { id: 5, jobId: 1, userId: 10, stage: ApplicationStage.BARU };
    prismaMock.application.create.mockResolvedValue(createdApp);

    const result = await service.apply(10, { jobId: 1 });

    expect(result.statusCode).toBe(201);
    expect(result.data).toEqual(createdApp);
  });

  it('should forbid withdrawing another user application', async () => {
    prismaMock.application.findUnique.mockResolvedValue({ id: 5, userId: 999 });

    await expect(service.withdraw(10, 5)).rejects.toThrow(ForbiddenException);
  });

  it('should update application stage for owning company', async () => {
    prismaMock.application.findUnique.mockResolvedValue({
      id: 5,
      job: { companyId: 3 },
    });
    prismaMock.application.update.mockResolvedValue({
      id: 5,
      stage: ApplicationStage.INTERVIEW,
    });

    const result = await service.updateStage(5, ApplicationStage.INTERVIEW, 3);

    expect(result.statusCode).toBe(200);
    expect(result.data.stage).toBe(ApplicationStage.INTERVIEW);
  });
});
