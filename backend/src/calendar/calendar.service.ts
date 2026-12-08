import { prisma } from "../lib/prisma.js";
import { logColonyEvent } from "../logs/publicLog.service.js";

export type CalendarCategoryInput =
  | "SUPPLY"
  | "MAINTENANCE"
  | "CURFEW"
  | "OTHER";
export type ShiftPeriodInput = "MORNING" | "EVENING";

export class CalendarServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function getCurrentMonthRange(): { start: string; end: string } {
  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return {
    start: formatLocalDate(firstDay),
    end: formatLocalDate(lastDay),
  };
}

export async function createCalendarEvent(input: {
  date: string;
  type: CalendarCategoryInput;
  title: string;
  description?: string;
}) {
  const eventDate = new Date(`${input.date}T00:00:00.000Z`);

  const created = await prisma.bunkerEvent.create({
    data: {
      title: input.title,
      description: input.description ?? null,
      eventDate,
      category: input.type,
    },
    select: {
      id: true,
      eventDate: true,
      title: true,
      category: true,
      description: true,
      pressureLevel: true,
      createdAt: true,
    },
  });

  void logColonyEvent({
    title: created.title,
    type: created.category,
    date: created.eventDate.toISOString().slice(0, 10),
  });

  return {
    id: created.id,
    date: created.eventDate.toISOString().slice(0, 10),
    title: created.title,
    type: created.category,
    description: created.description,
    pressureLevel: created.pressureLevel,
    createdAt: created.createdAt,
  };
}

export async function createShiftNote(input: {
  userId: string;
  date: string;
  shiftPeriod: ShiftPeriodInput;
  content: string;
}) {
  const noteDate = new Date(`${input.date}T00:00:00.000Z`);

  const note = await prisma.shiftNote.upsert({
    where: {
      userId_date_period: {
        userId: input.userId,
        date: noteDate,
        period: input.shiftPeriod,
      },
    },
    update: {
      content: input.content,
    },
    create: {
      userId: input.userId,
      date: noteDate,
      period: input.shiftPeriod,
      content: input.content,
    },
    select: {
      id: true,
      userId: true,
      date: true,
      period: true,
      content: true,
      createdAt: true,
    },
  });

  return {
    id: note.id,
    userId: note.userId,
    date: note.date.toISOString().slice(0, 10),
    shiftPeriod: note.period,
    content: note.content,
    createdAt: note.createdAt,
  };
}

export async function getCalendarRange(start: string, end: string) {
  const startDate = new Date(`${start}T00:00:00.000Z`);
  const endDate = new Date(`${end}T23:59:59.999Z`);

  const [events, notes] = await Promise.all([
    prisma.bunkerEvent.findMany({
      where: {
        eventDate: { gte: startDate, lte: endDate },
      },
      orderBy: { eventDate: "asc" },
      select: {
        id: true,
        eventDate: true,
        title: true,
        category: true,
        description: true,
        pressureLevel: true,
      },
    }),
    prisma.shiftNote.findMany({
      where: {
        date: { gte: startDate, lte: endDate },
      },
      orderBy: { date: "asc" },
      select: {
        id: true,
        userId: true,
        date: true,
        period: true,
        content: true,
        createdAt: true,
      },
    }),
  ]);

  return {
    start,
    end,
    calendarEvents: events.map((ev) => ({
      id: ev.id,
      date: ev.eventDate.toISOString().slice(0, 10),
      title: ev.title,
      type: ev.category,
      description: ev.description,
      pressureLevel: ev.pressureLevel,
    })),
    shiftNotes: notes.map((note) => ({
      id: note.id,
      userId: note.userId,
      date: note.date.toISOString().slice(0, 10),
      shiftPeriod: note.period,
      content: note.content,
      createdAt: note.createdAt,
    })),
  };
}
