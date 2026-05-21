import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { OptimisticLockVersionMismatchError } from 'typeorm';
import { AuditLogService } from '../audit-log/audit-log.service';
import { TicketsService } from '../tickets/tickets.service';
import { UsersService } from '../users/users.service';
import { CommentsService } from './comments.service';
import { CommentMention } from './entities/comment-mention.entity';
import { Comment } from './entities/comment.entity';

describe('CommentsService – business logic', () => {
  let service: CommentsService;
  let commentsRepository: Record<string, jest.Mock>;

  const comment: Comment = {
    id: 7,
    ticketId: 1,
    authorId: 2,
    content: 'Original content',
    version: 4,
    createdAt: new Date(),
    updatedAt: new Date(),
    mentions: [],
  } as Comment;

  beforeEach(async () => {
    commentsRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn((entity) => entity as Comment),
      save: jest.fn(async (entity) => entity as Comment),
      remove: jest.fn(),
      delete: jest.fn(),
      createQueryBuilder: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommentsService,
        {
          provide: getRepositoryToken(Comment),
          useValue: commentsRepository,
        },
        {
          provide: getRepositoryToken(CommentMention),
          useValue: {
            delete: jest.fn(),
            save: jest.fn(),
            create: jest.fn(),
          },
        },
        {
          provide: TicketsService,
          useValue: { findOne: jest.fn().mockResolvedValue({ id: 1 }) },
        },
        {
          provide: UsersService,
          useValue: {
            findOne: jest.fn(),
            findByUsernames: jest.fn().mockResolvedValue([]),
          },
        },
        {
          provide: AuditLogService,
          useValue: { log: jest.fn().mockResolvedValue(undefined) },
        },
      ],
    }).compile();

    service = module.get(CommentsService);
  });

  it('Test 5: rejects comment update on version mismatch with 409 Conflict', async () => {
    commentsRepository.findOne!.mockResolvedValue({ ...comment, mentions: [] });

    await expect(
      service.update(1, 7, { version: 1, content: 'Stale comment update' }, 2),
    ).rejects.toThrow(ConflictException);

    await expect(
      service.update(1, 7, { version: 1, content: 'Stale comment update' }, 2),
    ).rejects.toThrow(/modified by another user/);

    expect(commentsRepository.save).not.toHaveBeenCalled();
  });

  it('Test 5b: maps optimistic lock failure to 409 Conflict on comment save', async () => {
    commentsRepository.findOne!.mockResolvedValue({ ...comment, mentions: [] });
    commentsRepository.save!.mockRejectedValue(
      new OptimisticLockVersionMismatchError('Comment', 4, 5),
    );

    await expect(
      service.update(
        1,
        7,
        { version: 4, content: 'Concurrent comment edit' },
        2,
      ),
    ).rejects.toThrow(ConflictException);
  });
});
