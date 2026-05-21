import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  IsNull,
  Not,
  OptimisticLockVersionMismatchError,
  Repository,
} from 'typeorm';
import { AuditLogService } from '../audit-log/audit-log.service';
import {
  AuditAction,
  AuditActor,
  AuditEntityType,
} from '../audit-log/entities/audit-log.entity';
import { ProjectWorkloadService } from '../projects/project-workload.service';
import { ProjectsService } from '../projects/projects.service';
import { UsersService } from '../users/users.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { Ticket, TicketPriority, TicketStatus } from './entities/ticket.entity';
import { escalatePriority } from './priority-escalation';
import { TicketDependenciesService } from './ticket-dependencies.service';
import {
  assertForwardStatusTransition,
  assertTicketCanBeUpdated,
} from './ticket-status.rules';
import { TicketResponse, toTicketResponse } from './ticket.mapper';

@Injectable()
export class TicketsService {
  constructor(
    @InjectRepository(Ticket)
    private readonly ticketsRepository: Repository<Ticket>,
    private readonly projectsService: ProjectsService,
    private readonly usersService: UsersService,
    private readonly auditLogService: AuditLogService,
    private readonly dependenciesService: TicketDependenciesService,
    private readonly workloadService: ProjectWorkloadService,
  ) {}

  async findByProject(projectId: number): Promise<TicketResponse[]> {
    await this.ensureProjectExists(projectId);

    const tickets = await this.ticketsRepository.find({
      where: { projectId },
      order: { id: 'ASC' },
    });
    return tickets.map(toTicketResponse);
  }

  async findDeletedByProject(projectId: number): Promise<TicketResponse[]> {
    await this.ensureProjectExists(projectId);

    const tickets = await this.ticketsRepository.find({
      where: { projectId, deletedAt: Not(IsNull()) },
      withDeleted: true,
      order: { id: 'ASC' },
    });
    return tickets.map(toTicketResponse);
  }

  async findOne(id: number): Promise<TicketResponse> {
    const ticket = await this.getTicketOrThrow(id);
    return toTicketResponse(ticket);
  }

  async create(
    dto: CreateTicketDto,
    performedBy: number,
  ): Promise<TicketResponse> {
    await this.ensureProjectExists(dto.projectId);
    assertForwardStatusTransition(TicketStatus.TODO, dto.status);

    let assigneeId = dto.assigneeId ?? null;
    if (assigneeId != null) {
      await this.validateAssignee(assigneeId);
    } else {
      assigneeId = await this.workloadService.pickAutoAssignee(dto.projectId);
    }

    const ticket = this.ticketsRepository.create({
      title: dto.title,
      description: dto.description,
      status: dto.status,
      priority: dto.priority,
      type: dto.type,
      projectId: dto.projectId,
      assigneeId,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      isOverdueFlag: false,
    });

    const saved = await this.ticketsRepository.save(ticket);

    await this.auditLogService.log({
      action: AuditAction.CREATE,
      entityType: AuditEntityType.TICKET,
      entityId: saved.id,
      performedBy,
    });

    if (dto.assigneeId == null && assigneeId != null) {
      await this.auditLogService.log({
        action: AuditAction.AUTO_ASSIGN,
        entityType: AuditEntityType.TICKET,
        entityId: saved.id,
        actor: AuditActor.SYSTEM,
      });
    }

    return toTicketResponse(saved);
  }

  async update(
    id: number,
    dto: UpdateTicketDto,
    performedBy: number,
  ): Promise<TicketResponse> {
    const hasUpdates =
      dto.title !== undefined ||
      dto.description !== undefined ||
      dto.status !== undefined ||
      dto.priority !== undefined ||
      dto.type !== undefined ||
      dto.assigneeId !== undefined ||
      dto.dueDate !== undefined;

    if (!hasUpdates) {
      throw new BadRequestException(
        'At least one field must be provided for update',
      );
    }

    const ticket = await this.getTicketOrThrow(id);

    assertTicketCanBeUpdated(ticket.status);

    if (ticket.version !== dto.version) {
      throw new ConflictException(
        'Ticket was modified by another user. Refresh and retry with the latest version.',
      );
    }

    if (dto.status !== undefined) {
      assertForwardStatusTransition(ticket.status, dto.status);
      if (dto.status === TicketStatus.DONE) {
        await this.dependenciesService.assertCanTransitionToDone(id);
      }
      ticket.status = dto.status;
    }

    if (dto.title !== undefined) {
      ticket.title = dto.title;
    }
    if (dto.description !== undefined) {
      ticket.description = dto.description;
    }
    if (dto.priority !== undefined) {
      ticket.priority = dto.priority;
      ticket.isOverdueFlag = false;
    }
    if (dto.type !== undefined) {
      ticket.type = dto.type;
    }
    if (dto.assigneeId !== undefined) {
      await this.validateAssignee(dto.assigneeId);
      ticket.assigneeId = dto.assigneeId;
    }
    if (dto.dueDate !== undefined) {
      ticket.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;
    }

    try {
      const saved = await this.ticketsRepository.save(ticket);

      await this.auditLogService.log({
        action: AuditAction.UPDATE,
        entityType: AuditEntityType.TICKET,
        entityId: saved.id,
        performedBy,
      });

      return toTicketResponse(saved);
    } catch (err) {
      if (err instanceof OptimisticLockVersionMismatchError) {
        throw new ConflictException(
          'Ticket was modified by another user. Refresh and retry with the latest version.',
        );
      }
      throw err;
    }
  }

  async remove(id: number, performedBy: number): Promise<void> {
    const ticket = await this.getTicketOrThrow(id);
    await this.ticketsRepository.softRemove(ticket);

    await this.auditLogService.log({
      action: AuditAction.DELETE,
      entityType: AuditEntityType.TICKET,
      entityId: id,
      performedBy,
    });
  }

  async restore(id: number, performedBy: number): Promise<TicketResponse> {
    const ticket = await this.ticketsRepository.findOne({
      where: { id },
      withDeleted: true,
    });
    if (!ticket || ticket.deletedAt == null) {
      throw new NotFoundException(
        `Soft-deleted ticket with id ${id} not found`,
      );
    }

    await this.ticketsRepository.recover(ticket);

    await this.auditLogService.log({
      action: AuditAction.UPDATE,
      entityType: AuditEntityType.TICKET,
      entityId: id,
      performedBy,
    });

    return toTicketResponse(ticket);
  }

  async escalateOverdueTickets(): Promise<{
    escalated: number;
    flagged: number;
  }> {
    const now = new Date();
    const overdueTickets = await this.ticketsRepository
      .createQueryBuilder('ticket')
      .where('ticket.dueDate IS NOT NULL')
      .andWhere('ticket.dueDate < :now', { now })
      .andWhere('ticket.status != :done', { done: TicketStatus.DONE })
      .getMany();

    let escalated = 0;
    let flagged = 0;

    for (const ticket of overdueTickets) {
      if (ticket.priority === TicketPriority.CRITICAL) {
        if (!ticket.isOverdueFlag) {
          ticket.isOverdueFlag = true;
          await this.ticketsRepository.save(ticket);
          flagged++;
        }
        continue;
      }

      const nextPriority = escalatePriority(ticket.priority);
      if (nextPriority) {
        ticket.priority = nextPriority;
        await this.ticketsRepository.save(ticket);
        escalated++;

        await this.auditLogService.log({
          action: AuditAction.UPDATE,
          entityType: AuditEntityType.TICKET,
          entityId: ticket.id,
          actor: AuditActor.SYSTEM,
        });
      }
    }

    return { escalated, flagged };
  }

  private async getTicketOrThrow(id: number): Promise<Ticket> {
    const ticket = await this.ticketsRepository.findOne({ where: { id } });
    if (!ticket) {
      throw new NotFoundException(`Ticket with id ${id} not found`);
    }
    return ticket;
  }

  private async ensureProjectExists(projectId: number): Promise<void> {
    const exists = await this.projectsService.exists(projectId);
    if (!exists) {
      throw new NotFoundException(`Project with id ${projectId} not found`);
    }
  }

  private async validateAssignee(
    assigneeId: number | null | undefined,
  ): Promise<void> {
    if (assigneeId === undefined || assigneeId === null) {
      return;
    }
    await this.usersService.findOne(assigneeId);
  }
}
