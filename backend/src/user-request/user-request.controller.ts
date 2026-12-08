import { Request, Response, NextFunction } from "express";
import {
  createUserRequestSchema,
  userRequestIdParamsSchema,
  userRequestQuerySchema,
} from "../schemas/user-request.schema.js";
import z from "zod";
import { userRequestService } from "./user-request.service.js";

export class UserRequestController {
  createRequest = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ) => {
    try {
      const parsedInput = createUserRequestSchema.safeParse(request.body);

      if (!parsedInput.success) {
        return response.status(400).json({
          error: "Données de création de requête invalides",
          details: z.treeifyError(parsedInput.error),
        });
      }

      const userRequest = await userRequestService.createRequest(
        parsedInput.data,
      );

      return response.status(201).json(userRequest);
    } catch (error) {
      next(error);
    }
  };

  getAll = async (request: Request, response: Response, next: NextFunction) => {
    try {
      const parsedRequest = userRequestQuerySchema.safeParse(request.query);

      if (!parsedRequest.success) {
        return response.status(400).json({
          error: "Paramètres de pagination invalides",
          details: z.treeifyError(parsedRequest.error),
        });
      }

      const userRequests = await userRequestService.getUserRequests(
        parsedRequest.data.page,
      );

      return response.status(200).json(userRequests);
    } catch (error) {
      next(error);
    }
  };

  delete = async (request: Request, response: Response, next: NextFunction) => {
    try {
      const parsedInput = userRequestIdParamsSchema.safeParse(request.params);

      if (!parsedInput.success) {
        return response.status(400).json({
          error: "Identifiant de requête invalide",
          details: z.treeifyError(parsedInput.error),
        });
      }

      await userRequestService.deleteRequest(parsedInput.data.id);

      return response.status(204).send();
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "USER_REQUEST_NOT_FOUND"
      ) {
        return response.status(404).json({
          error: "Demande utilisateur introuvable",
        });
      }

      next(error);
    }
  };
}

export const userRequestController = new UserRequestController();
