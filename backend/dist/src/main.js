"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const core_1 = require("@nestjs/core");
const app_module_1 = require("./app.module");
const common_1 = require("@nestjs/common");
const path_1 = require("path");
const express_1 = require("express");
const swagger_1 = require("@nestjs/swagger");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    const expressApp = app.getHttpAdapter().getInstance();
    expressApp.set('trust proxy', 1);
    app.useStaticAssets((0, path_1.join)(process.cwd(), 'src/modules/ocorrencias/file_ocorrencia'), {
        prefix: '/ocorrencias/file_ocorrencia/',
        setHeaders: (res) => {
            res.set('Accept-Ranges', 'bytes');
            res.set('Access-Control-Allow-Origin', '*');
        }
    });
    app.useStaticAssets((0, path_1.join)(process.cwd(), 'uploads'), {
        prefix: '/uploads/',
        setHeaders: (res) => {
            res.set('Access-Control-Allow-Origin', '*');
        }
    });
    app.use((0, express_1.json)({ limit: '50MB' }));
    app.use((0, express_1.urlencoded)({ extended: true, limit: '50MB' }));
    app.enableCors();
    const config = new swagger_1.DocumentBuilder()
        .setTitle('CondoApp API')
        .setDescription('API do sistema de gestão de condomínios')
        .setVersion('1.0')
        .addBearerAuth()
        .build();
    const document = swagger_1.SwaggerModule.createDocument(app, config);
    swagger_1.SwaggerModule.setup('docs', app, document);
    app.useGlobalPipes(new common_1.ValidationPipe({
        whitelist: true,
        transform: true,
    }));
    await app.listen(3001);
    console.log(`Servidor rodando em: http://localhost:3001`);
    console.log(`Documentação disponível em: http://localhost:3001/docs`);
}
bootstrap();
//# sourceMappingURL=main.js.map