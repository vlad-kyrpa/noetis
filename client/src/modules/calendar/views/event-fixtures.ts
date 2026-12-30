import type { CalendarEvent } from '../types';

/** A one-time, one-hour event; tests override what their case is about. */
export const createCalendarEvent = (overrides: Partial<CalendarEvent> = {}): CalendarEvent => ({
  createdAt: '2026-10-01T08:00:00.000Z',
  description: null,
  endsAt: '2026-11-04T10:00:00.000Z',
  id: 'event-1',
  repeat: null,
  startsAt: '2026-11-04T09:00:00.000Z',
  tags: [],
  title: 'Standup',
  updatedAt: '2026-10-01T08:00:00.000Z',
  userId: 'user-1',
  ...overrides,
});
