import { Router } from "express";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import { listUsers } from "./users.controller.js";

const router = Router();

router.get('admin/users', requireAdmin, listUsers);

export default router;