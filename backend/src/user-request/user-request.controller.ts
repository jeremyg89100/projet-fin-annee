import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import {
  createUserRequestSchema,
  userRequestIdParamsSchema,
  userRequestQuerySchema,
} from "../schemas/user-request.schema.js";
import {
  createRequest,
  deleteRequest,
  getUserRequests,
} from "./user-request.service.js";

export async function createUserRequestController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const parsedInput = createUserRequestSchema.safeParse(request.body);

    if (!parsedInput.success) {
      const firstMessage =
        parsedInput.error.issues[0]?.message ??
        "Données de création de requête invalides";
      return response.status(400).json({
        error: firstMessage,
        details: z.treeifyError(parsedInput.error),
      });
    }

    const userRequest = await createRequest(parsedInput.data);
    return response.status(201).json(userRequest);
  } catch (error) {
    return next(error);
  }
}

export async function getUserRequestsController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const parsedRequest = userRequestQuerySchema.safeParse(request.query);

    if (!parsedRequest.success) {
      return response.status(400).json({
        error: "Paramètres de pagination invalides",
        details: z.treeifyError(parsedRequest.error),
      });
    }

    const userRequests = await getUserRequests(parsedRequest.data.page);
    return response.status(200).json(userRequests);
  } catch (error) {
    return next(error);
  }
}

export async function deleteUserRequestController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const parsedInput = userRequestIdParamsSchema.safeParse(request.params);

    if (!parsedInput.success) {
      return response.status(400).json({
        error: "Identifiant de requête invalide",
        details: z.treeifyError(parsedInput.error),
      });
    }

    await deleteRequest(parsedInput.data.id);
    return response.status(204).send();
  } catch (error) {
    return next(error);
  }
}
