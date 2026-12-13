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

interface ResolvedDbConfig {
  connectionString: string;
  isHyperdrive: boolean;
}

const resolveConnectionConfig = (): ResolvedDbConfig => {
  if (isCloudflareWorkers()) {
    try {
      const { env } = getCloudflareContext();
      const cfEnv = env as unknown as {
        HYPERDRIVE?: { connectionString?: string };
        DATABASE_URL?: string;
      };
      if (cfEnv?.HYPERDRIVE?.connectionString) {
        return {
          connectionString: cfEnv.HYPERDRIVE.connectionString,
          isHyperdrive: true,
        };
      }
      if (cfEnv?.DATABASE_URL) {
        return {
          connectionString: normalizeConnectionString(cfEnv.DATABASE_URL),
          isHyperdrive: false,
        };
      }
    } catch {
      // Fallback to process.env below
    }
  }
  return {
    connectionString: normalizeConnectionString(process.env.DATABASE_URL || ""),
    isHyperdrive: false,
  };
};

const createPoolAndClient = ({
  connectionString,
  isHyperdrive,
}: ResolvedDbConfig): PrismaClient => {
  const isLocal =
    connectionString.includes("localhost") ||
    connectionString.includes("127.0.0.1");
  const isHyperdriveProxy =
    isHyperdrive && connectionString.includes(".hyperdrive.local");
  const isProduction = process.env.NODE_ENV === "production";
  const inWorkers = isCloudflareWorkers();

  // Hyperdrive manages TLS to the origin DB itself; do not force pg SSL onto its local proxy socket.
  const sslOption = isHyperdriveProxy
    ? undefined
    : isLocal
      ? false
      : { rejectUnauthorized: false };

  const pool = new pg.Pool({
    connectionString,
    ...(sslOption !== undefined ? { ssl: sslOption } : {}),
    // Hyperdrive already pools connections globally; allow 5 concurrent sockets per Worker invocation for Promise.all queries
    max: inWorkers ? (isHyperdriveProxy ? 5 : 4) : isProduction ? 15 : 10,
    idleTimeoutMillis: inWorkers ? 250 : 10000,
    connectionTimeoutMillis: inWorkers ? 3000 : 5000,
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
          client = createPoolAndClient(resolveConnectionConfig());
          workerRequestClients.set(ctx, client);
        }
        return client;
      }
    } catch {
      // Outside request context during Worker initialization
    }
    return createPoolAndClient(resolveConnectionConfig());
  }

  if (!globalThis.prismaGlobal) {
    globalThis.prismaGlobal = createPoolAndClient(resolveConnectionConfig());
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

