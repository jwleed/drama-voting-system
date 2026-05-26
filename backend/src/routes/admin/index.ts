import { Router } from "express";
import nonceRouter from "./nonce";
import posterRouter from "./poster";
import dramasRouter from "./dramas";
import reconcileRouter from "./reconcile";

const router = Router();

router.use(nonceRouter);
router.use(posterRouter);
router.use(dramasRouter);
router.use(reconcileRouter);

export default router;
