import { Module } from '@nestjs/common';
import { EdgeFunctionsService } from './edge-functions.service';
import { EdgeFunctionsController } from './edge-functions.controller';
import { PrismaModule } from '../common/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [EdgeFunctionsController],
  providers: [EdgeFunctionsService],
  exports: [EdgeFunctionsService],
})
export class FunctionsModule {}

