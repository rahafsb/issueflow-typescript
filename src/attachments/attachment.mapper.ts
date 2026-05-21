import { Attachment } from './entities/attachment.entity';

export interface AttachmentResponse {
  id: number;
  ticketId: number;
  filename: string;
  contentType: string;
}

export function toAttachmentResponse(
  attachment: Attachment,
): AttachmentResponse {
  return {
    id: attachment.id,
    ticketId: attachment.ticketId,
    filename: attachment.fileName,
    contentType: attachment.mimeType,
  };
}
