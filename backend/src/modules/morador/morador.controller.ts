import {
  Body,
  Controller,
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
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { map, Observable } from 'rxjs';
import * as fs from 'fs';
import * as path from 'path';
import { AuthGuard } from '../auth/auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateMoradorAvisoDto } from './dto/create-morador-aviso.dto';
import { ListMoradorAvisosDto } from './dto/list-morador-avisos.dto';
import { UpdateMoradorAvisoStatusDto } from './dto/update-morador-aviso-status.dto';
import { UpdateMoradorAvisoDto } from './dto/update-morador-aviso.dto';
import { MoradorGateway } from './gateways/morador.gateway';
import { MoradorService } from './morador.service';

const uploadDir = path.join(process.cwd(), 'uploads', 'morador');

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

@Controller('morador/avisos')
export class MoradorController {
  constructor(
    private readonly moradorService: MoradorService,
    private readonly moradorGateway: MoradorGateway,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  @Sse('stream')
  async stream(@Query('token') token?: string): Promise<Observable<MessageEvent>> {
    if (!token) throw new UnauthorizedException('Token ausente');

    try {
      await this.jwtService.verifyAsync(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Token inválido');
    }

    return this.moradorGateway.stream().pipe(
      map((payload) => ({ data: payload })),
    );
  }

  @Post()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN', 'MORADOR')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'fotosAntes', maxCount: 10 },
        { name: 'fotosDepois', maxCount: 10 },
      ],
      { storage },
    ),
  )
  create(
    @Req() req: any,
    @Body() dto: CreateMoradorAvisoDto,
    @UploadedFiles() files: { fotosAntes?: Express.Multer.File[]; fotosDepois?: Express.Multer.File[] },
  ) {
    return this.moradorService.create(req.user, dto, files || {});
  }

  @Get()
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN', 'MORADOR')
  findAll(@Req() req: any, @Query() filters: ListMoradorAvisosDto) {
    return this.moradorService.findAll(req.user, filters);
  }

  @Patch(':id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN', 'MORADOR')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'fotosAntes', maxCount: 10 },
        { name: 'fotosDepois', maxCount: 10 },
      ],
      { storage },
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
  @UseGuards(AuthGuard, RolesGuard)
  @Roles('ADMIN', 'MORADOR')
  updateStatus(
    @Req() req: any,
    @Param('id') avisoId: string,
    @Body() dto: UpdateMoradorAvisoStatusDto,
  ) {
    return this.moradorService.updateStatus(req.user, avisoId, dto.status);
  }
}
