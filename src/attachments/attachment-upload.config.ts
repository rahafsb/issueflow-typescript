import { BadRequestException } from '@nestjs/common';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync } from 'fs';

export const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024;

export const ALLOWED_ATTACHMENT_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'application/pdf',
  'text/plain',
]);

export const UPLOADS_DIR = join(process.cwd(), 'uploads', 'attachments');

export function ensureUploadsDir(): void {
  if (!existsSync(UPLOADS_DIR)) {
    mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

export const attachmentMulterOptions = {
  limits: { fileSize: MAX_ATTACHMENT_SIZE_BYTES },
  storage: diskStorage({
    destination: (_req, _file, cb) => {
      ensureUploadsDir();
      cb(null, UPLOADS_DIR);
    },
    filename: (_req, file, cb) => {
      const extension = extname(file.originalname) || '';
      cb(null, `${randomUUID()}${extension}`);
    },
  }),
  fileFilter: (
    _req: unknown,
    file: Express.Multer.File,
    cb: (error: Error | null, acceptFile: boolean) => void,
  ) => {
    if (!ALLOWED_ATTACHMENT_MIME_TYPES.has(file.mimetype)) {
      return cb(
        new BadRequestException(
          `File type '${file.mimetype}' is not allowed. Allowed types: image/png, image/jpeg, application/pdf, text/plain`,
        ),
        false,
      );
    }
    cb(null, true);
  },
};
