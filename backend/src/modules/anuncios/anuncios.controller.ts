import { 
  Controller, Post, Body, UploadedFile, UseInterceptors, 
  UseGuards, Req, Get, Patch, Delete, Param
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AnunciosService } from './anuncios.service';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { diskStorage } from 'multer';
import { extname } from 'path';

@Controller('anuncios')
export class AnunciosController {
  constructor(private readonly anunciosService: AnunciosService) {}

  @Get()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN', 'MORADOR')
  findAll() {
    return this.anunciosService.findAll();
  }

  @Post()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
      },
    }),
  }))
  async create(
    @UploadedFile() file: Express.Multer.File, 
    @Body('whatsapp') whatsapp: string,
    @Req() req: any
  ) {
    // O ID do admin vem do payload do JWT configurado no seu AuthService
    const adminId = req.user.sub; 
    const fileUrl = `/uploads/${file.filename}`;
    
    // Preenchemos os campos que seu Schema exige
    const dto = {
      titulo: "Anúncio do Condomínio",
      descricao: "Publicidade via Mural",
      whatsapp: whatsapp,
      categoria: "GERAL",
      status: "ATIVO"
    };

    return this.anunciosService.create(dto, adminId, fileUrl);
  }

  @Patch(':id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
      },
    }),
  }))
  async update(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() body: any,
  ) {
    const fileUrl = file ? `/uploads/${file.filename}` : undefined;
    return this.anunciosService.update(id, body, fileUrl);
  }

  @Delete(':id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN')
  remove(@Param('id') id: string) {
    return this.anunciosService.remove(id);
  }
}
