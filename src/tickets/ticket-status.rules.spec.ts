import { BadRequestException } from '@nestjs/common';
import { TicketStatus } from './entities/ticket.entity';
import {
  assertForwardStatusTransition,
  assertTicketCanBeUpdated,
} from './ticket-status.rules';

describe('Ticket status rules', () => {
  describe('assertTicketCanBeUpdated', () => {
    it('rejects updates when status is DONE', () => {
      expect(() => assertTicketCanBeUpdated(TicketStatus.DONE)).toThrow(
        BadRequestException,
      );
      expect(() => assertTicketCanBeUpdated(TicketStatus.DONE)).toThrow(
        'Tickets with status DONE cannot be updated',
      );
    });

    it('allows updates when status is not DONE', () => {
      expect(() =>
        assertTicketCanBeUpdated(TicketStatus.IN_PROGRESS),
      ).not.toThrow();
    });
  });

  describe('assertForwardStatusTransition', () => {
    it('rejects backward transitions', () => {
      expect(() =>
        assertForwardStatusTransition(
          TicketStatus.IN_REVIEW,
          TicketStatus.IN_PROGRESS,
        ),
      ).toThrow(BadRequestException);
      expect(() =>
        assertForwardStatusTransition(
          TicketStatus.IN_REVIEW,
          TicketStatus.IN_PROGRESS,
        ),
      ).toThrow(/Status may only move forward/);
    });

    it('allows forward transitions', () => {
      expect(() =>
        assertForwardStatusTransition(
          TicketStatus.TODO,
          TicketStatus.IN_PROGRESS,
        ),
      ).not.toThrow();
      expect(() =>
        assertForwardStatusTransition(
          TicketStatus.IN_PROGRESS,
          TicketStatus.IN_REVIEW,
        ),
      ).not.toThrow();
      expect(() =>
        assertForwardStatusTransition(
          TicketStatus.IN_REVIEW,
          TicketStatus.DONE,
        ),
      ).not.toThrow();
    });

    it('allows staying on the same status', () => {
      expect(() =>
        assertForwardStatusTransition(TicketStatus.TODO, TicketStatus.TODO),
      ).not.toThrow();
    });
  });
});
