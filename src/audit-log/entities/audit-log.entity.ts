import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum AuditAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  AUTO_ASSIGN = 'AUTO_ASSIGN',
}

export enum AuditEntityType {
  USER = 'USER',
  PROJECT = 'PROJECT',
  TICKET = 'TICKET',
  COMMENT = 'COMMENT',
}

export enum AuditActor {
  USER = 'USER',
  SYSTEM = 'SYSTEM',
}

@Entity('audit_logs')
export class AuditLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    type: 'enum',
    enum: AuditAction,
    enumName: 'audit_logs_action_enum',
  })
  action: AuditAction;

  @Column({
    name: 'entity_type',
    type: 'enum',
    enum: AuditEntityType,
    enumName: 'audit_logs_entity_type_enum',
  })
  entityType: AuditEntityType;

  @Column({ name: 'entity_id' })
  entityId: number;

  @Column({ name: 'performed_by', nullable: true })
  performedBy: number | null;

  @Column({
    type: 'enum',
    enum: AuditActor,
    enumName: 'audit_logs_actor_enum',
  })
  actor: AuditActor;

  @CreateDateColumn({ name: 'timestamp', type: 'timestamptz' })
  timestamp: Date;
}
