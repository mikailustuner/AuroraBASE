import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { TotpService } from './totp.service';
import { AuthController } from './auth.controller';
import { PrismaModule } from '../common/prisma/prisma.module';
import { CacheModule } from '../common/cache/cache.module';

@Module({
  imports: [PrismaModule, CacheModule],
  controllers: [AuthController],
  providers: [AuthService, TotpService],
  exports: [AuthService, TotpService],
})
export class AuthModule {}

