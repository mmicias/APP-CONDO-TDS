"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const auth_module_1 = require("./modules/auth/auth.module");
const user_module_1 = require("./modules/users/user.module");
const ocorrencia_module_1 = require("./modules/ocorrencias/ocorrencia.module");
const comunicados_module_1 = require("./modules/comunicados/comunicados.module");
const prisma_module_1 = require("./database/prisma.module");
const prisma_service_1 = require("./database/prisma.service");
const ouvidoria_module_1 = require("./modules/ouvidoria/ouvidoria.module");
const anuncios_module_1 = require("./modules/anuncios/anuncios.module");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule.forRoot({ isGlobal: true }),
            prisma_module_1.PrismaModule,
            auth_module_1.AuthModule,
            user_module_1.UsersModule,
            ocorrencia_module_1.OcorrenciasModule,
            comunicados_module_1.ComunicadosModule,
            ouvidoria_module_1.OuvidoriaModule,
            anuncios_module_1.AnunciosModule,
        ],
        controllers: [],
        providers: [prisma_service_1.PrismaService],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map