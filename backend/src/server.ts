import dotenv from "dotenv";
dotenv.config();

import app from "./app";
import { checkDbConnection } from "./db/pool";
import { migrate } from "./db/migrate";
import { startListener } from "./services/listener";
import { startScheduler } from "./services/scheduler";

const PORT = parseInt(process.env.PORT || "4000", 10);

async function start() {
  // DB 연결 확인
  const dbOk = await checkDbConnection();
  if (!dbOk) {
    console.error("FATAL: DB 연결 실패. DATABASE_URL을 확인하세요.");
    process.exit(1);
  }
  console.log("✅ DB 연결 성공");

  // 마이그레이션 실행
  await migrate();

  // 블록체인 이벤트 리스너 시작 (RPC_URL 미설정 시 graceful skip)
  await startListener();

  // 스케줄러 시작 (일일 스냅샷 + 시간별 Reconciliation)
  startScheduler();

  app.listen(PORT, () => {
    console.log(`✅ 백엔드 서버 실행 중: http://localhost:${PORT}`);
    console.log(`   헬스체크: http://localhost:${PORT}/health`);
  });
}

start().catch((err) => {
  console.error("서버 시작 실패:", err);
  process.exit(1);
});
