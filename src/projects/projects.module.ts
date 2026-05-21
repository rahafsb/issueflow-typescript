import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLogModule } from '../audit-log/audit-log.module';
import { User } from '../users/entities/user.entity';
import { UsersModule } from '../users/users.module';
import { Ticket } from '../tickets/entities/ticket.entity';
import { Project } from './entities/project.entity';
import { ProjectWorkloadService } from './project-workload.service';
import { ProjectsController } from './projects.controller';
import { ProjectsService } from './projects.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Project, Ticket, User]),
    UsersModule,
    AuditLogModule,
  ],
  controllers: [ProjectsController],
  providers: [ProjectsService, ProjectWorkloadService],
  exports: [ProjectsService, ProjectWorkloadService, TypeOrmModule],
})
export class ProjectsModule {}
