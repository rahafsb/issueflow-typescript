import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { MulterError } from 'multer';
import { MAX_ATTACHMENT_SIZE_BYTES } from './attachment-upload.config';

@Catch(MulterError)
export class MulterExceptionFilter implements ExceptionFilter {
  catch(exception: MulterError, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();

    if (exception.code === 'LIMIT_FILE_SIZE') {
      const maxMb = MAX_ATTACHMENT_SIZE_BYTES / (1024 * 1024);
      response.status(400).json({
        statusCode: 400,
        message: `File exceeds maximum allowed size of ${maxMb} MB`,
        error: 'Bad Request',
      });
      return;
    }

    response.status(400).json({
      statusCode: 400,
      message: exception.message,
      error: 'Bad Request',
    });
  }
}
