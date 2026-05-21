import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Ticket } from './ticket.entity';

@Entity('ticket_dependencies')
@Unique(['ticketId', 'blockerTicketId'])
export class TicketDependency {
  @PrimaryGeneratedColumn()
  id: number;

  /** Ticket that is blocked. */
  @Column({ name: 'ticket_id' })
  ticketId: number;

  @ManyToOne(() => Ticket, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ticket_id' })
  ticket: Ticket;

  /** Ticket that blocks completion of ticketId. */
  @Column({ name: 'blocker_ticket_id' })
  blockerTicketId: number;

  @ManyToOne(() => Ticket, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'blocker_ticket_id' })
  blockerTicket: Ticket;
}
