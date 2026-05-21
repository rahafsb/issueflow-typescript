import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { unlink } from 'fs/promises';
import { join } from 'path';
import { Repository } from 'typeorm';
import { TicketsService } from '../tickets/tickets.service';
import { AttachmentResponse, toAttachmentResponse } from './attachment.mapper';
import { UPLOADS_DIR } from './attachment-upload.config';
import { Attachment } from './entities/attachment.entity';

@Injectable()
export class AttachmentsService {
  constructor(
    @InjectRepository(Attachment)
    private readonly attachmentsRepository: Repository<Attachment>,
    private readonly ticketsService: TicketsService,
  ) {}

  async upload(
    ticketId: number,
    file: Express.Multer.File,
  ): Promise<AttachmentResponse> {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    await this.ticketsService.findOne(ticketId);

    const storagePath = join(UPLOADS_DIR, file.filename);
    const attachment = this.attachmentsRepository.create({
      ticketId,
      fileName: file.originalname,
      mimeType: file.mimetype,
      storagePath,
    });

    const saved = await this.attachmentsRepository.save(attachment);
    return toAttachmentResponse(saved);
  }

  async remove(ticketId: number, attachmentId: number): Promise<void> {
    const attachment = await this.attachmentsRepository.findOne({
      where: { id: attachmentId, ticketId },
    });
    if (!attachment) {
      throw new NotFoundException(
        `Attachment with id ${attachmentId} not found on ticket ${ticketId}`,
      );
    }

    await this.attachmentsRepository.remove(attachment);
    try {
      await unlink(attachment.storagePath);
    } catch {
      // File may already be missing on disk.
    }
  }
}
