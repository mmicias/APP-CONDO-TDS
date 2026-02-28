import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MoradorModuleGuard implements CanActivate {
  constructor(private readonly configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const enabled = this.configService.get<string>('ENABLE_MORADOR_MODULE') !== 'false';
    if (enabled) return true;

    const request = context.switchToHttp().getRequest();
    const role = String(request?.user?.role || '').toUpperCase();

    if (role === 'MORADOR') {
      throw new ForbiddenException('Portal do morador temporariamente indisponível.');
    }

    return true;
  }
}
