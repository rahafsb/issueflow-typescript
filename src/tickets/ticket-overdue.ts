import { Ticket, TicketStatus } from './entities/ticket.entity';

export function computeIsOverdue(ticket: Ticket): boolean {
  if (ticket.isOverdueFlag) {
    return true;
  }
  const now = new Date();
  return (
    ticket.dueDate !== null &&
    ticket.dueDate < now &&
    ticket.status !== TicketStatus.DONE
  );
}
