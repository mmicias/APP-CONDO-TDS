import { 
  UseInterceptors, Controller, Get, Post, Body, Patch, Delete, Param, UseGuards, Req, UploadedFile 
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { OcorrenciasService } from './ocorrencia.service';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { diskStorage } from 'multer';
import { extname } from 'path';

@Controller('ocorrencias')
@UseGuards(AuthGuard, RolesGuard)
export class OcorrenciasController {
  constructor(private readonly ocorrenciasService: OcorrenciasService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './src/modules/ocorrencias/file_ocorrencia',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
      },
    }),
    limits: {
      fileSize: 50 * 1024 * 1024, // 50MB em bytes
    },
    fileFilter: (req, file, cb) => {
      if (file.mimetype.match(/\/(jpg|jpeg|png|gif|mp4|webm|ogg|quicktime|mp3|wav|mpeg|x-m4a|mp4|aac)$/)) {
        cb(null, true); 
      } else {
        // Retorna o erro para o frontend saber o que houve
        cb(new Error('Formato de arquivo não suportado: ' + file.mimetype), false);
      }
    }
  }))
  async create(
    @Body() data: any, 
    @Req() req: any,
    @UploadedFile() file: Express.Multer.File
  ) {
    // Salvamos apenas o caminho relativo para o banco
    const fileUrl = file ? `/ocorrencias/file_ocorrencia/${file.filename}` : "";

    return this.ocorrenciasService.create({
      ...data,
      moradorId: req.user.sub,
      fotoURL: fileUrl,
    });
  }

  @Get()
  findAll(@Req() req: any) {
    if (req.user.role === 'ADMIN') {
      return this.ocorrenciasService.findAll();
    }
    return this.ocorrenciasService.findByUser(req.user.sub);
  }

  @Patch(':id/status')
  @Roles('ADMIN')
  updateStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.ocorrenciasService.updateStatus(id, status);
  }

  @Delete(':id')  
  @Roles('ADMIN')
  async remove(@Param('id') id: string) {
    return this.ocorrenciasService.remove(id);
  }
}