import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { extractAuthTokenFromCookie } from './auth-cookie';

type JwtAuthPayload = {
  sub: string;
  email?: string;
  role: string;
  tenantId: string;
};

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromRequest(request);

    if (!token) throw new UnauthorizedException('Token não encontrado');

    try {
      const payload = await this.jwtService.verifyAsync<Partial<JwtAuthPayload>>(token, {
        secret: this.configService.get<string>('JWT_SECRET'),
      });

      if (!payload?.sub || !payload?.role || !payload?.tenantId) {
        throw new UnauthorizedException('Token inválido');
      }

      request['user'] = {
        sub: payload.sub,
        email: payload.email ?? '',
        role: String(payload.role).toUpperCase(),
        tenantId: String(payload.tenantId),
      };
      request['authToken'] = token;
      return true;
    } catch {
      throw new UnauthorizedException('Token inválido');
    }
  }

  private extractTokenFromRequest(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    if (type === 'Bearer' && token) {
      return token;
    }

    return extractAuthTokenFromCookie(request, this.configService);
  }
}
