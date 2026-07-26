import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const rawConnectionString = process.env.DATABASE_URL || "";
const isLocal =
  rawConnectionString.includes("localhost") ||
  rawConnectionString.includes("127.0.0.1");

declare global {
  var pgPoolGlobal: pg.Pool | undefined;
  var prismaGlobal: PrismaClient | undefined;
}

const getPgPool = (): pg.Pool => {
  if (!globalThis.pgPoolGlobal) {
    const pool = new pg.Pool({
      connectionString: rawConnectionString,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: process.env.NODE_ENV === "production" ? 5 : 3,
      idleTimeoutMillis: 2000,
      connectionTimeoutMillis: 10000,
    });

    pool.on("error", (err) => {
      console.error("[Prisma pg.Pool] Handled idle DB client error:", err?.message || err);
    });

    if (process.env.NODE_ENV !== "production") {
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
