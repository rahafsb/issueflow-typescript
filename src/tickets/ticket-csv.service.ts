import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import { Readable } from 'stream';
import { Repository } from 'typeorm';
import { AuditLogService } from '../audit-log/audit-log.service';
import {
  AuditAction,
  AuditActor,
  AuditEntityType,
} from '../audit-log/entities/audit-log.entity';
import { ProjectsService } from '../projects/projects.service';
import { UsersService } from '../users/users.service';
import {
  Ticket,
  TicketPriority,
  TicketStatus,
  TicketType,
} from './entities/ticket.entity';
import { assertForwardStatusTransition } from './ticket-status.rules';
import { ProjectWorkloadService } from '../projects/project-workload.service';

export interface TicketImportResult {
  created: number;
  failed: number;
  errors: string[];
}

const EXPORT_COLUMNS = [
  'id',
  'title',
  'description',
  'status',
  'priority',
  'type',
  'assigneeId',
] as const;

const REQUIRED_IMPORT_COLUMNS = [
  'title',
  'description',
  'status',
  'priority',
  'type',
] as const;

@Injectable()
export class TicketCsvService {
  constructor(
    @InjectRepository(Ticket)
    private readonly ticketsRepository: Repository<Ticket>,
    private readonly projectsService: ProjectsService,
    private readonly usersService: UsersService,
    private readonly auditLogService: AuditLogService,
    private readonly workloadService: ProjectWorkloadService,
  ) {}

  async exportTicketsCsv(projectId: number): Promise<{
    stream: Readable;
    filename: string;
  }> {
    await this.projectsService.findOne(projectId);

    const tickets = await this.ticketsRepository.find({
      where: { projectId },
      order: { id: 'ASC' },
    });

    const rows = tickets.map((ticket) => ({
      id: ticket.id,
      title: ticket.title,
      description: ticket.description,
      status: ticket.status,
      priority: ticket.priority,
      type: ticket.type,
      assigneeId: ticket.assigneeId ?? '',
    }));

    const csv = stringify(rows, {
      header: true,
      columns: [...EXPORT_COLUMNS],
      quoted: true,
      quoted_empty: true,
    });

    return {
      stream: Readable.from([csv]),
      filename: `tickets-project-${projectId}.csv`,
    };
  }

  async importTicketsFromCsv(
    projectId: number,
    fileBuffer: Buffer,
    performedBy: number,
  ): Promise<TicketImportResult> {
    await this.projectsService.findOne(projectId);

    if (!fileBuffer || fileBuffer.length === 0) {
      throw new BadRequestException('CSV file is required');
    }

    let records: Record<string, string>[];
    try {
      records = parse(fileBuffer, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        relax_column_count: true,
      }) as Record<string, string>[];
    } catch {
      throw new BadRequestException('Invalid CSV file format');
    }

    if (records.length === 0) {
      return { created: 0, failed: 0, errors: [] };
    }

    const headers = Object.keys(records[0]);
    for (const column of REQUIRED_IMPORT_COLUMNS) {
      if (!headers.includes(column)) {
        throw new BadRequestException(
          `CSV is missing required column: ${column}`,
        );
      }
    }

    let created = 0;
    let failed = 0;
    const errors: string[] = [];

    for (let index = 0; index < records.length; index++) {
      const rowNumber = index + 2;
      const row = records[index];

      try {
        const hadAssigneeInCsv = !!row.assigneeId?.trim();
        const ticket = await this.buildTicketFromRow(row, projectId);
        const saved = await this.ticketsRepository.save(ticket);

        await this.auditLogService.log({
          action: AuditAction.CREATE,
          entityType: AuditEntityType.TICKET,
          entityId: saved.id,
          performedBy,
        });

        if (!hadAssigneeInCsv && saved.assigneeId != null) {
          await this.auditLogService.log({
            action: AuditAction.AUTO_ASSIGN,
            entityType: AuditEntityType.TICKET,
            entityId: saved.id,
            actor: AuditActor.SYSTEM,
          });
        }

        created++;
      } catch (err) {
        failed++;
        const message =
          err instanceof Error ? err.message : 'Unknown import error';
        errors.push(`Row ${rowNumber}: ${message}`);
      }
    }

    return { created, failed, errors };
  }

  private async buildTicketFromRow(
    row: Record<string, string>,
    projectId: number,
  ): Promise<Ticket> {
    const title = row.title?.trim();
    const description = row.description?.trim();
    const status = row.status?.trim() as TicketStatus;
    const priority = row.priority?.trim() as TicketPriority;
    const type = row.type?.trim() as TicketType;

    if (!title) {
      throw new Error('title is required');
    }
    if (!description) {
      throw new Error('description is required');
    }
    if (!Object.values(TicketStatus).includes(status)) {
      throw new Error(`Invalid status '${row.status}'`);
    }
    if (!Object.values(TicketPriority).includes(priority)) {
      throw new Error(`Invalid priority '${row.priority}'`);
    }
    if (!Object.values(TicketType).includes(type)) {
      throw new Error(`Invalid type '${row.type}'`);
    }

    assertForwardStatusTransition(TicketStatus.TODO, status);

    let assigneeId: number | null = null;
    const assigneeRaw = row.assigneeId?.trim();
    if (assigneeRaw) {
      const parsedAssigneeId = parseInt(assigneeRaw, 10);
      if (Number.isNaN(parsedAssigneeId)) {
        throw new Error(`Invalid assigneeId '${row.assigneeId}'`);
      }
      await this.usersService.findOne(parsedAssigneeId);
      assigneeId = parsedAssigneeId;
    } else {
      assigneeId = await this.workloadService.pickAutoAssignee(projectId);
    }

    return this.ticketsRepository.create({
      title,
      description,
      status,
      priority,
      type,
      projectId,
      assigneeId,
      dueDate: null,
      isOverdueFlag: false,
    });
  }
}
