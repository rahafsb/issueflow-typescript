import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { PublicUser } from '../users/user.mapper';
import { ListTicketsQueryDto } from './dto/list-tickets-query.dto';
import { TicketCsvService } from './ticket-csv.service';

@Controller('tickets')
export class TicketImportExportController {
  constructor(private readonly ticketCsvService: TicketCsvService) {}

  @Get('export')
  async exportTickets(@Query() query: ListTicketsQueryDto) {
    const { stream, filename } = await this.ticketCsvService.exportTicketsCsv(
      query.projectId,
    );
    return new StreamableFile(stream, {
      type: 'text/csv',
      disposition: `attachment; filename="${filename}"`,
    });
  }

  @Post('import')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async importTickets(
    @UploadedFile() file: Express.Multer.File,
    @Body('projectId') projectIdRaw: string,
    @CurrentUser() user: PublicUser,
  ) {
    const projectId = parseInt(projectIdRaw, 10);
    if (Number.isNaN(projectId)) {
      throw new BadRequestException(
        'projectId form field must be a valid integer',
      );
    }

    return this.ticketCsvService.importTicketsFromCsv(
      projectId,
      file?.buffer ?? Buffer.alloc(0),
      user.id,
    );
  }
}
