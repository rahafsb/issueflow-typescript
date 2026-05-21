import { BadRequestException } from '@nestjs/common';
import { TicketStatus } from './entities/ticket.entity';

const STATUS_ORDER: TicketStatus[] = [
  TicketStatus.TODO,
  TicketStatus.IN_PROGRESS,
  TicketStatus.IN_REVIEW,
  TicketStatus.DONE,
];

export function assertTicketCanBeUpdated(currentStatus: TicketStatus): void {
  if (currentStatus === TicketStatus.DONE) {
    throw new BadRequestException('Tickets with status DONE cannot be updated');
  }
}

export function assertForwardStatusTransition(
  currentStatus: TicketStatus,
  nextStatus: TicketStatus,
): void {
  if (currentStatus === nextStatus) {
    return;
  }

  const currentIndex = STATUS_ORDER.indexOf(currentStatus);
  const nextIndex = STATUS_ORDER.indexOf(nextStatus);

  if (nextIndex <= currentIndex) {
    throw new BadRequestException(
      `Invalid status transition from ${currentStatus} to ${nextStatus}. ` +
        'Status may only move forward: TODO -> IN_PROGRESS -> IN_REVIEW -> DONE',
    );
  }
}
