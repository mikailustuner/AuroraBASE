import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Res,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { StorageService } from './storage.service';
import { AuthGuard } from '../auth/auth.guard';

@Controller('storage')
@UseGuards(AuthGuard)
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Get('buckets')
  async listBuckets() {
    const buckets = await this.storageService.listBuckets();
    const bucketsWithSize = await Promise.all(
      buckets.map(async (bucket) => {
        try {
          const size = await this.storageService.getBucketSize(bucket.name);
          return { ...bucket, size };
        } catch {
          return { ...bucket, size: 0 };
        }
      }),
    );
    return bucketsWithSize;
  }

  @Post('buckets')
  async createBucket(@Body() body: { name: string }) {
    await this.storageService.createBucket(body.name);
    return { message: 'Bucket created successfully' };
  }

  @Delete('buckets/:bucket')
  async deleteBucket(@Param('bucket') bucket: string) {
    await this.storageService.deleteBucket(bucket);
    return { message: 'Bucket deleted successfully' };
  }

  @Get('buckets/:bucket/files')
  async listFiles(@Param('bucket') bucket: string, @Query('prefix') prefix?: string) {
    return this.storageService.listFiles(bucket, prefix || '');
  }

  @Post('buckets/:bucket/upload')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @Param('bucket') bucket: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() body: { path?: string },
  ) {
    if (!file) {
      throw new BadRequestException('No file provided');
    }

    const objectName = body.path || file.originalname;
    await this.storageService.uploadFile(bucket, objectName, file.buffer, file.mimetype);
    return { message: 'File uploaded successfully', path: objectName };
  }

  @Get('buckets/:bucket/files/:path(*)')
  async downloadFile(@Param('bucket') bucket: string, @Param('path') path: string, @Res() res: Response) {
    const file = await this.storageService.downloadFile(bucket, path);
    const info = await this.storageService.getFileInfo(bucket, path);

    res.setHeader('Content-Type', info.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${path.split('/').pop()}"`);
    res.send(file);
  }

  @Delete('buckets/:bucket/files/:path(*)')
  async deleteFile(@Param('bucket') bucket: string, @Param('path') path: string) {
    await this.storageService.deleteFile(bucket, path);
    return { message: 'File deleted successfully' };
  }

  @Get('buckets/:bucket/files/:path(*)/info')
  async getFileInfo(@Param('bucket') bucket: string, @Param('path') path: string) {
    return this.storageService.getFileInfo(bucket, path);
  }
}

