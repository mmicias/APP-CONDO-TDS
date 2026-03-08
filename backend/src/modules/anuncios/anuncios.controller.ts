import {
  BadRequestException,
  Controller,
  Post,
  Body,
  UploadedFile,
  UseInterceptors,
  UseGuards,
  Req,
  Get,
  Patch,
  Delete,
  Param,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AnunciosService } from './anuncios.service';
import { AuthGuard } from '../auth/auth.guard';
import { MoradorModuleGuard } from '../auth/morador-module.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { diskStorage } from 'multer';
import * as fs from 'fs';
import { extname, join } from 'path';

const anunciosUploadDir = join(process.cwd(), 'uploads', 'anuncios');
const allowedAnuncioMimeTypes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic', 'image/heif']);
const allowedAnuncioExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif']);
const maxAnuncioUploadSize = Number(process.env.MAX_ANUNCIO_UPLOAD_SIZE || 10 * 1024 * 1024);

const anuncioUploadOptions = {
  storage: diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(anunciosUploadDir, { recursive: true });
      cb(null, anunciosUploadDir);
    },
    filename: (_req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, `${uniqueSuffix}${extname(file.originalname).toLowerCase()}`);
    },
  }),
  limits: {
    fileSize: maxAnuncioUploadSize,
  },
  fileFilter: (_req: any, file: Express.Multer.File, cb: (error: Error | null, acceptFile: boolean) => void) => {
    const mimeType = file.mimetype.toLowerCase();
    const extension = extname(file.originalname).toLowerCase();

    if (allowedAnuncioMimeTypes.has(mimeType) && allowedAnuncioExtensions.has(extension)) {
      cb(null, true);
      return;
    }

    cb(new BadRequestException('Formato de imagem não suportado.'), false);
  },
};

@Controller('anuncios')
export class AnunciosController {
  constructor(private readonly anunciosService: AnunciosService) {}

  @Get()
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'MORADOR')
  findAll(@Req() req: any) {
    return this.anunciosService.findAll(req.user.tenantId);
  }

  @Post()
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  @UseInterceptors(FileInterceptor('file', anuncioUploadOptions))
  async create(@UploadedFile() file: Express.Multer.File, @Body('whatsapp') whatsapp: string, @Req() req: any) {
    if (!file) {
      throw new BadRequestException('Imagem do anúncio é obrigatória.');
    }

    const adminId = req.user.sub;
    const normalizedWhatsapp = this.normalizeWhatsapp(whatsapp);
    const fileUrl = `/uploads/anuncios/${file.filename}`;

    const dto = {
      titulo: 'Anúncio do Condomínio',
      descricao: 'Publicidade via Mural',
      whatsapp: normalizedWhatsapp,
      categoria: 'GERAL',
      status: 'ATIVO',
    };

    return this.anunciosService.create(dto, adminId, fileUrl, req.user.tenantId);
  }

  @Patch(':id')
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  @UseInterceptors(FileInterceptor('file', anuncioUploadOptions))
  async update(@Param('id') id: string, @UploadedFile() file: Express.Multer.File, @Body() body: any, @Req() req: any) {
    const fileUrl = file ? `/uploads/anuncios/${file.filename}` : undefined;
    const payload = {
      ...body,
      ...(body.whatsapp ? { whatsapp: this.normalizeWhatsapp(body.whatsapp) } : {}),
    };
    return this.anunciosService.update(id, payload, req.user.tenantId, fileUrl);
  }

  @Delete(':id')
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'SINDICO_PROFISSIONAL')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.anunciosService.remove(id, req.user.tenantId);
  }

  private normalizeWhatsapp(value: string): string {
    const digits = (value || '').replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 14) {
      throw new BadRequestException('WhatsApp inválido.');
    }

    return digits;
  }
}
