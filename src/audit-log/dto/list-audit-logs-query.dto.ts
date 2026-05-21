import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional } from 'class-validator';
import {
  AuditAction,
  AuditActor,
  AuditEntityType,
} from '../entities/audit-log.entity';

export class ListAuditLogsQueryDto {
  @IsOptional()
  @IsEnum(AuditEntityType)
  entityType?: AuditEntityType;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  entityId?: number;

  @IsOptional()
  @IsEnum(AuditAction)
  action?: AuditAction;

  @IsOptional()
  @IsEnum(AuditActor)
  actor?: AuditActor;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  performedBy?: number;

  /** Alias for performedBy (e.g. ?actorId=1). */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  actorId?: number;
}
