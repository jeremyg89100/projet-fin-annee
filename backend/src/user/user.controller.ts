import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import {
  deleteAccountSchema,
  toggle2FaSchema,
  updatePasswordSchema,
  updateProfileSchema,
} from "../schemas/user.schema.js";
import {
  deleteUserAccount,
  getUserProfile,
  toggleUser2fa,
  updateUserPassword,
  updateUserProfile,
} from "./user.service.js";

export async function getProfileController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const userId = request.user?.userId;

    if (!userId) {
      return response.status(401).json({ error: "Authentification requise." });
    }

    const user = await getUserProfile(userId);
    return response.status(200).json(user);
  } catch (error) {
    return next(error);
  }
}

export async function updateProfileController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const userId = request.user?.userId;

    if (!userId) {
      return response.status(401).json({ error: "Authentification requise." });
    }

    const parsedInput = updateProfileSchema.safeParse(request.body);

    if (!parsedInput.success) {
      return response.status(400).json({
        error: "Données de modifications de profil invalides",
        details: z.treeifyError(parsedInput.error),
      });
    }

    const userUpdate = await updateUserProfile(userId, parsedInput.data);
    return response.status(200).json(userUpdate);
  } catch (error) {
    return next(error);
  }
}

export async function updatePasswordController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const userId = request.user?.userId;

    if (!userId) {
      return response.status(401).json({ error: "Authentification requise." });
    }

    const parsedInput = updatePasswordSchema.safeParse(request.body);

    if (!parsedInput.success) {
      return response.status(400).json({
        error: "Données de modifications de mot de passe invalides",
        details: z.treeifyError(parsedInput.error),
      });
    }

    const userUpdate = await updateUserPassword(userId, parsedInput.data);
    return response.status(200).json(userUpdate);
  } catch (error) {
    return next(error);
  }
}

export async function toggle2faController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const userId = request.user?.userId;

    if (!userId) {
      return response.status(401).json({ error: "Authentification requise." });
    }

    const parsedInput = toggle2FaSchema.safeParse(request.body);

    if (!parsedInput.success) {
      return response.status(400).json({
        error: "Mot de passe invalide",
        details: z.treeifyError(parsedInput.error),
      });
    }

    const userUpdate = await toggleUser2fa(userId, parsedInput.data);
    return response.status(200).json(userUpdate);
  } catch (error) {
    return next(error);
  }
}

export async function deleteAccountController(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    const userId = request.user?.userId;

    if (!userId) {
      return response.status(401).json({ error: "Authentification requise." });
    }

    const parsedInput = deleteAccountSchema.safeParse(request.body);

    if (!parsedInput.success) {
      return response.status(400).json({
        error: "Mot de passe invalide",
        details: z.treeifyError(parsedInput.error),
      });
    }

    const userRemove = await deleteUserAccount(userId, parsedInput.data);
    return response.status(200).json(userRemove);
  } catch (error) {
    return next(error);
  }
}
