import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as Minio from 'minio';
import { HttpClient } from '@aurora/shared';

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly minioClient: Minio.Client;
  private readonly controlPlaneClient: HttpClient;

  constructor(private readonly config: ConfigService) {
    const minioConfig = config.get('minio');
    this.minioClient = new Minio.Client({
      endPoint: minioConfig.endpoint,
      port: minioConfig.port,
      useSSL: minioConfig.useSSL,
      accessKey: minioConfig.accessKey,
      secretKey: minioConfig.secretKey,
    });

    const controlPlaneUrl = config.get<string>('controlPlane.url') || 'http://aurora-control-plane:4600';
    this.controlPlaneClient = new HttpClient({
      baseURL: controlPlaneUrl,
      timeout: 10000,
    });
  }

  async getProjectBucket(projectId: string): Promise<string> {
    const response = await this.controlPlaneClient.get(`/projects/${projectId}`);
    
    if (!response.success || !response.data) {
      throw new NotFoundException(`Project ${projectId} not found`);
    }

    const project = response.data;
    return `aurora-${project.slug || projectId}`;
  }

  async listBuckets(projectId: string) {
    const bucket = await this.getProjectBucket(projectId);
    
    try {
      const exists = await this.minioClient.bucketExists(bucket);
      if (!exists) {
        return { bucket, files: [] };
      }

      const objects: any[] = [];
      const stream = this.minioClient.listObjects(bucket, '', true);

      for await (const obj of stream) {
        objects.push({
          name: obj.name,
          size: obj.size,
          lastModified: obj.lastModified,
          etag: obj.etag,
        });
      }

      return { bucket, files: objects };
    } catch (error: any) {
      this.logger.error(`Failed to list files in bucket ${bucket}`, error);
      throw new BadRequestException(`Failed to list files: ${error.message}`);
    }
  }

  async listAllBuckets() {
    try {
      return await this.minioClient.listBuckets();
    } catch (error: any) {
      this.logger.error('Failed to list buckets', error);
      throw new BadRequestException(`Failed to list buckets: ${error.message}`);
    }
  }

  async getFile(projectId: string, fileName: string) {
    const bucket = await this.getProjectBucket(projectId);
    
    try {
      const exists = await this.minioClient.bucketExists(bucket);
      if (!exists) {
        throw new NotFoundException(`Bucket ${bucket} does not exist`);
      }

      const stat = await this.minioClient.statObject(bucket, fileName);
      const stream = await this.minioClient.getObject(bucket, fileName);

      return {
        stream,
        stat: {
          size: stat.size,
          lastModified: stat.lastModified,
          etag: stat.etag,
          contentType: stat.metaData?.['content-type'] || 'application/octet-stream',
        },
      };
    } catch (error: any) {
      if (error.code === 'NoSuchKey') {
        throw new NotFoundException(`File ${fileName} not found`);
      }
      this.logger.error(`Failed to get file ${fileName} from bucket ${bucket}`, error);
      throw new BadRequestException(`Failed to get file: ${error.message}`);
    }
  }

  async uploadFile(projectId: string, fileName: string, file: Buffer, contentType?: string) {
    const bucket = await this.getProjectBucket(projectId);
    
    try {
      const exists = await this.minioClient.bucketExists(bucket);
      if (!exists) {
        await this.minioClient.makeBucket(bucket);
      }

      await this.minioClient.putObject(bucket, fileName, file, file.length, {
        'Content-Type': contentType || 'application/octet-stream',
      });

      const stat = await this.minioClient.statObject(bucket, fileName);

      return {
        name: fileName,
        size: stat.size,
        lastModified: stat.lastModified,
        etag: stat.etag,
      };
    } catch (error: any) {
      this.logger.error(`Failed to upload file ${fileName} to bucket ${bucket}`, error);
      throw new BadRequestException(`Failed to upload file: ${error.message}`);
    }
  }

  async deleteFile(projectId: string, fileName: string) {
    const bucket = await this.getProjectBucket(projectId);
    
    try {
      await this.minioClient.removeObject(bucket, fileName);
      return { message: `File ${fileName} deleted successfully` };
    } catch (error: any) {
      this.logger.error(`Failed to delete file ${fileName} from bucket ${bucket}`, error);
      throw new BadRequestException(`Failed to delete file: ${error.message}`);
    }
  }

  async getBucketStats(projectId: string) {
    const bucket = await this.getProjectBucket(projectId);
    
    try {
      const exists = await this.minioClient.bucketExists(bucket);
      if (!exists) {
        return { bucket, totalSize: 0, fileCount: 0 };
      }

      let totalSize = 0;
      let fileCount = 0;
      const stream = this.minioClient.listObjects(bucket, '', true);

      for await (const obj of stream) {
        totalSize += obj.size || 0;
        fileCount++;
      }

      return { bucket, totalSize, fileCount };
    } catch (error: any) {
      this.logger.error(`Failed to get stats for bucket ${bucket}`, error);
      throw new BadRequestException(`Failed to get bucket stats: ${error.message}`);
    }
  }
}

