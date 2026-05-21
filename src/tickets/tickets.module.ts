import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { ProjectsModule } from '../projects/projects.module';
import { UsersModule } from '../users/users.module';
import { TicketDependency } from './entities/ticket-dependency.entity';
import { Ticket } from './entities/ticket.entity';
import { TicketDependenciesController } from './ticket-dependencies.controller';
import { TicketDependenciesService } from './ticket-dependencies.service';
import { TicketImportExportController } from './ticket-import.controller';
import { TicketCsvService } from './ticket-csv.service';
import { TicketEscalationScheduler } from './ticket-escalation.scheduler';
import { TicketsController } from './tickets.controller';
import { TicketsService } from './tickets.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Ticket, TicketDependency]),
    ProjectsModule,
    UsersModule,
    AuditLogModule,
  ],
  controllers: [
    TicketImportExportController,
    TicketsController,
    TicketDependenciesController,
  ],
  providers: [
    TicketsService,
    TicketDependenciesService,
    TicketCsvService,
    TicketEscalationScheduler,
  ],
  exports: [TicketsService, TicketDependenciesService, TypeOrmModule],
})
export class TicketsModule {}
