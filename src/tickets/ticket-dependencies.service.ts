import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AddDependencyDto } from './dto/add-dependency.dto';
import {
  BlockerTicketResponse,
  toBlockerTicketResponse,
} from './dependency.mapper';
import { TicketDependency } from './entities/ticket-dependency.entity';
import { Ticket, TicketStatus } from './entities/ticket.entity';

@Injectable()
export class TicketDependenciesService {
  constructor(
    @InjectRepository(TicketDependency)
    private readonly dependenciesRepository: Repository<TicketDependency>,
    @InjectRepository(Ticket)
    private readonly ticketsRepository: Repository<Ticket>,
  ) {}

  async listBlockers(ticketId: number): Promise<BlockerTicketResponse[]> {
    await this.getTicketOrThrow(ticketId);

    const dependencies = await this.dependenciesRepository.find({
      where: { ticketId },
      relations: { blockerTicket: true },
      order: { id: 'ASC' },
    });

    return dependencies
      .filter((dep) => dep.blockerTicket != null)
      .map((dep) => toBlockerTicketResponse(dep.blockerTicket));
  }

  async addDependency(ticketId: number, dto: AddDependencyDto): Promise<void> {
    const blockerTicketId = dto.blockedBy;

    if (ticketId === blockerTicketId) {
      throw new BadRequestException('A ticket cannot block itself');
    }

    const ticket = await this.getTicketOrThrow(ticketId);
    const blocker = await this.getTicketOrThrow(blockerTicketId);

    if (ticket.projectId !== blocker.projectId) {
      throw new BadRequestException(
        'Both tickets must belong to the same project',
      );
    }

    const wouldCycle = await this.wouldCreateCycle(ticketId, blockerTicketId);
    if (wouldCycle) {
      throw new BadRequestException(
        'Adding this dependency would create a circular blocking chain',
      );
    }

    const existing = await this.dependenciesRepository.findOne({
      where: { ticketId, blockerTicketId },
    });
    if (existing) {
      throw new BadRequestException('This dependency already exists');
    }

    const dependency = this.dependenciesRepository.create({
      ticketId,
      blockerTicketId,
    });
    await this.dependenciesRepository.save(dependency);
  }

  async removeDependency(
    ticketId: number,
    blockerTicketId: number,
  ): Promise<void> {
    await this.getTicketOrThrow(ticketId);

    const result = await this.dependenciesRepository.delete({
      ticketId,
      blockerTicketId,
    });
    if (result.affected === 0) {
      throw new NotFoundException(
        `Dependency on blocker ticket ${blockerTicketId} not found for ticket ${ticketId}`,
      );
    }
  }

  async assertCanTransitionToDone(ticketId: number): Promise<void> {
    const unresolvedBlockers = await this.dependenciesRepository
      .createQueryBuilder('dep')
      .innerJoin('dep.blockerTicket', 'blocker')
      .where('dep.ticketId = :ticketId', { ticketId })
      .andWhere('blocker.status != :done', { done: TicketStatus.DONE })
      .getCount();

    if (unresolvedBlockers > 0) {
      throw new BadRequestException(
        'Cannot mark ticket as DONE while it is blocked by unresolved tickets. ' +
          'All blocking tickets must reach DONE status first.',
      );
    }
  }

  private async wouldCreateCycle(
    ticketId: number,
    blockerTicketId: number,
  ): Promise<boolean> {
    const visited = new Set<number>();
    const stack = [blockerTicketId];

    while (stack.length > 0) {
      const current = stack.pop()!;
      if (current === ticketId) {
        return true;
      }
      if (visited.has(current)) {
        continue;
      }
      visited.add(current);

      const blockers = await this.dependenciesRepository.find({
        where: { ticketId: current },
        select: ['blockerTicketId'],
      });
      for (const dep of blockers) {
        stack.push(dep.blockerTicketId);
      }
    }

    return false;
  }

  private async getTicketOrThrow(id: number): Promise<Ticket> {
    const ticket = await this.ticketsRepository.findOne({ where: { id } });
    if (!ticket) {
      throw new NotFoundException(`Ticket with id ${id} not found`);
    }
    return ticket;
  }
}
