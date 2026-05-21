import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UserRole } from '../users/entities/user.entity';
import { PublicUser } from '../users/user.mapper';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { ListTicketsQueryDto } from './dto/list-tickets-query.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { TicketsService } from './tickets.service';

@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get()
  findByProject(@Query() query: ListTicketsQueryDto) {
    return this.ticketsService.findByProject(query.projectId);
  }

  @Roles(UserRole.ADMIN)
  @Get('deleted')
  findDeleted(@Query() query: ListTicketsQueryDto) {
    return this.ticketsService.findDeletedByProject(query.projectId);
  }

  @Post('escalate')
  @HttpCode(HttpStatus.OK)
  escalateOverdue() {
    return this.ticketsService.escalateOverdueTickets();
  }

  @Get(':ticketId')
  findOne(@Param('ticketId', ParseIntPipe) ticketId: number) {
    return this.ticketsService.findOne(ticketId);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body() dto: CreateTicketDto, @CurrentUser() user: PublicUser) {
    return this.ticketsService.create(dto, user.id);
  }

  @Roles(UserRole.ADMIN)
  @Post(':ticketId/restore')
  @HttpCode(HttpStatus.OK)
  restore(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @CurrentUser() user: PublicUser,
  ) {
    return this.ticketsService.restore(ticketId, user.id);
  }

  @Patch(':ticketId')
  @HttpCode(HttpStatus.OK)
  update(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @Body() dto: UpdateTicketDto,
    @CurrentUser() user: PublicUser,
  ) {
    return this.ticketsService.update(ticketId, dto, user.id);
  }

  @Delete(':ticketId')
  @HttpCode(HttpStatus.OK)
  async remove(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @CurrentUser() user: PublicUser,
  ): Promise<void> {
    await this.ticketsService.remove(ticketId, user.id);
  }
}
