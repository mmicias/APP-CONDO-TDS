import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { join } from 'path';
import { json, urlencoded } from 'express';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

function isPrivateNetworkHost(hostname: string): boolean {
  if (hostname === 'localhost' || hostname === '127.0.0.1') return true;
  if (hostname.startsWith('10.')) return true;
  if (hostname.startsWith('192.168.')) return true;

  const match172 = hostname.match(/^172\.(\d{1,3})\./);
  if (!match172) return false;

  const block = Number(match172[1]);
  return block >= 16 && block <= 31;
}

function isAllowedDevOrigin(origin: string): boolean {
  if (origin === 'capacitor://localhost' || origin === 'ionic://localhost') {
    return true;
  }

  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    return isPrivateNetworkHost(parsed.hostname);
  } catch {
    return false;
  }
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const port = Number(process.env.PORT) || 3001;
  const host = process.env.HOST || '0.0.0.0';
  const nodeEnv = process.env.NODE_ENV || 'development';

  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set('trust proxy', Number(process.env.TRUST_PROXY || 1));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    next();
  });

  const ocorrenciasDir = process.env.OCCORRENCIAS_UPLOAD_DIR || 'src/modules/ocorrencias/file_ocorrencia';
  app.useStaticAssets(join(process.cwd(), ocorrenciasDir), {
    prefix: '/ocorrencias/file_ocorrencia/',
    setHeaders: (res) => {
      res.set('Accept-Ranges', 'bytes');
      res.set('X-Content-Type-Options', 'nosniff');
    },
  });

  const uploadsDir = process.env.UPLOADS_DIR || 'uploads';
  app.useStaticAssets(join(process.cwd(), uploadsDir), {
    prefix: '/uploads/',
    setHeaders: (res) => {
      res.set('X-Content-Type-Options', 'nosniff');
    },
  });

  const bodySizeLimit = process.env.BODY_SIZE_LIMIT || '2mb';
  app.use(json({ limit: bodySizeLimit }));
  app.use(urlencoded({ extended: true, limit: bodySizeLimit }));

  const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const allowPrivateNetworkOrigins =
    process.env.CORS_ALLOW_PRIVATE_NETWORK === 'true' || nodeEnv !== 'production';
  const defaultDevOrigins =
    nodeEnv !== 'production'
      ? ['http://localhost:5173', 'http://127.0.0.1:5173', 'capacitor://localhost', 'ionic://localhost']
      : [];
  const allowedOriginSet = new Set([...defaultDevOrigins, ...corsOrigins]);

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }

      if (allowedOriginSet.has(origin)) {
        callback(null, true);
        return;
      }

      if (allowPrivateNetworkOrigins && isAllowedDevOrigin(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error(`Origin ${origin} não permitida por CORS`), false);
    },
    credentials: true,
  });

  const enableSwagger = process.env.ENABLE_SWAGGER === 'true' || process.env.NODE_ENV !== 'production';
  if (enableSwagger) {
    const config = new DocumentBuilder()
      .setTitle('Condo TDS API')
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
      forbidNonWhitelisted: true,
    }),
  );

  await app.listen(port, host);
  console.log(`Servidor rodando em: http://${host}:${port}`);
  if (enableSwagger) {
    console.log(`Documentação disponível em: http://localhost:${port}/docs`);
  }
}
bootstrap();
