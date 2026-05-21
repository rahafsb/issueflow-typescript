import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { OptimisticLockVersionMismatchError, Repository } from 'typeorm';
import {
  AuditAction,
  AuditEntityType,
} from '../audit-log/entities/audit-log.entity';
import { AuditLogService } from '../audit-log/audit-log.service';
import { TicketsService } from '../tickets/tickets.service';
import { UsersService } from '../users/users.service';
import { CommentResponse, toCommentResponse } from './comment.mapper';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { CommentMention } from './entities/comment-mention.entity';
import { Comment } from './entities/comment.entity';
import { extractMentionUsernames } from './mention.parser';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment)
    private readonly commentsRepository: Repository<Comment>,
    @InjectRepository(CommentMention)
    private readonly mentionsRepository: Repository<CommentMention>,
    private readonly ticketsService: TicketsService,
    private readonly usersService: UsersService,
    private readonly auditLogService: AuditLogService,
  ) {}

  async findByTicket(ticketId: number): Promise<CommentResponse[]> {
    await this.ensureTicketExists(ticketId);

    const comments = await this.commentsRepository.find({
      where: { ticketId },
      relations: { mentions: { user: true } },
      order: { id: 'ASC' },
    });
    return comments.map(toCommentResponse);
  }

  async findOne(ticketId: number, commentId: number): Promise<CommentResponse> {
    const comment = await this.getCommentForTicketOrThrow(ticketId, commentId);
    return toCommentResponse(comment);
  }

  async create(
    ticketId: number,
    dto: CreateCommentDto,
    performedBy: number,
  ): Promise<CommentResponse> {
    await this.ensureTicketExists(ticketId);
    await this.usersService.findOne(dto.authorId);

    const comment = this.commentsRepository.create({
      ticketId,
      authorId: dto.authorId,
      content: dto.content,
    });
    const saved = await this.commentsRepository.save(comment);
    await this.syncMentions(saved.id, dto.content);

    await this.auditLogService.log({
      action: AuditAction.CREATE,
      entityType: AuditEntityType.COMMENT,
      entityId: saved.id,
      performedBy,
    });

    return this.loadCommentResponse(saved.id);
  }

  async update(
    ticketId: number,
    commentId: number,
    dto: UpdateCommentDto,
    performedBy: number,
  ): Promise<CommentResponse> {
    const comment = await this.getCommentForTicketOrThrow(ticketId, commentId);

    if (comment.version !== dto.version) {
      throw new ConflictException(
        'Comment was modified by another user. Refresh and retry with the latest version.',
      );
    }

    comment.content = dto.content;

    try {
      const saved = await this.commentsRepository.save(comment);
      await this.syncMentions(saved.id, dto.content);

      await this.auditLogService.log({
        action: AuditAction.UPDATE,
        entityType: AuditEntityType.COMMENT,
        entityId: saved.id,
        performedBy,
      });

      return this.loadCommentResponse(saved.id);
    } catch (err) {
      if (err instanceof OptimisticLockVersionMismatchError) {
        throw new ConflictException(
          'Comment was modified by another user. Refresh and retry with the latest version.',
        );
      }
      throw err;
    }
  }

  async remove(
    ticketId: number,
    commentId: number,
    performedBy: number,
  ): Promise<void> {
    const comment = await this.getCommentForTicketOrThrow(ticketId, commentId);
    await this.commentsRepository.remove(comment);

    await this.auditLogService.log({
      action: AuditAction.DELETE,
      entityType: AuditEntityType.COMMENT,
      entityId: commentId,
      performedBy,
    });
  }

  async findMentionsForUser(
    userId: number,
    page = 1,
    pageSize = 20,
  ): Promise<{ data: CommentResponse[]; total: number; page: number }> {
    await this.usersService.findOne(userId);

    const total = await this.commentsRepository
      .createQueryBuilder('comment')
      .innerJoin('comment.mentions', 'mention', 'mention.userId = :userId', {
        userId,
      })
      .getCount();

    const comments = await this.commentsRepository
      .createQueryBuilder('comment')
      .innerJoin('comment.mentions', 'mention', 'mention.userId = :userId', {
        userId,
      })
      .leftJoinAndSelect('comment.mentions', 'allMentions')
      .leftJoinAndSelect('allMentions.user', 'mentionedUser')
      .orderBy('comment.createdAt', 'DESC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getMany();

    return {
      data: comments.map(toCommentResponse),
      total,
      page,
    };
  }

  private async syncMentions(
    commentId: number,
    content: string,
  ): Promise<void> {
    const usernames = extractMentionUsernames(content);
    await this.mentionsRepository.delete({ commentId });

    if (usernames.length === 0) {
      return;
    }

    const users = await this.usersService.findByUsernames(usernames);
    if (users.length === 0) {
      return;
    }

    const mentions = users.map((user) =>
      this.mentionsRepository.create({ commentId, userId: user.id }),
    );
    await this.mentionsRepository.save(mentions);
  }

  private async loadCommentResponse(
    commentId: number,
  ): Promise<CommentResponse> {
    const comment = await this.commentsRepository.findOne({
      where: { id: commentId },
      relations: { mentions: { user: true } },
    });
    if (!comment) {
      throw new NotFoundException(`Comment with id ${commentId} not found`);
    }
    return toCommentResponse(comment);
  }

  private async getCommentForTicketOrThrow(
    ticketId: number,
    commentId: number,
  ): Promise<Comment> {
    const comment = await this.commentsRepository.findOne({
      where: { id: commentId, ticketId },
      relations: { mentions: { user: true } },
    });
    if (!comment) {
      throw new NotFoundException(
        `Comment with id ${commentId} not found on ticket ${ticketId}`,
      );
    }
    return comment;
  }

  private async ensureTicketExists(ticketId: number): Promise<void> {
    await this.ticketsService.findOne(ticketId);
  }
}
