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
exports.ComunicadosService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../database/prisma.service");
let ComunicadosService = class ComunicadosService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(data) {
        return this.prisma.comunicado.create({ data });
    }
    async findAll() {
        return this.prisma.comunicado.findMany({
            orderBy: { createdAt: 'desc' },
        });
    }
    async update(id, data) {
        return this.prisma.comunicado.update({
            where: { id },
            data,
        });
    }
    async remove(id) {
        return this.prisma.comunicado.delete({
            where: { id },
        });
    }
};
exports.ComunicadosService = ComunicadosService;
exports.ComunicadosService = ComunicadosService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ComunicadosService);
//# sourceMappingURL=comunicado.service.js.map