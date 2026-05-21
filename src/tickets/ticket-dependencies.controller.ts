import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import { AddDependencyDto } from './dto/add-dependency.dto';
import { TicketDependenciesService } from './ticket-dependencies.service';

@Controller('tickets/:ticketId/dependencies')
export class TicketDependenciesController {
  constructor(
    private readonly dependenciesService: TicketDependenciesService,
  ) {}

  @Get()
  listBlockers(@Param('ticketId', ParseIntPipe) ticketId: number) {
    return this.dependenciesService.listBlockers(ticketId);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  async addDependency(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @Body() dto: AddDependencyDto,
  ): Promise<void> {
    await this.dependenciesService.addDependency(ticketId, dto);
  }

  @Delete(':blockerId')
  @HttpCode(HttpStatus.OK)
  async removeDependency(
    @Param('ticketId', ParseIntPipe) ticketId: number,
    @Param('blockerId', ParseIntPipe) blockerId: number,
  ): Promise<void> {
    await this.dependenciesService.removeDependency(ticketId, blockerId);
  }
}
