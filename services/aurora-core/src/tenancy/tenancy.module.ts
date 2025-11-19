import { Module } from '@nestjs/common';
import { ProvidersModule } from '../providers/providers.module';
import { TenancyService } from './tenancy.service';

@Module({
  imports: [ProvidersModule],
  providers: [TenancyService],
  exports: [TenancyService],
})
export class TenancyModule {}