import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateCompanyDto } from './dto/update-company.dto.js';

@Injectable()
export class CompaniesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const companies = await this.prisma.company.findMany({
      include: {
        _count: {
          select: { jobs: true },
        },
      },
      orderBy: { id: 'asc' },
    });

    return {
      statusCode: 200,
      message: 'Berhasil mengambil daftar perusahaan',
      total: companies.length,
      data: companies,
    };
  }

  async findOne(id: number) {
    const company = await this.prisma.company.findUnique({
      where: { id },
      include: {
        jobs: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!company) {
      throw new NotFoundException(`Perusahaan dengan ID ${id} tidak ditemukan`);
    }

    return {
      statusCode: 200,
      message: 'Detail perusahaan ditemukan',
      data: company,
    };
  }

  async updateMyCompany(userId: number, dto: UpdateCompanyDto) {
    const existing = await this.prisma.company.findUnique({
      where: { userId },
    });

    if (!existing) {
      throw new NotFoundException('Profil perusahaan tidak ditemukan');
    }

    const updated = await this.prisma.company.update({
      where: { userId },
      data: dto,
    });

    return {
      statusCode: 200,
      message: 'Profil perusahaan berhasil diperbarui',
      data: updated,
    };
  }
}
