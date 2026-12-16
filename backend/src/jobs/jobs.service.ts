import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateJobDto } from './dto/create-job.dto.js';
import { UpdateJobDto } from './dto/update-job.dto.js';

@Injectable()
export class JobsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(search?: string, categoryKey?: string, type?: string) {
    const where: any = {};

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } },
        { location: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (categoryKey) {
      where.categoryKey = { equals: categoryKey, mode: 'insensitive' };
    }

    if (type) {
      where.type = { equals: type, mode: 'insensitive' };
    }

    const jobs = await this.prisma.job.findMany({
      where,
      orderBy: { id: 'asc' },
    });

    return {
      statusCode: 200,
      message: 'Berhasil mengambil daftar lowongan',
      total: jobs.length,
      data: jobs,
    };
  }

  async findOne(id: number) {
    const job = await this.prisma.job.findUnique({
      where: { id },
    });

    if (!job) {
      throw new NotFoundException(`Lowongan dengan ID ${id} tidak ditemukan`);
    }

    return {
      statusCode: 200,
      message: 'Detail lowongan ditemukan',
      data: job,
    };
  }

  async create(createJobDto: CreateJobDto) {
    const newJob = await this.prisma.job.create({
      data: {
        title: createJobDto.title,
        company: createJobDto.company,
        logo: createJobDto.logo || '/assets/logo.png',
        location: createJobDto.location,
        categoryKey: createJobDto.categoryKey || 'General',
        categoryLabel: createJobDto.categoryLabel || createJobDto.categoryKey || 'General',
        type: createJobDto.type || 'Full-time',
        salary: createJobDto.salary || 'Kompetitif',
        description: createJobDto.description || '-',
        applicants: createJobDto.applicants || '0 Pelamar',
        deadline: createJobDto.deadline || '31 Des 2026',
        isClosed: createJobDto.isClosed ?? false,
      },
    });

    return {
      statusCode: 201,
      message: 'Lowongan kerja berhasil ditambahkan',
      data: newJob,
    };
  }

  async update(id: number, updateJobDto: UpdateJobDto) {
    await this.findOne(id);

    const updatedJob = await this.prisma.job.update({
      where: { id },
      data: updateJobDto,
    });

    return {
      statusCode: 200,
      message: 'Lowongan kerja berhasil diperbarui',
      data: updatedJob,
    };
  }

  async remove(id: number) {
    await this.findOne(id);

    const deletedJob = await this.prisma.job.delete({
      where: { id },
    });

    return {
      statusCode: 200,
      message: 'Lowongan kerja berhasil dihapus',
      data: deletedJob,
    };
  }

  async getStatistics() {
    const total = await this.prisma.job.count();
    const active = await this.prisma.job.count({
      where: { isClosed: false },
    });
    const closed = await this.prisma.job.count({
      where: { isClosed: true },
    });

    return {
      statusCode: 200,
      message: 'Statistik lowongan berhasil diambil',
      data: {
        totalJobs: total,
        activeJobs: active,
        closedJobs: closed,
      },
    };
  }
}
