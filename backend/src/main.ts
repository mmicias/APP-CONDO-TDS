import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { join } from 'path';
import { json, urlencoded } from 'express';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // 1. Configuração para suportar Proxy (importante para deploy em VPS/Docker)
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set('trust proxy', 1);

  // 2. Servir arquivos de Ocorrências (Configuração existente)
  app.useStaticAssets(join(process.cwd(), 'src/modules/ocorrencias/file_ocorrencia'), {
    prefix: '/ocorrencias/file_ocorrencia/',
    setHeaders: (res) => {
      res.set('Accept-Ranges', 'bytes');
      res.set('Access-Control-Allow-Origin', '*');
    }
  });

  // 3. Servir arquivos da pasta Uploads (Para os Banners dos Anúncios)
  // Como a pasta já existe, esta configuração apenas mapeia o acesso via URL
  app.useStaticAssets(join(process.cwd(), 'uploads'), {
    prefix: '/uploads/',
    setHeaders: (res) => {
      res.set('Access-Control-Allow-Origin', '*'); // Permite que o React carregue as imagens
    }
  });

  // 4. Ajuste de limites para payloads (Imagens e Vídeos pesados)
  app.use(json({ limit: '50MB' }));
  app.use(urlencoded({ extended: true, limit: '50MB' }));

  // 5. CORS - Permite que o Frontend (api.ts) se comunique com o Backend
  app.enableCors();

  // 6. Swagger - Documentação da API
  const config = new DocumentBuilder()
    .setTitle('CondoApp API')
    .setDescription('API do sistema de gestão de condomínios')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);

  // 7. Validação Global (Garante que os DTOs funcionem)
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
  }));

  // 8. Porta de execução (Coerente com o seu api.ts)
  await app.listen(3001);
  console.log(`Servidor rodando em: http://localhost:3001`);
  console.log(`Documentação disponível em: http://localhost:3001/docs`);
}
bootstrap();