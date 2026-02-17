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
const fs = require("fs");
const path_1 = require("path");
let OcorrenciasService = class OcorrenciasService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async createOcorrencia(userId, dto, file) {
        return this.prisma.ocorrencia.create({
            data: {
                titulo: dto.titulo,
                descricao: dto.descricao,
                local: dto.localizacao,
                status: 'ABERTO',
                fotoURL: file ? file.path : null,
                morador: { connect: { id: userId } },
            },
        });
    }
    async create(data) {
        return this.prisma.ocorrencia.create({
            data: {
                titulo: data.titulo,
                descricao: data.descricao,
                local: data.local,
                fotoURL: data.fotoURL,
                moradorId: data.moradorId
            }
        });
    }
    async findAll() {
        return this.prisma.ocorrencia.findMany({
            include: { morador: { select: { nome: true, apto: true } } },
            orderBy: { createdAt: 'desc' }
        });
    }
    async findByUser(moradorId) {
        return this.prisma.ocorrencia.findMany({
            where: { moradorId: moradorId },
            orderBy: { createdAt: 'desc' }
        });
    }
    async updateStatus(id, status) {
        return this.prisma.ocorrencia.update({
            where: { id },
            data: { status }
        });
    }
    async remove(id) {
        const ocorrencia = await this.prisma.ocorrencia.findUnique({ where: { id } });
        if (!ocorrencia)
            throw new common_1.NotFoundException('Ocorrência não encontrada');
        if (ocorrencia.fotoURL) {
            const fileName = ocorrencia.fotoURL.split('/').pop();
            const filePath = (0, path_1.join)(process.cwd(), 'src/modules/ocorrencias/file_ocorrencia', fileName);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }
        return this.prisma.ocorrencia.delete({ where: { id } });
    }
};
exports.OcorrenciasService = OcorrenciasService;
exports.OcorrenciasService = OcorrenciasService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], OcorrenciasService);
//# sourceMappingURL=ocorrencia.service.js.map