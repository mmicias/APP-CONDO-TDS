import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  MessageEvent,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Sse,
  UnauthorizedException,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { map, Observable } from 'rxjs';
import * as fs from 'fs';
import * as path from 'path';
import { AuthGuard } from '../auth/auth.guard';
import { AuthService } from '../auth/auth.service';
import { MoradorModuleGuard } from '../auth/morador-module.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateMoradorAvisoDto } from './dto/create-morador-aviso.dto';
import { CreateMoradorMuralPostDto } from './dto/create-morador-mural-post.dto';
import { ListMoradorAvisosDto } from './dto/list-morador-avisos.dto';
import { ListMoradorMuralPostsDto } from './dto/list-morador-mural-posts.dto';
import { UpdateMoradorAvisoStatusDto } from './dto/update-morador-aviso-status.dto';
import { UpdateMoradorAvisoDto } from './dto/update-morador-aviso.dto';
import { UpdateMoradorMuralPostStatusDto } from './dto/update-morador-mural-post-status.dto';
import { MoradorGateway } from './gateways/morador.gateway';
import { MoradorService } from './morador.service';

const uploadDir = path.join(process.cwd(), 'uploads', 'morador');
const allowedPhotoMimeTypes = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);
const allowedPhotoExtensions = new Set(['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif']);
const maxPhotoSizeInBytes = 15 * 1024 * 1024;

const storage = diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
  },
});

const uploadOptions = {
  storage,
  limits: {
    fileSize: maxPhotoSizeInBytes,
    files: 20,
  },
  fileFilter: (_req: any, file: Express.Multer.File, cb: (error: Error | null, acceptFile: boolean) => void) => {
    const mimetype = file.mimetype.toLowerCase();
    const extension = extname(file.originalname).toLowerCase();
    if (allowedPhotoMimeTypes.has(mimetype) && allowedPhotoExtensions.has(extension)) {
      cb(null, true);
      return;
    }

    cb(
      new BadRequestException(
        `Formato de imagem não suportado (${file.mimetype}). Use JPG, PNG, WEBP, HEIC ou HEIF.`,
      ),
      false,
    );
  },
};

@Controller('morador/avisos')
export class MoradorController {
  constructor(
    private readonly moradorService: MoradorService,
    private readonly moradorGateway: MoradorGateway,
    private readonly authService: AuthService,
  ) {}

  @Sse('stream')
  async stream(@Query('token') token?: string): Promise<Observable<MessageEvent>> {
    if (!token) throw new UnauthorizedException('Token ausente');

    const payload = await this.authService.verifySseToken(token);
    if (!['ADMIN', 'SINDICO_PROFISSIONAL', 'MORADOR'].includes(payload.role.toUpperCase())) {
      throw new ForbiddenException('Acesso restrito.');
    }

    const moradorModuleEnabled = process.env.ENABLE_MORADOR_MODULE !== 'false';
    if (!moradorModuleEnabled && payload.role.toUpperCase() === 'MORADOR') {
      throw new ForbiddenException('Portal do morador temporariamente indisponível.');
    }

    return this.moradorGateway.stream(payload.tenantId).pipe(map((streamPayload) => ({ data: streamPayload })));
  }

  @Post()
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'MORADOR')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'fotosAntes', maxCount: 10 },
        { name: 'fotosDepois', maxCount: 10 },
      ],
      uploadOptions,
    ),
  )
  create(
    @Req() req: any,
    @Body() dto: CreateMoradorAvisoDto,
    @UploadedFiles() files: { fotosAntes?: Express.Multer.File[]; fotosDepois?: Express.Multer.File[] },
  ) {
    return this.moradorService.create(req.user, dto, files || {});
  }

  @Post('mural')
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'MORADOR')
  @UseInterceptors(FileFieldsInterceptor([{ name: 'imagem', maxCount: 1 }], uploadOptions))
  createMuralPost(
    @Req() req: any,
    @Body() dto: CreateMoradorMuralPostDto,
    @UploadedFiles() files: { imagem?: Express.Multer.File[] },
  ) {
    return this.moradorService.createMuralPost(req.user, dto, files || {});
  }

  @Get()
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'MORADOR')
  findAll(@Req() req: any, @Query() filters: ListMoradorAvisosDto) {
    return this.moradorService.findAll(req.user, filters);
  }

  @Get('mural')
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'MORADOR')
  findAllMuralPosts(@Req() req: any, @Query() filters: ListMoradorMuralPostsDto) {
    return this.moradorService.findAllMuralPosts(req.user, filters);
  }

  @Patch(':id')
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'MORADOR')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'fotosAntes', maxCount: 10 },
        { name: 'fotosDepois', maxCount: 10 },
      ],
      uploadOptions,
    ),
  )
  update(
    @Req() req: any,
    @Param('id') avisoId: string,
    @Body() dto: UpdateMoradorAvisoDto,
    @UploadedFiles() files: { fotosAntes?: Express.Multer.File[]; fotosDepois?: Express.Multer.File[] },
  ) {
    return this.moradorService.update(req.user, avisoId, dto, files || {});
  }

  @Patch(':id/status')
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'MORADOR')
  updateStatus(@Req() req: any, @Param('id') avisoId: string, @Body() dto: UpdateMoradorAvisoStatusDto) {
    return this.moradorService.updateStatus(req.user, avisoId, dto.status);
  }

  @Patch('mural/:id/status')
  @UseGuards(AuthGuard, MoradorModuleGuard, RolesGuard)
  @Roles('ADMIN', 'SINDICO_PROFISSIONAL', 'MORADOR')
  updateMuralPostStatus(
    @Req() req: any,
    @Param('id') postId: string,
    @Body() dto: UpdateMoradorMuralPostStatusDto,
  ) {
    return this.moradorService.updateMuralPostStatus(req.user, postId, dto.status);
  }
}
