import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';
import { AuditLogService } from '../audit-log/audit-log.service';
import {
  AuditAction,
  AuditEntityType,
} from '../audit-log/entities/audit-log.entity';
import { UsersService } from '../users/users.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { Project } from './entities/project.entity';
import { ProjectResponse, toProjectResponse } from './project.mapper';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private readonly projectsRepository: Repository<Project>,
    private readonly usersService: UsersService,
    private readonly auditLogService: AuditLogService,
  ) {}

  async findAll(): Promise<ProjectResponse[]> {
    const projects = await this.projectsRepository.find({
      order: { id: 'ASC' },
    });
    return projects.map(toProjectResponse);
  }

  async findDeleted(): Promise<ProjectResponse[]> {
    const projects = await this.projectsRepository.find({
      where: { deletedAt: Not(IsNull()) },
      withDeleted: true,
      order: { id: 'ASC' },
    });
    return projects.map(toProjectResponse);
  }

  async findOne(id: number): Promise<ProjectResponse> {
    const project = await this.getProjectOrThrow(id);
    return toProjectResponse(project);
  }

  async create(
    dto: CreateProjectDto,
    performedBy: number,
  ): Promise<ProjectResponse> {
    await this.usersService.findOne(dto.ownerId);

    const project = this.projectsRepository.create({
      name: dto.name,
      description: dto.description,
      ownerId: dto.ownerId,
    });
    const saved = await this.projectsRepository.save(project);

    await this.auditLogService.log({
      action: AuditAction.CREATE,
      entityType: AuditEntityType.PROJECT,
      entityId: saved.id,
      performedBy,
    });

    return toProjectResponse(saved);
  }

  async update(
    id: number,
    dto: UpdateProjectDto,
    performedBy: number,
  ): Promise<ProjectResponse> {
    if (dto.name === undefined && dto.description === undefined) {
      throw new BadRequestException(
        'At least one of name or description must be provided',
      );
    }

    const project = await this.getProjectOrThrow(id);
    if (dto.name !== undefined) {
      project.name = dto.name;
    }
    if (dto.description !== undefined) {
      project.description = dto.description;
    }

    const saved = await this.projectsRepository.save(project);

    await this.auditLogService.log({
      action: AuditAction.UPDATE,
      entityType: AuditEntityType.PROJECT,
      entityId: saved.id,
      performedBy,
    });

    return toProjectResponse(saved);
  }

  async remove(id: number, performedBy: number): Promise<void> {
    const project = await this.getProjectOrThrow(id);
    await this.projectsRepository.softRemove(project);

    await this.auditLogService.log({
      action: AuditAction.DELETE,
      entityType: AuditEntityType.PROJECT,
      entityId: id,
      performedBy,
    });
  }

  async restore(id: number, performedBy: number): Promise<ProjectResponse> {
    const project = await this.projectsRepository.findOne({
      where: { id },
      withDeleted: true,
    });
    if (!project || project.deletedAt == null) {
      throw new NotFoundException(
        `Soft-deleted project with id ${id} not found`,
      );
    }

    await this.projectsRepository.recover(project);

    await this.auditLogService.log({
      action: AuditAction.UPDATE,
      entityType: AuditEntityType.PROJECT,
      entityId: id,
      performedBy,
    });

    return toProjectResponse(project);
  }

  async exists(id: number): Promise<boolean> {
    const count = await this.projectsRepository.count({ where: { id } });
    return count > 0;
  }

  private async getProjectOrThrow(id: number): Promise<Project> {
    const project = await this.projectsRepository.findOne({ where: { id } });
    if (!project) {
      throw new NotFoundException(`Project with id ${id} not found`);
    }
    return project;
  }
}
