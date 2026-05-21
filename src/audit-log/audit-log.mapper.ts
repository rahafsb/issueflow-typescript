import { AuditLog } from './entities/audit-log.entity';

export interface AuditLogResponse {
  id: number;
  action: string;
  entityType: string;
  entityId: number;
  performedBy: number | null;
  actor: string;
  timestamp: string;
}

export function toAuditLogResponse(log: AuditLog): AuditLogResponse {
  return {
    id: log.id,
    action: log.action,
    entityType: log.entityType,
    entityId: log.entityId,
    performedBy: log.performedBy,
    actor: log.actor,
    timestamp: log.timestamp.toISOString(),
  };
}
