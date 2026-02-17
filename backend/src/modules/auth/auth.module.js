"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthModule = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const passport_1 = require("@nestjs/passport");
const auth_service_1 = require("./auth.service");
const auth_controller_1 = require("./auth.controller");
const user_module_1 = require("../users/user.module"); // Importante para validar o usuário
const auth_guard_1 = require("./auth.guard");
let AuthModule = class AuthModule {
};
exports.AuthModule = AuthModule;
exports.AuthModule = AuthModule = __decorate([
    (0, common_1.Module)({
        imports: [
            user_module_1.UsersModule,
            passport_1.PassportModule,
            jwt_1.JwtModule.register({
                global: true, // Torna o JwtService disponível em todo o app
                secret: 'SUA_CHAVE_SECRETA_AQUI', // Em produção, use process.env.JWT_SECRET
                signOptions: { expiresIn: '2h' }, // Token expira em 2 horas
            }),
        ],
        providers: [auth_service_1.AuthService, auth_guard_1.AuthGuard],
        controllers: [auth_controller_1.AuthController],
        exports: [auth_service_1.AuthService, auth_guard_1.AuthGuard], // Exporta para que outros módulos usem o Guard
    })
], AuthModule);
