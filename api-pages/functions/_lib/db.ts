import { Pool } from "@neondatabase/serverless";

export type Env = {
  DATABASE_URL: string;
  CONTRACT_ADDRESS: string;
  RPC_URL: string;
  OWNER_ADDRESS: string;
  PINATA_API_KEY: string;
  PINATA_SECRET_KEY: string;
  PINATA_GATEWAY: string;
  CORS_ORIGINS: string;
  ALCHEMY_WEBHOOK_SIGNING_KEY?: string;
};

export function createPool(databaseUrl: string): Pool {
  return new Pool({ connectionString: databaseUrl });
}
