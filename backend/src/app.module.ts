import { AiModule } from './ai/ai.module.js';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { JobsModule } from './jobs/jobs.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CompaniesModule } from './companies/companies.module.js';
import { ApplicationsModule } from './applications/applications.module.js';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    CompaniesModule,
    JobsModule,
    ApplicationsModule,
    AiModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
