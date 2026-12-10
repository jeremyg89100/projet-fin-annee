import type { NextFunction, Request, Response } from "express";
import { AppError } from "../lib/errors.js";
import {
  createPollSchema,
  listPollsQuerySchema,
  pollParamsSchema,
  updatePollDurationSchema,
  votePollSchema,
} from "../schemas/poll.schema.js";
import { emitPollEvent } from "../socket/index.js";
import {
  closePoll,
  createPoll,
  getPollById,
  listPolls,
  updatePollDuration,
  voteOnPoll,
} from "./polls.service.js";

function requireUserId(req: Request): string {
  const userId = req.user?.userId;
  if (!userId) {
    throw new AppError(401, "Jeton d'accès manquant.", "UNAUTHORIZED");
  }
  return userId;
}

export async function createPollController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = requireUserId(req);
    const parsed = createPollSchema.parse(req.body);
    const poll = await createPoll(userId, parsed);

    emitPollEvent("poll:created", {
      id: poll.id,
      title: poll.title,
      closesAt: poll.closesAt,
      createdAt: poll.createdAt,
    });

    return res.status(201).json({ poll });
  } catch (error) {
    return next(error);
  }
}

export async function listPollsController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = requireUserId(req);
    const { since } = listPollsQuerySchema.parse(req.query);
    const polls = await listPolls(userId, since);

    return res.status(200).json({
      polls,
      serverTime: new Date().toISOString(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getPollDetailsController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = requireUserId(req);
    const { id } = pollParamsSchema.parse(req.params);
    const poll = await getPollById(userId, id);

    return res.status(200).json({ poll });
  } catch (error) {
    return next(error);
  }
}

export async function votePollController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = requireUserId(req);
    const { id } = pollParamsSchema.parse(req.params);
    const { optionId } = votePollSchema.parse(req.body);
    const poll = await voteOnPoll(userId, id, optionId);

    emitPollEvent("poll:updated", {
      id: poll.id,
      totalVotes: poll.totalVotes,
      options: poll.options,
      status: poll.status,
    });

    return res.status(200).json({ poll });
  } catch (error) {
    return next(error);
  }
}

export async function updatePollDurationController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = requireUserId(req);
    const { id } = pollParamsSchema.parse(req.params);
    const parsed = updatePollDurationSchema.parse(req.body);
    const poll = await updatePollDuration(userId, id, parsed);

    emitPollEvent("poll:updated", {
      id: poll.id,
      closesAt: poll.closesAt,
      remainingMs: poll.remainingMs,
      status: poll.status,
    });

    return res.status(200).json({ poll });
  } catch (error) {
    return next(error);
  }
}

export async function closePollController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = requireUserId(req);
    const { id } = pollParamsSchema.parse(req.params);
    const poll = await closePoll(userId, id);

    emitPollEvent("poll:closed", {
      id: poll.id,
      status: poll.status,
      closesAt: poll.closesAt,
    });

    return res.status(200).json({ poll });
  } catch (error) {
    return next(error);
  }
}
