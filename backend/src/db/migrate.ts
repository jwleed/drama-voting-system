import { pool } from "./pool";

const DDL = `
-- OTT 플랫폼 ENUM (없으면 생성)
DO $$ BEGIN
  CREATE TYPE ott_platform_enum AS ENUM ('netflix','wavve','disney_plus','tving','other');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE blockchain_status_enum AS ENUM ('pending','confirmed','failed');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- dramas 테이블
CREATE TABLE IF NOT EXISTS dramas (
  id                SERIAL PRIMARY KEY,
  title             VARCHAR(200) NOT NULL,
  ott_platform      ott_platform_enum NOT NULL,
  poster_ipfs_cid   VARCHAR(100),
  blockchain_status blockchain_status_enum NOT NULL DEFAULT 'pending',
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMP NOT NULL DEFAULT NOW()
);

-- vote_cache 테이블 (rating_sum: NUMERIC for 0.5-step values)
CREATE TABLE IF NOT EXISTS vote_cache (
  drama_id       INTEGER PRIMARY KEY REFERENCES dramas(id) ON DELETE CASCADE,
  rating_sum     NUMERIC(10,1) NOT NULL DEFAULT 0,
  rating_count   BIGINT NOT NULL DEFAULT 0,
  avg_rating     NUMERIC(4,2) NOT NULL DEFAULT 0.00,
  last_vote_at   TIMESTAMP NULL,
  last_synced_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- rating_distribution 테이블 (star: NUMERIC for 0.5-step keys)
CREATE TABLE IF NOT EXISTS rating_distribution (
  drama_id INTEGER NOT NULL REFERENCES dramas(id) ON DELETE CASCADE,
  star     NUMERIC(3,1) NOT NULL CHECK (star BETWEEN 0.5 AND 5.0),
  count    BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (drama_id, star)
);

-- vote_votes 테이블 (rating: NUMERIC for 0.5-step values)
CREATE TABLE IF NOT EXISTS vote_votes (
  id               SERIAL PRIMARY KEY,
  drama_id         INTEGER NOT NULL REFERENCES dramas(id) ON DELETE CASCADE,
  voter_address    VARCHAR(42) NOT NULL,
  rating           NUMERIC(3,1) NOT NULL CHECK (rating BETWEEN 0.5 AND 5.0),
  voted_at         TIMESTAMP NOT NULL DEFAULT NOW(),
  transaction_hash VARCHAR(66),
  UNIQUE (drama_id, voter_address)
);

-- vote_cache_history 테이블
CREATE TABLE IF NOT EXISTS vote_cache_history (
  id            SERIAL PRIMARY KEY,
  drama_id      INTEGER NOT NULL REFERENCES dramas(id) ON DELETE CASCADE,
  avg_rating    NUMERIC(4,2) NOT NULL,
  rating_count  BIGINT NOT NULL,
  rank_position INTEGER NOT NULL,
  recorded_date DATE NOT NULL,
  UNIQUE (drama_id, recorded_date)
);

-- sync_state 테이블
CREATE TABLE IF NOT EXISTS sync_state (
  key        VARCHAR(50) PRIMARY KEY,
  value      VARCHAR(200) NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- admin_nonces 테이블 (EIP-191 재생 공격 방지용, TTL 10분)
CREATE TABLE IF NOT EXISTS admin_nonces (
  nonce      VARCHAR(36) PRIMARY KEY,
  address    VARCHAR(42) NOT NULL,
  used       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMP NOT NULL DEFAULT (NOW() + INTERVAL '10 minutes')
);

CREATE INDEX IF NOT EXISTS idx_admin_nonces_expires
  ON admin_nonces (expires_at);

-- 인덱스
CREATE INDEX IF NOT EXISTS idx_vote_cache_ranking
  ON vote_cache (avg_rating DESC, last_vote_at DESC);

CREATE INDEX IF NOT EXISTS idx_vote_votes_drama
  ON vote_votes (drama_id, voter_address);

CREATE INDEX IF NOT EXISTS idx_dramas_status
  ON dramas (blockchain_status, is_active);

-- ── 0.5점 단위 마이그레이션 (기존 테이블 컬럼 타입 변경) ──────────────────────────

-- vote_cache.rating_sum: BIGINT → NUMERIC(10,1)
DO $$ BEGIN
  ALTER TABLE vote_cache ALTER COLUMN rating_sum TYPE NUMERIC(10,1) USING rating_sum::NUMERIC(10,1);
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- vote_cache.avg_rating: NUMERIC(3,2) → NUMERIC(4,2)
DO $$ BEGIN
  ALTER TABLE vote_cache ALTER COLUMN avg_rating TYPE NUMERIC(4,2) USING avg_rating::NUMERIC(4,2);
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- vote_votes.rating: SMALLINT → NUMERIC(3,1)
DO $$ BEGIN
  ALTER TABLE vote_votes ALTER COLUMN rating TYPE NUMERIC(3,1) USING rating::NUMERIC(3,1);
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

ALTER TABLE vote_votes DROP CONSTRAINT IF EXISTS vote_votes_rating_check;
ALTER TABLE vote_votes ADD CONSTRAINT vote_votes_rating_check CHECK (rating BETWEEN 0.5 AND 5.0);

-- rating_distribution.star: SMALLINT → NUMERIC(3,1)
DO $$ BEGIN
  ALTER TABLE rating_distribution ALTER COLUMN star TYPE NUMERIC(3,1) USING star::NUMERIC(3,1);
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

ALTER TABLE rating_distribution DROP CONSTRAINT IF EXISTS rating_distribution_star_check;
ALTER TABLE rating_distribution ADD CONSTRAINT rating_distribution_star_check CHECK (star BETWEEN 0.5 AND 5.0);

`;

export async function migrate(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(DDL);
    await client.query("COMMIT");
    console.log("✅ DB 마이그레이션 완료 — 0.5점 단위 스키마 적용됨");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

// 직접 실행 시 마이그레이션 단독 수행
if (require.main === module) {
  migrate()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("마이그레이션 실패:", err);
      process.exit(1);
    });
}
