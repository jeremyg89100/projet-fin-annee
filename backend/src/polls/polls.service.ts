import { AppError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import type {
  CreatePollInput,
  FormattedPoll,
  FormattedPollOption,
  PollWithDetails,
  UpdatePollDurationInput,
} from "../schemas/poll.schema.js";

const ALLOWED_VOTER_ROLES = new Set(["USER", "EDITOR", "ADMIN"]);

function buildPollInclude(userId: string) {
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

//Ferme automatiquement en base tous les sondages dont closesAt est dépassé
async function syncExpiredPolls(pollId?: string): Promise<void> {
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

function formatPoll(poll: PollWithDetails): FormattedPoll {
  const nowMs = Date.now();
  const isExpired = poll.closesAt !== null && poll.closesAt.getTime() <= nowMs;

  let effectiveStatus: "OPEN" | "CLOSED" = "OPEN";
  if (poll.status === "CLOSED" || isExpired) {
    effectiveStatus = "CLOSED";
  }

  let remainingMs: number | null = null;
  if (effectiveStatus === "OPEN" && poll.closesAt !== null) {
    remainingMs = Math.max(0, poll.closesAt.getTime() - nowMs);
  }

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

export async function createPoll(
  adminUserId: string,
  input: CreatePollInput,
): Promise<FormattedPoll> {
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
    include: buildPollInclude(adminUserId),
  });

  return formatPoll(created);
}

export async function listPolls(
  userId: string,
  since?: Date,
): Promise<FormattedPoll[]> {
  await syncExpiredPolls();

  const polls = await prisma.poll.findMany({
    where: since ? { createdAt: { gt: since } } : undefined,
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: buildPollInclude(userId),
  });

  return polls.map((poll) => formatPoll(poll));
}

export async function getPollById(
  userId: string,
  pollId: string,
): Promise<FormattedPoll> {
  await syncExpiredPolls(pollId);

  const poll = await prisma.poll.findUnique({
    where: { id: pollId },
    include: buildPollInclude(userId),
  });

  if (!poll) {
    throw new AppError(404, "Sondage introuvable.", "POLL_NOT_FOUND");
  }

  return formatPoll(poll);
}

export async function voteOnPoll(
  userId: string,
  pollId: string,
  optionId: string,
): Promise<FormattedPoll> {
  await syncExpiredPolls(pollId);

  return prisma.$transaction(async (tx) => {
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
      throw new AppError(
        403,
        "Votre compte n'est pas autorisé à voter.",
        "USER_NOT_ALLOWED_TO_VOTE",
      );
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
      throw new AppError(404, "Sondage introuvable.", "POLL_NOT_FOUND");
    }

    const isExpired =
      poll.closesAt !== null && poll.closesAt.getTime() <= Date.now();
    if (poll.status === "CLOSED" || isExpired) {
      throw new AppError(409, "Ce sondage est clôturé.", "POLL_IS_CLOSED");
    }

    const optionBelongsToPoll = poll.options.some((opt) => opt.id === optionId);
    if (!optionBelongsToPoll) {
      throw new AppError(
        400,
        "Option de vote invalide pour ce sondage.",
        "INVALID_POLL_OPTION",
      );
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
      include: buildPollInclude(userId),
    });

    return formatPoll(updatedPoll);
  });
}

export async function updatePollDuration(
  adminUserId: string,
  pollId: string,
  input: UpdatePollDurationInput,
): Promise<FormattedPoll> {
  const existing = await prisma.poll.findUnique({
    where: { id: pollId },
    select: { id: true, status: true, closesAt: true },
  });

  if (!existing) {
    throw new AppError(404, "Sondage introuvable.", "POLL_NOT_FOUND");
  }

  let nextClosesAt: Date | null;

  if (input.closesAt !== undefined) {
    nextClosesAt = input.closesAt;
  } else {
    const nowMs = Date.now();
    let baseTime = nowMs;
    if (existing.closesAt && existing.closesAt.getTime() > nowMs) {
      baseTime = existing.closesAt.getTime();
    }
    const addMinutes = input.addMinutes ?? 0;
    nextClosesAt = new Date(baseTime + addMinutes * 60_000);
  }

  if (nextClosesAt !== null && nextClosesAt.getTime() <= Date.now()) {
    throw new AppError(
      400,
      "La date de fin doit être dans le futur.",
      "CLOSES_AT_MUST_BE_IN_FUTURE",
    );
  }

  const updated = await prisma.poll.update({
    where: { id: pollId },
    data: {
      closesAt: nextClosesAt,
      // Si un admin rallonge la durée d'un vote fermé, on le réouvre automatiquement
      status: "OPEN",
    },
    include: buildPollInclude(adminUserId),
  });

  return formatPoll(updated);
}

export async function closePoll(
  adminUserId: string,
  pollId: string,
): Promise<FormattedPoll> {
  const existing = await prisma.poll.findUnique({
    where: { id: pollId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError(404, "Sondage introuvable.", "POLL_NOT_FOUND");
  }

  const updated = await prisma.poll.update({
    where: { id: pollId },
    data: {
      status: "CLOSED",
      closesAt: new Date(),
    },
    include: buildPollInclude(adminUserId),
  });

  return formatPoll(updated);
}
