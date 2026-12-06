import { Router } from "express";
import { getPublicLogsController } from "./publicLog.controller.js";

const publicLogRouter = Router();

publicLogRouter.get("/", getPublicLogsController);

export default publicLogRouter;
