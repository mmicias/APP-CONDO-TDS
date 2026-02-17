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
const core_1 = require("@nestjs/core");
const config_1 = require("@nestjs/config");
// Importação dos Módulos Funcionais
const auth_module_1 = require("./modules/auth/auth.module");
const user_module_1 = require("./modules/users/user.module");
const ocorrencia_module_1 = require("./modules/ocorrencias/ocorrencia.module");
const comunicados_module_1 = require("./modules/comunicados/comunicados.module");
// Importação de Serviços Globais e Guards
const prisma_service_1 = require("./database/prisma.service");
const roles_guard_1 = require("./modules/auth/roles.guard");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            // Configuração de variáveis de ambiente (.env)
            config_1.ConfigModule.forRoot({
                isGlobal: true,
            }),
            // Módulos da Aplicação
            auth_module_1.AuthModule,
            user_module_1.UsersModule,
            ocorrencia_module_1.OcorrenciasModule,
            comunicados_module_1.ComunicadosModule,
        ],
        controllers: [],
        providers: [
            prisma_service_1.PrismaService,
            // Registo do RolesGuard como Guard Global
            // Isto permite usar @Roles('admin') em qualquer controller
            {
                provide: core_1.APP_GUARD,
                useClass: roles_guard_1.RolesGuard,
            },
        ],
    })
], AppModule);
