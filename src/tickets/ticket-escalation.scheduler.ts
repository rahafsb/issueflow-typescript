import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { TicketsService } from './tickets.service';

@Injectable()
export class TicketEscalationScheduler {
  constructor(private readonly ticketsService: TicketsService) {}

  @Cron(CronExpression.EVERY_HOUR)
  async runEscalation(): Promise<void> {
    await this.ticketsService.escalateOverdueTickets();
  }
}
