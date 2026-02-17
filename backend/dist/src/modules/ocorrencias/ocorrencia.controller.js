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
exports.OcorrenciasController = void 0;
const common_1 = require("@nestjs/common");
const platform_express_1 = require("@nestjs/platform-express");
const ocorrencia_service_1 = require("./ocorrencia.service");
const auth_guard_1 = require("../auth/auth.guard");
const roles_guard_1 = require("../auth/roles.guard");
const roles_decorator_1 = require("../auth/roles.decorator");
const multer_1 = require("multer");
const path_1 = require("path");
let OcorrenciasController = class OcorrenciasController {
    constructor(ocorrenciasService) {
        this.ocorrenciasService = ocorrenciasService;
    }
    async create(data, req, file) {
        const fileUrl = file ? `/ocorrencias/file_ocorrencia/${file.filename}` : "";
        return this.ocorrenciasService.create({
            ...data,
            moradorId: req.user.sub,
            fotoURL: fileUrl,
        });
    }
    findAll(req) {
        if (req.user.role === 'ADMIN') {
            return this.ocorrenciasService.findAll();
        }
        return this.ocorrenciasService.findByUser(req.user.sub);
    }
    updateStatus(id, status) {
        return this.ocorrenciasService.updateStatus(id, status);
    }
    async remove(id) {
        return this.ocorrenciasService.remove(id);
    }
};
exports.OcorrenciasController = OcorrenciasController;
__decorate([
    (0, common_1.Post)(),
    (0, common_1.UseInterceptors)((0, platform_express_1.FileInterceptor)('file', {
        storage: (0, multer_1.diskStorage)({
            destination: './src/modules/ocorrencias/file_ocorrencia',
            filename: (req, file, cb) => {
                const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
                cb(null, `${uniqueSuffix}${(0, path_1.extname)(file.originalname)}`);
            },
        }),
        limits: {
            fileSize: 50 * 1024 * 1024,
        },
        fileFilter: (req, file, cb) => {
            if (file.mimetype.match(/\/(jpg|jpeg|png|gif|mp4|webm|ogg|quicktime|mp3|wav|mpeg|x-m4a|mp4|aac)$/)) {
                cb(null, true);
            }
            else {
                cb(new Error('Formato de arquivo não suportado: ' + file.mimetype), false);
            }
        }
    })),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.UploadedFile)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object, Object]),
    __metadata("design:returntype", Promise)
], OcorrenciasController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OcorrenciasController.prototype, "findAll", null);
__decorate([
    (0, common_1.Patch)(':id/status'),
    (0, roles_decorator_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], OcorrenciasController.prototype, "updateStatus", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, roles_decorator_1.Roles)('ADMIN'),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], OcorrenciasController.prototype, "remove", null);
exports.OcorrenciasController = OcorrenciasController = __decorate([
    (0, common_1.Controller)('ocorrencias'),
    (0, common_1.UseGuards)(auth_guard_1.AuthGuard, roles_guard_1.RolesGuard),
    __metadata("design:paramtypes", [ocorrencia_service_1.OcorrenciasService])
], OcorrenciasController);
//# sourceMappingURL=ocorrencia.controller.js.map