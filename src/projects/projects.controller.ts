import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { UserRole } from '../users/entities/user.entity';
import { PublicUser } from '../users/user.mapper';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { ProjectWorkloadService } from './project-workload.service';
import { ProjectsService } from './projects.service';

@Controller('projects')
export class ProjectsController {
  constructor(
    private readonly projectsService: ProjectsService,
    private readonly workloadService: ProjectWorkloadService,
  ) {}

  @Get()
  findAll() {
    return this.projectsService.findAll();
  }

  @Roles(UserRole.ADMIN)
  @Get('deleted')
  findDeleted() {
    return this.projectsService.findDeleted();
  }

  @Get(':projectId/workload')
  getWorkload(@Param('projectId', ParseIntPipe) projectId: number) {
    return this.workloadService.getProjectWorkload(projectId);
  }

  @Get(':projectId')
  findOne(@Param('projectId', ParseIntPipe) projectId: number) {
    return this.projectsService.findOne(projectId);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  create(@Body() dto: CreateProjectDto, @CurrentUser() user: PublicUser) {
    return this.projectsService.create(dto, user.id);
  }

  @Roles(UserRole.ADMIN)
  @Post(':projectId/restore')
  @HttpCode(HttpStatus.OK)
  restore(
    @Param('projectId', ParseIntPipe) projectId: number,
    @CurrentUser() user: PublicUser,
  ) {
    return this.projectsService.restore(projectId, user.id);
  }

  @Patch(':projectId')
  @HttpCode(HttpStatus.OK)
  update(
    @Param('projectId', ParseIntPipe) projectId: number,
    @Body() dto: UpdateProjectDto,
    @CurrentUser() user: PublicUser,
  ) {
    return this.projectsService.update(projectId, dto, user.id);
  }

  @Delete(':projectId')
  @HttpCode(HttpStatus.OK)
  async remove(
    @Param('projectId', ParseIntPipe) projectId: number,
    @CurrentUser() user: PublicUser,
  ): Promise<void> {
    await this.projectsService.remove(projectId, user.id);
  }
}
