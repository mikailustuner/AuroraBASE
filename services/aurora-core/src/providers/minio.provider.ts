import { Client } from 'minio';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MinioProvider {
  private readonly logger = new Logger(MinioProvider.name);
  private readonly client: Client;

  constructor(config: ConfigService) {
    this.client = new Client({
      endPoint: config.get<string>('minio.endpoint')!,
      useSSL: config.get<boolean>('minio.useSSL') ?? false,
      accessKey: config.get<string>('minio.accessKey')!,
      secretKey: config.get<string>('minio.secretKey')!,
    });
  }

  async ensureBucket(bucket: string) {
    const exists = await this.client.bucketExists(bucket).catch(() => false);
    if (!exists) {
      this.logger.log(`Creating bucket ${bucket}`);
      await this.client.makeBucket(bucket, '');
    }
  }

  async configureProjectBucket(bucket: string, projectId: string) {
    await this.ensureBucket(bucket);
    const policy = {
      Version: '2012-10-17',
      Statement: [
        {
          Effect: 'Allow',
          Principal: { AWS: ['*'] },
          Action: ['s3:GetObject', 's3:PutObject', 's3:DeleteObject'],
          Resource: [`arn:aws:s3:::${bucket}/${projectId}/*`],
        },
      ],
    };
    await this.client.setBucketPolicy(bucket, JSON.stringify(policy));
  }
}