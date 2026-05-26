import { Router } from "express";
import nonceRouter from "./nonce";
import posterRouter from "./poster";
import dramasRouter from "./dramas";

const router = Router();

router.use(nonceRouter);
router.use(posterRouter);
router.use(dramasRouter);

export default router;
