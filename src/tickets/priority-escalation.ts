import { TicketPriority } from './entities/ticket.entity';

const PRIORITY_ORDER: TicketPriority[] = [
  TicketPriority.LOW,
  TicketPriority.MEDIUM,
  TicketPriority.HIGH,
  TicketPriority.CRITICAL,
];

export function escalatePriority(
  current: TicketPriority,
): TicketPriority | null {
  const index = PRIORITY_ORDER.indexOf(current);
  if (index < 0 || index >= PRIORITY_ORDER.length - 1) {
    return null;
  }
  return PRIORITY_ORDER[index + 1];
}
