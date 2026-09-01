import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const rawConnectionString = process.env.DATABASE_URL || "";
const isLocal =
  rawConnectionString.includes("localhost") ||
  rawConnectionString.includes("127.0.0.1");

let connectionString = rawConnectionString;

const prismaClientSingleton = () => {


  const pool = new pg.Pool({
    connectionString,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: process.env.NODE_ENV === "production" ? 5 : 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

  // Handle pool errors gracefully to prevent process crash
  pool.on("error", (err) => {
    console.error("[Prisma pg.Pool] Handled idle DB client error:", err?.message || err);
  });

  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
};

declare global {
  var prismaGlobal: undefined | ReturnType<typeof prismaClientSingleton>;
}

const prisma = globalThis.prismaGlobal ?? prismaClientSingleton();

if (process.env.NODE_ENV !== "production") {
  globalThis.prismaGlobal = prisma;
}

export default prisma;
