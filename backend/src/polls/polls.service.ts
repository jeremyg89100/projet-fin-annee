import { prisma } from "../lib/prisma.js";
import type {
  CreatePollInput,
  UpdatePollDurationInput,
} from "../schemas/poll.schema.js";

const ALLOWED_VOTER_ROLES = new Set(["USER", "EDITOR", "ADMIN"]);

export class PollServiceError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "PollServiceError";
    this.status = status;
  }
}

export interface FormattedPollOption {
  id: string;
  label: string;
  votesCount: number;
}

export interface FormattedPoll {
  id: string;
  title: string;
  description: string | null;
  status: "OPEN" | "CLOSED";
  closesAt: string | null;
  remainingMs: number | null;
  createdAt: string;
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
  };
  totalVotes: number;
  hasVoted: boolean;
  myOptionId: string | null;
  options: FormattedPollOption[];
}

export class PollService {
  /**
   * Ferme automatiquement en base tous les sondages dont closesAt est dépassé.
   */
  private async syncExpiredPolls(pollId?: string) {
    const now = new Date();
    await prisma.poll.updateMany({
      where: {
        ...(pollId ? { id: pollId } : {}),
        status: "OPEN",
        closesAt: { lte: now },
      },
      data: { status: "CLOSED" },
    });
  }

  private formatPoll(poll: {
    id: string;
    title: string;
    description: string | null;
    status: "OPEN" | "CLOSED";
    closesAt: Date | null;
    createdAt: Date;
    createdBy: { id: string; firstName: string; lastName: string };
    options: {
      id: string;
      label: string;
      _count: { votes: number };
    }[];
    votes: { optionId: string }[];
  }): FormattedPoll {
    const nowMs = Date.now();
    const isExpired =
      poll.closesAt !== null && poll.closesAt.getTime() <= nowMs;
    const effectiveStatus: "OPEN" | "CLOSED" =
      poll.status === "CLOSED" || isExpired ? "CLOSED" : "OPEN";

    const remainingMs =
      effectiveStatus === "OPEN" && poll.closesAt !== null
        ? Math.max(0, poll.closesAt.getTime() - nowMs)
        : null;

    const options: FormattedPollOption[] = poll.options.map((opt) => ({
      id: opt.id,
      label: opt.label,
      votesCount: opt._count.votes,
    }));

    const totalVotes = options.reduce((sum, opt) => sum + opt.votesCount, 0);
    const myVote = poll.votes[0] ?? null;

    return {
      id: poll.id,
      title: poll.title,
      description: poll.description,
      status: effectiveStatus,
      closesAt: poll.closesAt ? poll.closesAt.toISOString() : null,
      remainingMs,
      createdAt: poll.createdAt.toISOString(),
      createdBy: poll.createdBy,
      totalVotes,
      hasVoted: myVote !== null,
      myOptionId: myVote ? myVote.optionId : null,
      options,
    };
  }

  private pollInclude(userId: string) {
    return {
      createdBy: {
        select: { id: true, firstName: true, lastName: true },
      },
      options: {
        select: {
          id: true,
          label: true,
          _count: { select: { votes: true } },
        },
      },
      votes: {
        where: { userId },
        select: { optionId: true },
        take: 1,
      },
    } as const;
  }

  async createPoll(adminUserId: string, input: CreatePollInput) {
    const created = await prisma.poll.create({
      data: {
        title: input.title,
        description: input.description ?? null,
        closesAt: input.closesAt ?? null,
        createdById: adminUserId,
        options: {
          create: input.options.map((label) => ({ label })),
        },
      },
      include: this.pollInclude(adminUserId),
    });

    return this.formatPoll(created);
  }

  async listPolls(userId: string, since?: Date) {
    await this.syncExpiredPolls();

    const polls = await prisma.poll.findMany({
      where: since ? { createdAt: { gt: since } } : undefined,
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      include: this.pollInclude(userId),
    });

    return polls.map((poll) => this.formatPoll(poll));
  }

  async getPollById(userId: string, pollId: string) {
    await this.syncExpiredPolls(pollId);

    const poll = await prisma.poll.findUnique({
      where: { id: pollId },
      include: this.pollInclude(userId),
    });

    if (!poll) {
      throw new PollServiceError("POLL_NOT_FOUND", 404);
    }

    return this.formatPoll(poll);
  }

  async vote(userId: string, pollId: string, optionId: string) {
    await this.syncExpiredPolls(pollId);

    return await prisma.$transaction(async (tx) => {
      const voter = await tx.user.findUnique({
        where: { id: userId },
        select: { role: true, isBanned: true, deletedAt: true },
      });

      if (
        !voter ||
        voter.isBanned ||
        voter.deletedAt !== null ||
        !ALLOWED_VOTER_ROLES.has(voter.role)
      ) {
        throw new PollServiceError("USER_NOT_ALLOWED_TO_VOTE", 403);
      }

      const poll = await tx.poll.findUnique({
        where: { id: pollId },
        select: {
          id: true,
          status: true,
          closesAt: true,
          options: { select: { id: true } },
        },
      });

      if (!poll) {
        throw new PollServiceError("POLL_NOT_FOUND", 404);
      }

      const isExpired =
        poll.closesAt !== null && poll.closesAt.getTime() <= Date.now();
      if (poll.status === "CLOSED" || isExpired) {
        throw new PollServiceError("POLL_IS_CLOSED", 409);
      }

      const optionBelongsToPoll = poll.options.some(
        (opt) => opt.id === optionId,
      );
      if (!optionBelongsToPoll) {
        throw new PollServiceError("INVALID_POLL_OPTION", 400);
      }

      await tx.pollVote.upsert({
        where: {
          pollId_userId: { pollId, userId },
        },
        create: {
          pollId,
          optionId,
          userId,
        },
        update: {
          optionId,
        },
      });

      const updatedPoll = await tx.poll.findUniqueOrThrow({
        where: { id: pollId },
        include: this.pollInclude(userId),
      });

      return this.formatPoll(updatedPoll);
    });
  }

  async updatePollDuration(
    adminUserId: string,
    pollId: string,
    input: UpdatePollDurationInput,
  ) {
    const existing = await prisma.poll.findUnique({
      where: { id: pollId },
      select: { id: true, status: true, closesAt: true },
    });

    if (!existing) {
      throw new PollServiceError("POLL_NOT_FOUND", 404);
    }

    let nextClosesAt: Date | null;

    if (input.closesAt !== undefined) {
      nextClosesAt = input.closesAt;
    } else {
      const baseTime =
        existing.closesAt && existing.closesAt.getTime() > Date.now()
          ? existing.closesAt.getTime()
          : Date.now();
      nextClosesAt = new Date(baseTime + input.addMinutes! * 60_000);
    }

    if (nextClosesAt !== null && nextClosesAt.getTime() <= Date.now()) {
      throw new PollServiceError("CLOSES_AT_MUST_BE_IN_FUTURE", 400);
    }

    const updated = await prisma.poll.update({
      where: { id: pollId },
      data: {
        closesAt: nextClosesAt,
        // Si un admin rallonge la durée d'un vote fermé, on le réouvre automatiquement
        status: "OPEN",
      },
      include: this.pollInclude(adminUserId),
    });

    return this.formatPoll(updated);
  }

  async closePoll(adminUserId: string, pollId: string) {
    const existing = await prisma.poll.findUnique({
      where: { id: pollId },
      select: { id: true },
    });

    if (!existing) {
      throw new PollServiceError("POLL_NOT_FOUND", 404);
    }

    const updated = await prisma.poll.update({
      where: { id: pollId },
      data: {
        status: "CLOSED",
        closesAt: new Date(),
      },
      include: this.pollInclude(adminUserId),
    });

    return this.formatPoll(updated);
  }
}
