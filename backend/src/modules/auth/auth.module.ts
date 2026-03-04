import { Module, Global } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/user.module';
import { MailService } from './mail.service';
import { MoradorModuleGuard } from './morador-module.guard';

@Global()
@Module({
  imports: [
    ConfigModule,
    UsersModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const jwtSecret = (config.get<string>('JWT_SECRET') || '').trim();
        if (!jwtSecret) {
          throw new Error('JWT_SECRET não configurado');
        }

        if ((config.get<string>('NODE_ENV') || 'development') === 'production' && jwtSecret.length < 32) {
          throw new Error('JWT_SECRET deve ter pelo menos 32 caracteres em produção');
        }

        return {
          secret: jwtSecret,
          signOptions: { expiresIn: '1d' },
        };
      },
    }),
  ],
  providers: [AuthService, MailService, MoradorModuleGuard],
  controllers: [AuthController],
  exports: [AuthService, JwtModule, MoradorModuleGuard], 
})
export class AuthModule {}
