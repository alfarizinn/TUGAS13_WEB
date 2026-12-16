import { Type } from 'class-transformer';
import { IsEmail, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateApplicationDto {
  @Type(() => Number)
  @IsInt({ message: 'jobId harus berupa angka bulat' })
  @Min(1, { message: 'jobId tidak valid' })
  jobId: number;

  @IsOptional()
  @IsString()
  candidateName?: string;

  @IsOptional()
  @IsEmail({}, { message: 'Format email kandidat tidak valid' })
  candidateEmail?: string;

  @IsOptional()
  @IsString()
  candidatePhone?: string;

  @IsOptional()
  @IsString()
  resumeName?: string;

  @IsOptional()
  @IsString()
  coverLetter?: string;

  @IsOptional()
  @IsString()
  portfolioUrl?: string;

  @IsOptional()
  @IsString()
  expectedSalary?: string;
}
