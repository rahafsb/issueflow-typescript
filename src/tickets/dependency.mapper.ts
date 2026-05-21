export interface BlockerTicketResponse {
  id: number;
  title: string;
  status: string;
}

export function toBlockerTicketResponse(ticket: {
  id: number;
  title: string;
  status: string;
}): BlockerTicketResponse {
  return {
    id: ticket.id,
    title: ticket.title,
    status: ticket.status,
  };
}
