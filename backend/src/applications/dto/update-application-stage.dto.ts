import { ApplicationStage } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateApplicationStageDto {
  @IsEnum(ApplicationStage, {
    message: 'Stage harus salah satu dari BARU, REVIEW, INTERVIEW, DITERIMA, DITOLAK',
  })
  stage: ApplicationStage;
}
