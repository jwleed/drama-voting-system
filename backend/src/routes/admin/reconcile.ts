import { Router, Request, Response } from "express";
import { requireAdmin } from "../../middleware/auth";
import { runReconciliation, takeDailySnapshot } from "../../services/scheduler";

const router = Router();

router.post("/reconcile", requireAdmin, async (_req: Request, res: Response) => {
  try {
    const result = await runReconciliation();
    res.json({
      ...result,
      message: `Reconciliation 완료: ${result.checked}건 확인, ${result.corrected}건 보정`,
    });
  } catch (err) {
    console.error("Manual reconciliation 오류:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/snapshot", requireAdmin, async (_req: Request, res: Response) => {
  try {
    const result = await takeDailySnapshot();
    res.json({
      ...result,
      message: `스냅샷 완료: ${result.inserted}건 저장`,
    });
  } catch (err) {
    console.error("Manual snapshot 오류:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
