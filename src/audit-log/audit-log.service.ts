import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ListAuditLogsQueryDto } from './dto/list-audit-logs-query.dto';
import {
  AuditAction,
  AuditActor,
  AuditEntityType,
  AuditLog,
} from './entities/audit-log.entity';
import { AuditLogResponse, toAuditLogResponse } from './audit-log.mapper';

export interface AuditLogParams {
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: number;
  performedBy?: number | null;
  actor?: AuditActor;
}

@Injectable()
export class AuditLogService {
  constructor(
    @InjectRepository(AuditLog)
    private readonly auditLogRepository: Repository<AuditLog>,
  ) {}

  async log(params: AuditLogParams): Promise<void> {
    const actor =
      params.actor ??
      (params.performedBy != null ? AuditActor.USER : AuditActor.SYSTEM);

    const entry = this.auditLogRepository.create({
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      performedBy: params.performedBy ?? null,
      actor,
    });
    await this.auditLogRepository.save(entry);
  }

  async findAll(query: ListAuditLogsQueryDto): Promise<AuditLogResponse[]> {
    const qb = this.auditLogRepository
      .createQueryBuilder('log')
      .orderBy('log.timestamp', 'DESC');

    if (query.entityType !== undefined) {
      qb.andWhere('log.entityType = :entityType', {
        entityType: query.entityType,
      });
    }
    if (query.entityId !== undefined) {
      qb.andWhere('log.entityId = :entityId', { entityId: query.entityId });
    }
    if (query.action !== undefined) {
      qb.andWhere('log.action = :action', { action: query.action });
    }
    if (query.actor !== undefined) {
      qb.andWhere('log.actor = :actor', { actor: query.actor });
    }
    if (query.performedBy !== undefined) {
      qb.andWhere('log.performedBy = :performedBy', {
        performedBy: query.performedBy,
      });
    }

    const logs = await qb.getMany();
    return logs.map(toAuditLogResponse);
  }
}
