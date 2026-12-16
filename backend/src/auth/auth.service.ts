import {
  Injectable,
  BadRequestException,
  ConflictException,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  private sanitizeUser(user: {
    id: number;
    name: string;
    username?: string | null;
    email: string;
    role: Role;
    phone: string | null;
    bio: string | null;
    linkedin: string | null;
    resumeName: string | null;
    createdAt: Date;
    company?: {
      id: number;
      name: string;
      industry: string | null;
      location: string | null;
      website: string | null;
      logo: string | null;
    } | null;
  }) {
    return {
      id: user.id,
      name: user.name,
      username: user.username ?? null,
      email: user.email,
      role: user.role,
      phone: user.phone,
      bio: user.bio,
      linkedin: user.linkedin,
      resumeName: user.resumeName,
      company: user.company ?? null,
      createdAt: user.createdAt,
    };
  }

  private signToken(user: {
    id: number;
    email: string;
    role: Role;
    company?: { id: number } | null;
  }): string {
    return this.jwtService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
      companyId: user.company?.id ?? null,
    });
  }

  async register(dto: RegisterDto) {
    if (!dto.name?.trim() || !dto.email?.trim() || !dto.password) {
      throw new BadRequestException('Nama, email, dan password wajib diisi');
    }

    const email = dto.email.trim().toLowerCase();
    const username = dto.username?.trim().toLowerCase() || null;

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Email sudah terdaftar');
    }

    if (username) {
      const existingUsername = await this.prisma.user.findUnique({
        where: { username },
      });
      if (existingUsername) {
        throw new ConflictException('Username sudah digunakan');
      }
    }

    const role: Role =
      dto.role === Role.PERUSAHAAN ? Role.PERUSAHAAN : Role.PELAMAR;
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const createdUser = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: dto.name.trim(),
          username,
          email,
          password: hashedPassword,
          role,
          phone: dto.phone?.trim() || null,
        },
      });

      let company = null;
      if (role === Role.PERUSAHAAN) {
        company = await tx.company.create({
          data: {
            userId: user.id,
            name: dto.companyName?.trim() || dto.name.trim(),
            industry: dto.industry?.trim() || 'Teknologi Informasi',
            location: dto.location?.trim() || 'Jakarta',
            website: dto.website?.trim() || null,
          },
        });
      }

      return { ...user, company };
    });

    const accessToken = this.signToken(createdUser);

    return {
      statusCode: 201,
      message: 'Registrasi akun berhasil',
      data: {
        accessToken,
        user: this.sanitizeUser(createdUser),
      },
    };
  }

  async login(dto: LoginDto) {
    const rawIdentifier = (dto.identifier || dto.email || '').trim().toLowerCase();
    if (!rawIdentifier || !dto.password) {
      throw new BadRequestException('Email/username dan password wajib diisi');
    }

    const user = await this.prisma.user.findFirst({
      where: {
        OR: [{ email: rawIdentifier }, { username: rawIdentifier }],
      },
      include: { company: true },
    });

    if (!user) {
      throw new UnauthorizedException('Email/username atau password salah');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Email/username atau password salah');
    }

    const accessToken = this.signToken(user);

    return {
      statusCode: 200,
      message: 'Login berhasil',
      data: {
        accessToken,
        user: this.sanitizeUser(user),
      },
    };
  }

  async getProfile(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { company: true },
    });

    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan');
    }

    return {
      statusCode: 200,
      message: 'Profil pengguna berhasil diambil',
      data: this.sanitizeUser(user),
    };
  }
}
