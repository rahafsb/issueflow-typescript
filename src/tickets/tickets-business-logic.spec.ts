import { BadRequestException, ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { OptimisticLockVersionMismatchError } from 'typeorm';
import { AuditLogService } from '../audit-log/audit-log.service';
import { ProjectWorkloadService } from '../projects/project-workload.service';
import { ProjectsService } from '../projects/projects.service';
import { UsersService } from '../users/users.service';
import {
  Ticket,
  TicketPriority,
  TicketStatus,
  TicketType,
} from './entities/ticket.entity';
import { TicketDependenciesService } from './ticket-dependencies.service';
import { TicketsService } from './tickets.service';

describe('TicketsService – business logic', () => {
  let service: TicketsService;
  let ticketsRepository: Record<string, jest.Mock>;
  let dependenciesService: jest.Mocked<
    Pick<TicketDependenciesService, 'assertCanTransitionToDone'>
  >;
  let workloadService: jest.Mocked<
    Pick<ProjectWorkloadService, 'pickAutoAssignee'>
  >;

  const activeTicket: Ticket = {
    id: 1,
    title: 'Test ticket',
    description: 'Description',
    status: TicketStatus.IN_REVIEW,
    priority: TicketPriority.HIGH,
    type: TicketType.BUG,
    projectId: 10,
    assigneeId: 2,
    dueDate: null,
    isOverdueFlag: false,
    version: 3,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  } as Ticket;

  const doneTicket: Ticket = {
    ...activeTicket,
    status: TicketStatus.DONE,
  };

  beforeEach(async () => {
    ticketsRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn((entity) => entity as Ticket),
      save: jest.fn(async (entity) => ({ ...entity, id: entity.id ?? 99 })),
      softRemove: jest.fn(),
      delete: jest.fn(),
      createQueryBuilder: jest.fn(),
    };

    dependenciesService = {
      assertCanTransitionToDone: jest.fn().mockResolvedValue(undefined),
    };

    workloadService = {
      pickAutoAssignee: jest.fn().mockResolvedValue(5),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketsService,
        {
          provide: getRepositoryToken(Ticket),
          useValue: ticketsRepository,
        },
        {
          provide: ProjectsService,
          useValue: { exists: jest.fn().mockResolvedValue(true) },
        },
        {
          provide: UsersService,
          useValue: { findOne: jest.fn().mockResolvedValue({ id: 2 }) },
        },
        {
          provide: AuditLogService,
          useValue: { log: jest.fn().mockResolvedValue(undefined) },
        },
        {
          provide: TicketDependenciesService,
          useValue: dependenciesService,
        },
        {
          provide: ProjectWorkloadService,
          useValue: workloadService,
        },
      ],
    }).compile();

    service = module.get(TicketsService);
  });

  it('Test 1: rejects updates when ticket status is DONE', async () => {
    ticketsRepository.findOne!.mockResolvedValue(doneTicket);

    await expect(
      service.update(1, { version: 3, title: 'Updated title' }, 1),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.update(1, { version: 3, title: 'Updated title' }, 1),
    ).rejects.toThrow('Tickets with status DONE cannot be updated');

    expect(ticketsRepository.save).not.toHaveBeenCalled();
  });

  it('Test 2: rejects backward status transitions and allows forward transitions', async () => {
    ticketsRepository.findOne!.mockResolvedValue(activeTicket);
    ticketsRepository.save!.mockImplementation(
      async (ticket) => ticket as Ticket,
    );

    await expect(
      service.update(1, { version: 3, status: TicketStatus.IN_PROGRESS }, 1),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.update(1, { version: 3, status: TicketStatus.IN_PROGRESS }, 1),
    ).rejects.toThrow(/Status may only move forward/);

    const forwardTicket = { ...activeTicket, status: TicketStatus.TODO };
    ticketsRepository.findOne!.mockResolvedValue(forwardTicket);

    const result = await service.update(
      1,
      { version: 3, status: TicketStatus.IN_PROGRESS },
      1,
    );

    expect(result.status).toBe(TicketStatus.IN_PROGRESS);
    expect(ticketsRepository.save).toHaveBeenCalled();
  });

  it('Test 3: rejects transition to DONE when unresolved blockers exist', async () => {
    ticketsRepository.findOne!.mockResolvedValue(activeTicket);
    dependenciesService.assertCanTransitionToDone.mockRejectedValue(
      new BadRequestException(
        'Cannot mark ticket as DONE while it is blocked by unresolved tickets. ' +
          'All blocking tickets must reach DONE status first.',
      ),
    );

    await expect(
      service.update(1, { version: 3, status: TicketStatus.DONE }, 1),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.update(1, { version: 3, status: TicketStatus.DONE }, 1),
    ).rejects.toThrow(/blocked by unresolved tickets/);

    expect(dependenciesService.assertCanTransitionToDone).toHaveBeenCalledWith(
      1,
    );
  });

  it('Test 4: auto-assigns ticket to DEVELOPER with lowest workload when assigneeId is omitted', async () => {
    workloadService.pickAutoAssignee.mockResolvedValue(5);

    const created = await service.create(
      {
        title: 'Auto assigned',
        description: 'No assignee provided',
        status: TicketStatus.TODO,
        priority: TicketPriority.MEDIUM,
        type: TicketType.FEATURE,
        projectId: 10,
      },
      1,
    );

    expect(workloadService.pickAutoAssignee).toHaveBeenCalledWith(10);
    expect(ticketsRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ assigneeId: 5 }),
    );
    expect(created.assigneeId).toBe(5);
  });

  it('Test 5: rejects ticket update on version mismatch with 409 Conflict', async () => {
    ticketsRepository.findOne!.mockResolvedValue(activeTicket);

    await expect(
      service.update(1, { version: 999, title: 'Stale update' }, 1),
    ).rejects.toThrow(ConflictException);

    await expect(
      service.update(1, { version: 999, title: 'Stale update' }, 1),
    ).rejects.toThrow(/modified by another user/);
  });

  it('Test 5b: maps optimistic lock failure to 409 Conflict on ticket save', async () => {
    ticketsRepository.findOne!.mockResolvedValue(activeTicket);
    ticketsRepository.save!.mockRejectedValue(
      new OptimisticLockVersionMismatchError('Ticket', 3, 4),
    );

    await expect(
      service.update(1, { version: 3, title: 'Concurrent edit' }, 1),
    ).rejects.toThrow(ConflictException);
  });
});
