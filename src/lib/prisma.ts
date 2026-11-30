import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import pg from "pg";

const isCloudflareWorkers = (): boolean => {
  return (
    typeof navigator !== "undefined" &&
    navigator.userAgent === "Cloudflare-Workers"
  );
};

const normalizeConnectionString = (raw: string): string => {
  if (!raw) return "";
  // Auto-switch Supabase pooler from Session mode (port 5432) to Transaction mode (port 6543)
  if (raw.includes(".pooler.supabase.com:5432")) {
    let updated = raw.replace(
      ".pooler.supabase.com:5432",
      ".pooler.supabase.com:6543"
    );
    if (!updated.includes("pgbouncer=true")) {
      updated += updated.includes("?") ? "&pgbouncer=true" : "?pgbouncer=true";
    }
    return updated;
  }
  return raw;
};

const resolveConnectionString = (): string => {
  try {
    const { env } = getCloudflareContext();
    const cfEnv = env as unknown as {
      HYPERDRIVE?: { connectionString?: string };
      DATABASE_URL?: string;
    };
    if (cfEnv?.HYPERDRIVE?.connectionString) {
      return cfEnv.HYPERDRIVE.connectionString;
    }
    if (cfEnv?.DATABASE_URL) {
      return normalizeConnectionString(cfEnv.DATABASE_URL);
    }
  } catch {
    // Not inside a live Cloudflare request context (e.g. local Node.js or build)
  }
  return normalizeConnectionString(process.env.DATABASE_URL || "");
};

const createPoolAndClient = (connectionString: string): PrismaClient => {
  const isLocal =
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1");
  const isProduction = process.env.NODE_ENV === "production";
  const inWorkers = isCloudflareWorkers();

  const pool = new pg.Pool({
    connectionString,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: inWorkers ? 5 : isProduction ? 15 : 10,
    idleTimeoutMillis: inWorkers ? 2000 : 30000,
    connectionTimeoutMillis: 10000,
    allowExitOnIdle: inWorkers,
    keepAlive: !inWorkers,
    ...(inWorkers ? {} : { keepAliveInitialDelayMillis: 10000 }),
  });

  pool.on("error", (err) => {
    console.error("[Prisma pg.Pool] Handled DB client error:", err?.message || err);
  });

  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
};

declare global {
  var prismaGlobal: PrismaClient | undefined;
}

// Per-request PrismaClient cache keyed by Cloudflare ExecutionContext (ctx)
// to prevent "Cannot perform I/O on behalf of a different request" in Workers.
const workerRequestClients = new WeakMap<object, PrismaClient>();

const getPrismaClient = (): PrismaClient => {
  if (isCloudflareWorkers()) {
    try {
      const { ctx } = getCloudflareContext();
      if (ctx) {
        let client = workerRequestClients.get(ctx);
        if (!client) {
          client = createPoolAndClient(resolveConnectionString());
          workerRequestClients.set(ctx, client);
        }
        return client;
      }
    } catch {
      // Outside request context during Worker initialization
    }
    return createPoolAndClient(resolveConnectionString());
  }

  if (!globalThis.prismaGlobal) {
    globalThis.prismaGlobal = createPoolAndClient(resolveConnectionString());
  }
  return globalThis.prismaGlobal;
};

const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getPrismaClient();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
  has(_target, prop) {
    return prop in getPrismaClient();
  },
  ownKeys() {
    return Reflect.ownKeys(getPrismaClient());
  },
  getOwnPropertyDescriptor(_target, prop) {
    return Object.getOwnPropertyDescriptor(getPrismaClient(), prop);
  },
  getPrototypeOf() {
    return Object.getPrototypeOf(getPrismaClient());
  },
});

export default prisma;

