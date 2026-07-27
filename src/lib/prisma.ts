import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const rawConnectionString = process.env.DATABASE_URL || "";
const isLocal =
  rawConnectionString.includes("localhost") ||
  rawConnectionString.includes("127.0.0.1");

// Auto-switch Supabase pooler from Session mode (port 5432) to Transaction mode (port 6543)
let connectionString = rawConnectionString;
if (connectionString.includes(".pooler.supabase.com:5432")) {
  connectionString = connectionString.replace(
    ".pooler.supabase.com:5432",
    ".pooler.supabase.com:6543"
  );
  if (!connectionString.includes("pgbouncer=true")) {
    connectionString += connectionString.includes("?")
      ? "&pgbouncer=true"
      : "?pgbouncer=true";
  }
}

declare global {
  var pgPoolGlobal: pg.Pool | undefined;
  var prismaGlobal: PrismaClient | undefined;
}

const getPgPool = (): pg.Pool => {
  if (!globalThis.pgPoolGlobal) {
    const isProduction = process.env.NODE_ENV === "production";
    const pool = new pg.Pool({
      connectionString,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: isProduction ? 1 : 2,
      idleTimeoutMillis: 1000,
      connectionTimeoutMillis: 10000,
      allowExitOnIdle: true,
    });

    pool.on("error", (err) => {
      console.error("[Prisma pg.Pool] Handled idle DB client error:", err?.message || err);
    });

    if (!isProduction) {
      globalThis.pgPoolGlobal = pool;
    }
    return pool;
  }
  return globalThis.pgPoolGlobal;
};

const createPrismaClient = (): PrismaClient => {
  const pool = getPgPool();
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
};

const prisma = globalThis.prismaGlobal ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.prismaGlobal = prisma;
}

export default prisma;
