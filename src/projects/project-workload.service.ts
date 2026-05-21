import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from '../users/entities/user.entity';
import { Ticket, TicketStatus } from '../tickets/entities/ticket.entity';
import { Project } from './entities/project.entity';

export interface WorkloadEntry {
  userId: number;
  username: string;
  openTicketCount: number;
}

@Injectable()
export class ProjectWorkloadService {
  constructor(
    @InjectRepository(Project)
    private readonly projectsRepository: Repository<Project>,
    @InjectRepository(Ticket)
    private readonly ticketsRepository: Repository<Ticket>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async getProjectWorkload(projectId: number): Promise<WorkloadEntry[]> {
    const project = await this.projectsRepository.findOne({
      where: { id: projectId },
    });
    if (!project) {
      throw new NotFoundException(`Project with id ${projectId} not found`);
    }

    const developers = await this.findAllDevelopers();
    if (developers.length === 0) {
      return [];
    }

    const counts = await this.ticketsRepository
      .createQueryBuilder('ticket')
      .select('ticket.assigneeId', 'userId')
      .addSelect('COUNT(*)', 'count')
      .where('ticket.projectId = :projectId', { projectId })
      .andWhere('ticket.status != :done', { done: TicketStatus.DONE })
      .andWhere('ticket.assigneeId IS NOT NULL')
      .groupBy('ticket.assigneeId')
      .getRawMany<{ userId: string; count: string }>();

    const countMap = new Map<number, number>();
    for (const row of counts) {
      countMap.set(parseInt(row.userId, 10), parseInt(row.count, 10));
    }

    return developers
      .map((developer) => ({
        userId: developer.id,
        username: developer.username,
        openTicketCount: countMap.get(developer.id) ?? 0,
      }))
      .sort((a, b) => {
        if (a.openTicketCount !== b.openTicketCount) {
          return a.openTicketCount - b.openTicketCount;
        }
        return a.userId - b.userId;
      });
  }

  async pickAutoAssignee(projectId: number): Promise<number | null> {
    const workload = await this.getProjectWorkload(projectId);
    if (workload.length === 0) {
      return null;
    }
    return workload[0].userId;
  }

  private async findAllDevelopers(): Promise<User[]> {
    return this.usersRepository.find({
      where: { role: UserRole.DEVELOPER },
      order: { id: 'ASC' },
    });
  }
}
