import {
  BadRequestException,
  UseInterceptors,
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Delete,
  Param,
  UseGuards,
  Req,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { OcorrenciasService } from './ocorrencia.service';
import { AuthGuard } from '../auth/auth.guard';
import { MoradorModuleGuard } from '../auth/morador-module.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import * as fs from 'fs';
import { CreateOcorrenciaDto } from './dto/create-ocorrencia.dto';
import { UpdateOcorrenciaStatusDto } from './dto/update-ocorrencia-status.dto';

const allowedOcorrenciaMimeTypes = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/heic',
  'image/heif',
  'video/mp4',
  'video/webm',
  'video/ogg',
  'video/quicktime',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-m4a',
  'audio/aac',
  'audio/mp4',
]);
const allowedOcorrenciaExtensions = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
  '.heic',
  '.heif',
  '.mp4',
  '.webm',
  '.ogg',
  '.mov',
  '.mp3',
  '.wav',
  '.m4a',
  '.aac',
]);
const ocorrenciasUploadDir = join(process.cwd(), process.env.OCCORRENCIAS_UPLOAD_DIR || 'src/modules/ocorrencias/file_ocorrencia');
const maxOcorrenciaUploadSize = Number(process.env.MAX_OCCORRENCIA_UPLOAD_SIZE || 50 * 1024 * 1024);

@Controller('ocorrencias')
@UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
export class OcorrenciasController {
  constructor(private readonly ocorrenciasService: OcorrenciasService) {}

  @Post()
  @Roles('ADMIN', 'MORADOR')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          fs.mkdirSync(ocorrenciasUploadDir, { recursive: true });
          cb(null, ocorrenciasUploadDir);
        },
        filename: (_req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `${uniqueSuffix}${extname(file.originalname).toLowerCase()}`);
        },
      }),
      limits: {
        fileSize: maxOcorrenciaUploadSize,
      },
      fileFilter: (_req, file, cb) => {
        const mimeType = file.mimetype.toLowerCase();
        const extension = extname(file.originalname).toLowerCase();

        if (allowedOcorrenciaMimeTypes.has(mimeType) && allowedOcorrenciaExtensions.has(extension)) {
          cb(null, true);
        } else {
          cb(new BadRequestException('Formato de arquivo não suportado.'), false);
        }
      },
    }),
  )
  async create(@Body() data: CreateOcorrenciaDto, @Req() req: any, @UploadedFile() file: Express.Multer.File) {
    const local = data.local || data.localizacao;
    if (!local) {
      throw new BadRequestException('O campo local é obrigatório.');
    }

    const fileUrl = file ? `/ocorrencias/file_ocorrencia/${file.filename}` : '';

    return this.ocorrenciasService.create({
      ...data,
      moradorId: req.user.sub,
      tenantId: req.user.tenantId,
      fotoURL: fileUrl,
      local,
    });
  }

  @Get()
  @Roles('ADMIN', 'MORADOR')
  findAll(@Req() req: any) {
    if (req.user.role === 'ADMIN') {
      return this.ocorrenciasService.findAll(req.user.tenantId);
    }
    return this.ocorrenciasService.findByUser(req.user.tenantId, req.user.sub);
  }

  @Patch(':id/status')
  @Roles('ADMIN')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateOcorrenciaStatusDto, @Req() req: any) {
    return this.ocorrenciasService.updateStatus(id, dto.status, req.user.tenantId);
  }

  @Delete(':id')
  @Roles('ADMIN')
  async remove(@Param('id') id: string, @Req() req: any) {
    return this.ocorrenciasService.remove(id, req.user.tenantId);
  }
}
