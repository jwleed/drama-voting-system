import express from "express";
import { corsMiddleware } from "./middleware/cors";
import healthRouter from "./routes/health";
import adminRouter from "./routes/admin";
import dramasRouter from "./routes/dramas";
import ottRouter from "./routes/ott";

const app = express();

app.use(corsMiddleware);
app.use(express.json({ limit: "10mb" }));

app.use("/", healthRouter);
app.use("/api/admin", adminRouter);
// /api/dramas/rankings must be registered before /api/dramas/:id — both live in dramasRouter
app.use("/api/dramas", dramasRouter);
app.use("/api/ott", ottRouter);

export default app;
