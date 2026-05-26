import express from "express";
import { corsMiddleware } from "./middleware/cors";
import healthRouter from "./routes/health";

const app = express();

app.use(corsMiddleware);
app.use(express.json({ limit: "10mb" }));

app.use("/", healthRouter);

export default app;
