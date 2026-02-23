import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { join } from 'path';
import { json, urlencoded } from 'express';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const port = Number(process.env.PORT) || 3001;

  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set('trust proxy', Number(process.env.TRUST_PROXY || 1));

  const ocorrenciasDir = process.env.OCCORRENCIAS_UPLOAD_DIR || 'src/modules/ocorrencias/file_ocorrencia';
  app.useStaticAssets(join(process.cwd(), ocorrenciasDir), {
    prefix: '/ocorrencias/file_ocorrencia/',
    setHeaders: (res) => {
      res.set('Accept-Ranges', 'bytes');
    },
  });

  const uploadsDir = process.env.UPLOADS_DIR || 'uploads';
  app.useStaticAssets(join(process.cwd(), uploadsDir), {
    prefix: '/uploads/',
  });

  app.use(json({ limit: '50MB' }));
  app.use(urlencoded({ extended: true, limit: '50MB' }));

  const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  const enableSwagger = process.env.ENABLE_SWAGGER === 'true' || process.env.NODE_ENV !== 'production';
  if (enableSwagger) {
    const config = new DocumentBuilder()
      .setTitle('CondoApp API')
      .setDescription('API do sistema de gestão de condomínios')
      .setVersion('1.0')
      .addBearerAuth()
      .build();
    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('docs', app, document);
  }

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  await app.listen(port);
  console.log(`Servidor rodando em: http://localhost:${port}`);
  if (enableSwagger) {
    console.log(`Documentação disponível em: http://localhost:${port}/docs`);
  }
}
bootstrap();
