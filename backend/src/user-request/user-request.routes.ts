import { Router } from "express";
import { userRequestController } from "./user-request.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import { publicFormLimiter } from "../middlewares/rate-limite.middleware.js";

const userRequestRouter = Router();

userRequestRouter.post(
  "/",
  publicFormLimiter,
  userRequestController.createRequest,
);

userRequestRouter.use(authMiddleware);

userRequestRouter.get("/", requireAdmin, userRequestController.getAll);

userRequestRouter.delete("/:id", requireAdmin, userRequestController.delete);

export default userRequestRouter;
