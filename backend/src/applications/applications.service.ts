import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { ApplicationStage } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateApplicationDto } from './dto/create-application.dto.js';

@Injectable()
export class ApplicationsService {
  constructor(private readonly prisma: PrismaService) {}

  async apply(userId: number, dto: CreateApplicationDto) {
    const jobId = Number(dto.jobId);
    if (!jobId) {
      throw new BadRequestException('jobId wajib diisi');
    }

    const job = await this.prisma.job.findUnique({ where: { id: jobId } });
    if (!job) {
      throw new NotFoundException(`Lowongan dengan ID ${jobId} tidak ditemukan`);
    }
    if (job.isClosed) {
      throw new BadRequestException('Lowongan ini sudah ditutup');
    }

    const existing = await this.prisma.application.findUnique({
      where: { jobId_userId: { jobId, userId } },
    });
    if (existing) {
      throw new ConflictException('Anda sudah melamar pada lowongan ini');
    }

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan');
    }

    const application = await this.prisma.application.create({
      data: {
        jobId,
        userId,
        candidateName: dto.candidateName?.trim() || user.name,
        candidateEmail: dto.candidateEmail?.trim() || user.email,
        candidatePhone: dto.candidatePhone?.trim() || user.phone || null,
        resumeName: dto.resumeName?.trim() || user.resumeName || null,
        coverLetter: dto.coverLetter?.trim() || null,
        portfolioUrl: dto.portfolioUrl?.trim() || user.linkedin || null,
        expectedSalary: dto.expectedSalary?.trim() || null,
      },
      include: {
        job: true,
      },
    });

    return {
      statusCode: 201,
      message: 'Lamaran berhasil dikirim',
      data: application,
    };
  }

  async findMyApplications(userId: number) {
    const applications = await this.prisma.application.findMany({
      where: { userId },
      include: { job: true },
      orderBy: { createdAt: 'desc' },
    });

    return {
      statusCode: 200,
      message: 'Riwayat lamaran berhasil diambil',
      total: applications.length,
      data: applications,
    };
  }

  async withdraw(userId: number, applicationId: number) {
    const application = await this.prisma.application.findUnique({
      where: { id: applicationId },
    });

    if (!application) {
      throw new NotFoundException(`Lamaran dengan ID ${applicationId} tidak ditemukan`);
    }
    if (application.userId !== userId) {
      throw new ForbiddenException('Anda tidak berhak membatalkan lamaran ini');
    }

    await this.prisma.application.delete({ where: { id: applicationId } });

    return {
      statusCode: 200,
      message: 'Lamaran berhasil dibatalkan',
      data: application,
    };
  }

  async findForCompany(
    companyId?: number | null,
    jobId?: number,
    stage?: ApplicationStage,
  ) {
    const where: any = {};

    if (jobId) {
      where.jobId = jobId;
    }
    if (stage) {
      where.stage = stage;
    }
    if (companyId) {
      where.job = {
        OR: [{ companyId }, { companyId: null }],
      };
    }

    const applications = await this.prisma.application.findMany({
      where,
      include: {
        job: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            linkedin: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      statusCode: 200,
      message: 'Daftar pelamar berhasil diambil',
      total: applications.length,
      data: applications,
    };
  }

  async updateStage(
    applicationId: number,
    stage: ApplicationStage,
    companyId?: number | null,
  ) {
    if (!Object.values(ApplicationStage).includes(stage)) {
      throw new BadRequestException(
        `Stage tidak valid. Gunakan: ${Object.values(ApplicationStage).join(', ')}`,
      );
    }

    const application = await this.prisma.application.findUnique({
      where: { id: applicationId },
      include: { job: true },
    });

    if (!application) {
      throw new NotFoundException(`Lamaran dengan ID ${applicationId} tidak ditemukan`);
    }

    if (
      companyId &&
      application.job.companyId !== null &&
      application.job.companyId !== companyId
    ) {
      throw new ForbiddenException('Lamaran ini bukan milik perusahaan Anda');
    }

    const updated = await this.prisma.application.update({
      where: { id: applicationId },
      data: { stage },
      include: { job: true },
    });

    return {
      statusCode: 200,
      message: `Status lamaran diperbarui menjadi ${stage}`,
      data: updated,
    };
  }
}
