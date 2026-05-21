import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { TicketDependency } from './entities/ticket-dependency.entity';
import { Ticket, TicketStatus } from './entities/ticket.entity';
import { TicketDependenciesService } from './ticket-dependencies.service';

describe('TicketDependenciesService', () => {
  let service: TicketDependenciesService;

  const dependenciesQueryBuilder = {
    innerJoin: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getCount: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketDependenciesService,
        {
          provide: getRepositoryToken(TicketDependency),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            save: jest.fn(),
            delete: jest.fn(),
            create: jest.fn(),
            createQueryBuilder: jest
              .fn()
              .mockReturnValue(dependenciesQueryBuilder),
          },
        },
        {
          provide: getRepositoryToken(Ticket),
          useValue: {
            findOne: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get(TicketDependenciesService);
  });

  it('Test 3: blocks DONE transition when unresolved blockers exist', async () => {
    dependenciesQueryBuilder.getCount.mockResolvedValue(2);

    await expect(service.assertCanTransitionToDone(5)).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.assertCanTransitionToDone(5)).rejects.toThrow(
      /blocked by unresolved tickets/,
    );

    expect(dependenciesQueryBuilder.andWhere).toHaveBeenCalledWith(
      'blocker.status != :done',
      { done: TicketStatus.DONE },
    );
  });

  it('allows DONE transition when all blockers are resolved', async () => {
    dependenciesQueryBuilder.getCount.mockResolvedValue(0);

    await expect(service.assertCanTransitionToDone(5)).resolves.toBeUndefined();
  });
});
