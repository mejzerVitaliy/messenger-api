import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const globalPrefix = 'api';
  app.setGlobalPrefix(globalPrefix);

  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port, '0.0.0.0');

  const externalPort = Number(process.env.API_PORT ?? port);
  Logger.log(
    `Server is running on http://localhost:${externalPort}/${globalPrefix}`,
    'Bootstrap',
  );
}
bootstrap();
