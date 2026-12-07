import type { NextFunction, Request, Response } from "express";
import { addDevLog } from "../admin/admin.service.js";

/**
 * 1) À enregistrer AVANT toutes les routes.
 *    Journalise toute réponse dont le status est >= 400
 *    (erreurs levées via next(err) ET réponses directes res.status(404).json(...)).
 */
export function devLogMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  res.on("finish", () => {
    if (res.statusCode < 400) return;

    const err = res.locals.devError as
      | (Error & { message?: string })
      | undefined;

    void addDevLog({
      statusCode: res.statusCode,
      method: req.method,
      // On retire la query string pour ne pas stocker de tokens/données sensibles
      path: req.originalUrl.split("?")[0],
      message: err?.message ?? res.statusMessage ?? "Erreur",
      stack: err?.stack,
    });
  });

  next();
}

/**
 * 2) À enregistrer APRÈS toutes les routes et AVANT le error handler existant.
 *    Garde l'erreur pour enrichir le log (message + stack), puis passe la main.
 */
export function devErrorCollector(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  res.locals.devError = err instanceof Error ? err : new Error(String(err));
  next(err);
}