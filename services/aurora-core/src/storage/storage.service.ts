import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { MinioProvider } from '../providers/minio.provider';
import { ConfigService } from '@nestjs/config';
import { Client } from 'minio';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly client: Client;

  constructor(
    private readonly minio: MinioProvider,
    private readonly config: ConfigService,
  ) {
    this.client = new Client({
      endPoint: config.get<string>('minio.endpoint')!,
      useSSL: config.get<boolean>('minio.useSSL') ?? false,
      accessKey: config.get<string>('minio.accessKey')!,
      secretKey: config.get<string>('minio.secretKey')!,
    });
  }

  async ensureBucket(name: string) {
    return this.minio.ensureBucket(name);
  }

  async listBuckets(): Promise<Array<{ name: string; creationDate: Date }>> {
    return this.client.listBuckets();
  }

  async createBucket(name: string): Promise<void> {
    const exists = await this.client.bucketExists(name);
    if (exists) {
      throw new Error(`Bucket ${name} already exists`);
    }
    await this.client.makeBucket(name, '');
  }

  async deleteBucket(name: string): Promise<void> {
    const exists = await this.client.bucketExists(name);
    if (!exists) {
      throw new NotFoundException(`Bucket ${name} not found`);
    }
    await this.client.removeBucket(name);
  }

  async listFiles(bucket: string, prefix: string = ''): Promise<Array<{ name: string; size: number; lastModified: Date; etag: string }>> {
    const exists = await this.client.bucketExists(bucket);
    if (!exists) {
      throw new NotFoundException(`Bucket ${bucket} not found`);
    }

    const objects: Array<{ name: string; size: number; lastModified: Date; etag: string }> = [];
    const stream = this.client.listObjects(bucket, prefix, true);

    return new Promise((resolve, reject) => {
      stream.on('data', (obj) => {
        objects.push({
          name: obj.name || '',
          size: obj.size || 0,
          lastModified: obj.lastModified || new Date(),
          etag: obj.etag || '',
        });
      });

      stream.on('end', () => {
        resolve(objects);
      });

      stream.on('error', (err) => {
        reject(err);
      });
    });
  }

  async uploadFile(bucket: string, objectName: string, file: Buffer, contentType?: string): Promise<void> {
    const exists = await this.client.bucketExists(bucket);
    if (!exists) {
      throw new NotFoundException(`Bucket ${bucket} not found`);
    }

    await this.client.putObject(bucket, objectName, file, file.length, {
      'Content-Type': contentType || 'application/octet-stream',
    });
  }

  async downloadFile(bucket: string, objectName: string): Promise<Buffer> {
    const exists = await this.client.bucketExists(bucket);
    if (!exists) {
      throw new NotFoundException(`Bucket ${bucket} not found`);
    }

    return new Promise(async (resolve, reject) => {
      try {
        const chunks: Buffer[] = [];
        const stream = await this.client.getObject(bucket, objectName);

        stream.on('data', (chunk: Buffer) => {
          chunks.push(chunk);
        });

        stream.on('end', () => {
          resolve(Buffer.concat(chunks));
        });

        stream.on('error', (error: Error) => {
          reject(error);
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  async deleteFile(bucket: string, objectName: string): Promise<void> {
    const exists = await this.client.bucketExists(bucket);
    if (!exists) {
      throw new NotFoundException(`Bucket ${bucket} not found`);
    }

    await this.client.removeObject(bucket, objectName);
  }

  async getFileInfo(bucket: string, objectName: string): Promise<{ size: number; lastModified: Date; etag: string; contentType: string }> {
    const exists = await this.client.bucketExists(bucket);
    if (!exists) {
      throw new NotFoundException(`Bucket ${bucket} not found`);
    }

    const stat = await this.client.statObject(bucket, objectName);
    return {
      size: stat.size,
      lastModified: stat.lastModified,
      etag: stat.etag,
      contentType: stat.metaData?.['content-type'] || 'application/octet-stream',
    };
  }

  async getBucketSize(bucket: string): Promise<number> {
    const files = await this.listFiles(bucket);
    return files.reduce((total, file) => total + file.size, 0);
  }
}