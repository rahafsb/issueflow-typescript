import { Controller, Get, Query } from '@nestjs/common';
import { AuditLogService } from './audit-log.service';
import { ListAuditLogsQueryDto } from './dto/list-audit-logs-query.dto';

@Controller('audit-logs')
export class AuditLogController {
  constructor(private readonly auditLogService: AuditLogService) {}

  @Get()
  findAll(@Query() query: ListAuditLogsQueryDto) {
    const filters: ListAuditLogsQueryDto = { ...query };
    if (filters.performedBy === undefined && filters.actorId !== undefined) {
      filters.performedBy = filters.actorId;
    }
    return this.auditLogService.findAll(filters);
  }
}
