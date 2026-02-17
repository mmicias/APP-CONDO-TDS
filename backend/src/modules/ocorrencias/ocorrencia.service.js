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
Object.defineProperty(exports, "__esModule", { value: true });
exports.OcorrenciasService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../database/prisma.service");
let OcorrenciasService = class OcorrenciasService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async createOcorrencia(userId, data, file) {
        return this.prisma.ocorrencia.create({
            data: {
                titulo: data.titulo,
                descricao: data.descricao,
                local: data.local,
                status: 'ABERTO',
                anexoUrl: file ? file.path : null, // Caminho do arquivo se houver upload
                usuario: { connect: { id: userId } },
            },
        });
    }
    async findByUser(userId) {
        return this.prisma.ocorrencia.findMany({
            where: { usuarioId: userId },
            orderBy: { createdAt: 'desc' },
        });
    }
};
exports.OcorrenciasService = OcorrenciasService;
exports.OcorrenciasService = OcorrenciasService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], OcorrenciasService);
