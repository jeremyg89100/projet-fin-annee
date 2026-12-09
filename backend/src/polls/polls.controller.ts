import type { Request, Response, NextFunction } from "express";
import { PollService, PollServiceError } from "./polls.service.js";
import {
  createPollSchema,
  listPollsQuerySchema,
  pollParamsSchema,
  updatePollDurationSchema,
  votePollSchema,
} from "../schemas/poll.schema.js";
import { emitPollEvent } from "../socket/index.js";

const pollService = new PollService();

export class PollController {
  static async createPoll(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Jeton d'accès manquant" });
      }

      const parsed = createPollSchema.parse(req.body);
      const poll = await pollService.createPoll(userId, parsed);

      // Signal temps réel vers le frontend
      emitPollEvent("poll:created", {
        id: poll.id,
        title: poll.title,
        closesAt: poll.closesAt,
        createdAt: poll.createdAt,
      });

      return res.status(201).json({ poll });
    } catch (error) {
      if (error instanceof PollServiceError) {
        return res.status(error.status).json({ error: error.message });
      }
      next(error);
    }
  }

  static async listPolls(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Jeton d'accès manquant" });
      }

      const { since } = listPollsQuerySchema.parse(req.query);
      const polls = await pollService.listPolls(userId, since);

      return res.status(200).json({
        polls,
        serverTime: new Date().toISOString(),
      });
    } catch (error) {
      if (error instanceof PollServiceError) {
        return res.status(error.status).json({ error: error.message });
      }
      next(error);
    }
  }

  static async getPollDetails(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Jeton d'accès manquant" });
      }

      const { id } = pollParamsSchema.parse(req.params);
      const poll = await pollService.getPollById(userId, id);

      return res.status(200).json({ poll });
    } catch (error) {
      if (error instanceof PollServiceError) {
        return res.status(error.status).json({ error: error.message });
      }
      next(error);
    }
  }

  static async vote(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Jeton d'accès manquant" });
      }

      const { id } = pollParamsSchema.parse(req.params);
      const { optionId } = votePollSchema.parse(req.body);

      const poll = await pollService.vote(userId, id, optionId);

      emitPollEvent("poll:updated", {
        id: poll.id,
        totalVotes: poll.totalVotes,
        options: poll.options,
        status: poll.status,
      });

      return res.status(200).json({ poll });
    } catch (error) {
      if (error instanceof PollServiceError) {
        return res.status(error.status).json({ error: error.message });
      }
      next(error);
    }
  }

  static async updateDuration(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Jeton d'accès manquant" });
      }

      const { id } = pollParamsSchema.parse(req.params);
      const parsed = updatePollDurationSchema.parse(req.body);

      const poll = await pollService.updatePollDuration(userId, id, parsed);

      emitPollEvent("poll:updated", {
        id: poll.id,
        closesAt: poll.closesAt,
        remainingMs: poll.remainingMs,
        status: poll.status,
      });

      return res.status(200).json({ poll });
    } catch (error) {
      if (error instanceof PollServiceError) {
        return res.status(error.status).json({ error: error.message });
      }
      next(error);
    }
  }

  static async closePoll(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        return res.status(401).json({ error: "Jeton d'accès manquant" });
      }

      const { id } = pollParamsSchema.parse(req.params);
      const poll = await pollService.closePoll(userId, id);

      emitPollEvent("poll:closed", {
        id: poll.id,
        status: poll.status,
        closesAt: poll.closesAt,
      });

      return res.status(200).json({ poll });
    } catch (error) {
      if (error instanceof PollServiceError) {
        return res.status(error.status).json({ error: error.message });
      }
      next(error);
    }
  }
}
