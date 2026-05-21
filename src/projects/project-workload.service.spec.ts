import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { User, UserRole } from '../users/entities/user.entity';
import { Ticket } from '../tickets/entities/ticket.entity';
import { Project } from './entities/project.entity';
import { ProjectWorkloadService } from './project-workload.service';

describe('ProjectWorkloadService', () => {
  let service: ProjectWorkloadService;

  const developers: User[] = [
    {
      id: 1,
      username: 'alice',
      email: 'a@test.com',
      fullName: 'Alice',
      role: UserRole.DEVELOPER,
      password: 'hash',
    },
    {
      id: 2,
      username: 'bob',
      email: 'b@test.com',
      fullName: 'Bob',
      role: UserRole.DEVELOPER,
      password: 'hash',
    },
  ];

  beforeEach(async () => {
    const ticketQueryBuilder = {
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      groupBy: jest.fn().mockReturnThis(),
      getRawMany: jest.fn().mockResolvedValue([
        { userId: '1', count: '3' },
        { userId: '2', count: '1' },
      ]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProjectWorkloadService,
        {
          provide: getRepositoryToken(Project),
          useValue: {
            findOne: jest.fn().mockResolvedValue({ id: 10, ownerId: 1 }),
          },
        },
        {
          provide: getRepositoryToken(Ticket),
          useValue: {
            createQueryBuilder: jest.fn().mockReturnValue(ticketQueryBuilder),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            find: jest.fn().mockResolvedValue(developers),
          },
        },
      ],
    }).compile();

    service = module.get(ProjectWorkloadService);
  });

  it('Test 4: picks DEVELOPER with lowest open ticket count (tie-break by user id)', async () => {
    const workload = await service.getProjectWorkload(10);

    expect(workload[0]).toEqual({
      userId: 2,
      username: 'bob',
      openTicketCount: 1,
    });
    expect(workload[1].userId).toBe(1);
    expect(workload[1].openTicketCount).toBe(3);

    const assigneeId = await service.pickAutoAssignee(10);
    expect(assigneeId).toBe(2);
  });
});
