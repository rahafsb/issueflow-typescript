import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  UploadedFile,
  UseFilters,
  UseInterceptors,
} from '@nestjs/common';
import { MulterExceptionFilter } from './multer-exception.filter';
import { FileInterceptor } from '@nestjs/platform-express';
import { attachmentMulterOptions } from './attachment-upload.config';
import { AttachmentsService } from './attachments.service';

@Controller('tickets/:ticketId/attachments')
export class AttachmentsController {
  constructor(private readonly attachmentsService: AttachmentsService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @UseFilters(MulterExceptionFilter)
  @UseInterceptors(FileInterceptor('file', attachmentMulterOptions))
  upload(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.attachmentsService.upload(ticketId, file);
  }

  @Delete(':attachmentId')
  @HttpCode(HttpStatus.OK)
  async remove(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @Param('attachmentId', ParseIntPipe) attachmentId: number,
  ): Promise<void> {
    await this.attachmentsService.remove(ticketId, attachmentId);
  }
}
