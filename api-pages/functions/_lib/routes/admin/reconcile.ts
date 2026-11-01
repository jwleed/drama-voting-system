import { Hono } from "hono";
import { Env } from "../../db";
import { requireAdmin } from "../../middleware/auth";
import { runReconciliation, takeDailySnapshot } from "../../services/scheduler";

const reconcile = new Hono<{ Bindings: Env }>();

reconcile.post("/reconcile", requireAdmin, async (c) => {
  try {
    const result = await runReconciliation(c.env);
    return c.json({ ...result, message: `Reconciliation 완료: ${result.checked}건 확인, ${result.corrected}건 보정` });
  } catch (err) {
    console.error("Manual reconciliation 오류:", err);
    return c.json({ error: "Internal server error" }, 500);
  }
});

reconcile.post("/snapshot", requireAdmin, async (c) => {
  try {
    const result = await takeDailySnapshot(c.env);
    return c.json({ ...result, message: `스냅샷 완료: ${result.inserted}건 저장` });
  } catch (err) {
    console.error("Manual snapshot 오류:", err);
    return c.json({ error: "Internal server error" }, 500);
  }
});

export default reconcile;
