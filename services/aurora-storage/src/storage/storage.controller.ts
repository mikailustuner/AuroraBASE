import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Response } from 'express';
import { StorageService } from './storage.service';
import { AuthGuard } from './auth.guard';

@Controller('storage')
@UseGuards(AuthGuard)
export class StorageController {
  constructor(private readonly storageService: StorageService) {}

  @Get('projects/:projectId/files')
  async listFiles(@Param('projectId') projectId: string) {
    return this.storageService.listBuckets(projectId);
  }

  @Get('projects/:projectId/files/:fileName')
  async getFile(
    @Param('projectId') projectId: string,
    @Param('fileName') fileName: string,
    @Res() res: Response,
  ) {
    const { stream, stat } = await this.storageService.getFile(projectId, fileName);
    
    res.setHeader('Content-Type', stat.contentType);
    res.setHeader('Content-Length', stat.size);
    res.setHeader('Last-Modified', stat.lastModified.toUTCString());
    res.setHeader('ETag', stat.etag);

    stream.pipe(res);
  }

  @Post('projects/:projectId/files')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @Param('projectId') projectId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body('fileName') fileName?: string,
  ) {
    if (!file) {
      throw new Error('No file provided');
    }

    const finalFileName = fileName || file.originalname;
    return this.storageService.uploadFile(
      projectId,
      finalFileName,
      file.buffer,
      file.mimetype,
    );
  }

  @Delete('projects/:projectId/files/:fileName')
  async deleteFile(
    @Param('projectId') projectId: string,
    @Param('fileName') fileName: string,
  ) {
    return this.storageService.deleteFile(projectId, fileName);
  }

  @Get('projects/:projectId/stats')
  async getStats(@Param('projectId') projectId: string) {
    return this.storageService.getBucketStats(projectId);
  }
}

