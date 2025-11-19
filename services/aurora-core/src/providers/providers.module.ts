import { Module } from '@nestjs/common';
import { KubernetesProvider } from './kubernetes.provider';
import { HelmProvider } from './helm.provider';
import { VaultProvider } from './vault.provider';
import { MinioProvider } from './minio.provider';
import { PostgresProvider } from './postgres.provider';

@Module({
  providers: [KubernetesProvider, HelmProvider, VaultProvider, MinioProvider, PostgresProvider],
  exports: [KubernetesProvider, HelmProvider, VaultProvider, MinioProvider, PostgresProvider],
})
export class ProvidersModule {}