import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { multerConfig } from './multer.config.js';

@Module({
  imports: [MulterModule.register(multerConfig)],
  exports: [MulterModule],
})
export class UploadsModule {}
