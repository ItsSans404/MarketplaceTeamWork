import { diskStorage } from 'multer';
import { extname } from 'path';
import { BadRequestException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export const multerConfig = {
  storage: diskStorage({
    destination: process.env.UPLOAD_DEST || './uploads',
    filename: (_req, file, cb) => {
      const ext = extname(file.originalname).toLowerCase();
      cb(null, `${uuidv4()}${ext}`);
    },
  }),
  fileFilter: (_req: any, file: any, cb: any) => {
    if (ALLOWED_MIME.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new BadRequestException('Только изображения: jpeg, png, webp, gif'), false);
    }
  },
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
};
