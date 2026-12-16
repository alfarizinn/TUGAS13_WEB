import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ApplicationStage, Role } from '@prisma/client';
import { ApplicationsService } from './applications.service.js';
import { CreateApplicationDto } from './dto/create-application.dto.js';
import { UpdateApplicationStageDto } from './dto/update-application-stage.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import {
  CurrentUser,
  type AuthUserPayload,
} from '../auth/decorators/current-user.decorator.js';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applicationsService: ApplicationsService) {}

  @Roles(Role.PELAMAR)
  @Post()
  apply(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreateApplicationDto,
  ) {
    return this.applicationsService.apply(user.userId, dto);
  }

  @Roles(Role.PELAMAR)
  @Get('me')
  findMyApplications(@CurrentUser() user: AuthUserPayload) {
    return this.applicationsService.findMyApplications(user.userId);
  }

  @Roles(Role.PELAMAR)
  @Delete(':id')
  withdraw(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.applicationsService.withdraw(user.userId, id);
  }

  @Roles(Role.PERUSAHAAN)
  @Get('company')
  findForCompany(
    @CurrentUser() user: AuthUserPayload,
    @Query('jobId') jobId?: string,
    @Query('stage') stage?: ApplicationStage,
  ) {
    const parsedJobId = jobId ? Number(jobId) : undefined;
    return this.applicationsService.findForCompany(
      user.companyId,
      parsedJobId,
      stage,
    );
  }

  @Roles(Role.PERUSAHAAN)
  @Patch(':id/stage')
  updateStage(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateApplicationStageDto,
  ) {
    return this.applicationsService.updateStage(id, dto.stage, user.companyId);
  }
}
