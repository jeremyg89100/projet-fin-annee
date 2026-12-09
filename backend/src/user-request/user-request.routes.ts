import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import { publicFormLimiter } from "../middlewares/rate-limite.middleware.js";
import {
  createUserRequestController,
  deleteUserRequestController,
  getUserRequestsController,
} from "./user-request.controller.js";

const userRequestRouter = Router();

userRequestRouter.post("/", publicFormLimiter, createUserRequestController);

userRequestRouter.use(authMiddleware);

userRequestRouter.get("/", requireAdmin, getUserRequestsController);
userRequestRouter.delete("/:id", requireAdmin, deleteUserRequestController);

export default userRequestRouter;
