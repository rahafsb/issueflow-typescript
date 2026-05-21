import { Ticket } from './entities/ticket.entity';
import { computeIsOverdue } from './ticket-overdue';

export interface TicketResponse {
  id: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  type: string;
  projectId: number;
  assigneeId: number | null;
  dueDate: string | null;
  isOverdue: boolean;
  version: number;
}

export function toTicketResponse(ticket: Ticket): TicketResponse {
  return {
    id: ticket.id,
    title: ticket.title,
    description: ticket.description,
    status: ticket.status,
    priority: ticket.priority,
    type: ticket.type,
    projectId: ticket.projectId,
    assigneeId: ticket.assigneeId,
    dueDate: ticket.dueDate ? ticket.dueDate.toISOString() : null,
    isOverdue: computeIsOverdue(ticket),
    version: ticket.version,
  };
}
