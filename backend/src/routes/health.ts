import { Router, Request, Response } from "express";
import { checkDbConnection } from "../db/pool";

const router = Router();

router.get("/health", async (_req: Request, res: Response) => {
  const dbOk = await checkDbConnection();

  if (!dbOk) {
    res.status(503).json({
      status: "error",
      db: "disconnected",
    });
    return;
  }

  res.status(200).json({
    status: "ok",
    db: "connected",
  });
});

export default router;
