import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Izinkan request lintas domain dari frontend React (CORS)
  app.enableCors();

  // Validasi otomatis seluruh DTO pada request masuk
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: false,
    }),
  );

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`AYOKERJA Backend REST API is running on: http://localhost:${port}`);
}
await bootstrap();
