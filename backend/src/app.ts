import express from "express";
import { corsMiddleware } from "./middleware/cors";
import healthRouter from "./routes/health";
import adminRouter from "./routes/admin";

const app = express();

app.use(corsMiddleware);
app.use(express.json({ limit: "10mb" }));

app.use("/", healthRouter);
app.use("/api/admin", adminRouter);

export default app;
