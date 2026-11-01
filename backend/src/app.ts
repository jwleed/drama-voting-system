import express, { Request, Response } from "express";
import { corsMiddleware } from "./middleware/cors";
import healthRouter from "./routes/health";
import adminRouter from "./routes/admin";
import dramasRouter from "./routes/dramas";
import ottRouter from "./routes/ott";
import { getContract, catchUpEvents } from "./services/listener";

const app = express();

app.use(corsMiddleware);
app.use(express.json({ limit: "10mb" }));

app.use("/", healthRouter);
app.use("/api/admin", adminRouter);
// /api/dramas/rankings must be registered before /api/dramas/:id — both live in dramasRouter
app.use("/api/dramas", dramasRouter);
app.use("/api/ott", ottRouter);

// 별점 제출 후 프론트에서 호출 — 누락 이벤트를 즉시 캐치업
app.post("/api/sync", async (_req: Request, res: Response) => {
  const contract = getContract();
  if (!contract) {
    res.json({ ok: false, reason: "listener not ready" });
    return;
  }
  catchUpEvents(contract).catch(() => {});
  res.json({ ok: true });
});

export default app;
