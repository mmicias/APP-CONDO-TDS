"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OuvidoriaController = void 0;
const common_1 = require("@nestjs/common");
const ouvidoria_service_1 = require("./ouvidoria.service");
const auth_guard_1 = require("../auth/auth.guard");
const roles_guard_1 = require("../auth/roles.guard");
const roles_decorator_1 = require("../auth/roles.decorator");
const create_ouvidoria_dto_1 = require("./dto/create-ouvidoria.dto");
let OuvidoriaController = class OuvidoriaController {
    constructor(ouvidoriaService) {
        this.ouvidoriaService = ouvidoriaService;
    }
    async create(createOuvidoriaDto, req) {
        const userId = req.user.sub || req.user.id;
        return this.ouvidoriaService.create(createOuvidoriaDto, userId);
    }
    async findAll(req) {
        const userId = req.user.sub || req.user.id;
        if (req.user.role === 'ADMIN') {
            return this.ouvidoriaService.findAll();
        }
        return this.ouvidoriaService.findByMorador(req.user.id);
    }
    async findMyOrders(req) {
        return this.ouvidoriaService.findByMorador(req.user.id);
    }
    async responder(id, resposta) {
        return this.ouvidoriaService.responder(id, resposta);
    }
};
exports.OuvidoriaController = OuvidoriaController;
__decorate([
    (0, common_1.Post)(),
    (0, roles_decorator_1.Roles)('MORADOR', 'ADMIN'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_ouvidoria_dto_1.CreateOuvidoriaDto, Object]),
    __metadata("design:returntype", Promise)
], OuvidoriaController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(),
    (0, roles_decorator_1.Roles)('MORADOR', 'ADMIN'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], OuvidoriaController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('meus-pedidos'),
    (0, roles_decorator_1.Roles)('MORADOR'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], OuvidoriaController.prototype, "findMyOrders", null);
__decorate([
    (0, common_1.Patch)(':id/responder'),
    (0, roles_decorator_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)('resposta')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], OuvidoriaController.prototype, "responder", null);
exports.OuvidoriaController = OuvidoriaController = __decorate([
    (0, common_1.Controller)('ouvidoria'),
    (0, common_1.UseGuards)(auth_guard_1.AuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [ouvidoria_service_1.OuvidoriaService])
], OuvidoriaController);
//# sourceMappingURL=ouvidoria.controller.js.map