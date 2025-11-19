import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { PrismaModule } from '../common/prisma/prisma.module';
import { ServicesModule } from '../common/services/services.module';

@Module({
  imports: [PrismaModule, ServicesModule],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}