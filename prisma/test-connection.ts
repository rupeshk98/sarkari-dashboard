import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const loadEnv = () => {
  try {
    const paths = [
      path.resolve(process.cwd(), ".env"),
      path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.env")
    ];
    for (const envPath of paths) {
      if (fs.existsSync(envPath)) {
        console.log(`Loading env from: ${envPath}`);
        const envContent = fs.readFileSync(envPath, "utf-8");
        envContent.split(/\r?\n/).forEach((line) => {
          const trimmed = line.trim();
          if (trimmed && !trimmed.startsWith("#")) {
            const eqIdx = trimmed.indexOf("=");
            if (eqIdx !== -1) {
              const key = trimmed.substring(0, eqIdx).trim();
              let val = trimmed.substring(eqIdx + 1).trim();
              if (val.startsWith('"') && val.endsWith('"')) val = val.substring(1, val.length - 1);
              if (key) process.env[key] = val;
            }
          }
        });
        break;
      }
    }
  } catch (e) {
    console.error(e);
  }
};

loadEnv();

const rawConnectionString = process.env.DATABASE_URL || process.env.DIRECT_URL || "";
let connectionString = rawConnectionString;
if (connectionString.includes(".pooler.supabase.com:5432")) {
  connectionString = connectionString.replace(".pooler.supabase.com:5432", ".pooler.supabase.com:6543");
  if (!connectionString.includes("pgbouncer=true")) {
    connectionString += connectionString.includes("?") ? "&pgbouncer=true" : "?pgbouncer=true";
  }
}
console.log("Using connection URL:", connectionString ? connectionString.substring(0, 30) + "..." : "undefined");

const isLocal = connectionString?.includes("localhost") || connectionString?.includes("127.0.0.1");
const pool = new pg.Pool({
  connectionString,
  ssl: isLocal ? false : { rejectUnauthorized: false },
  max: 2,
  idleTimeoutMillis: 1000,
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  try {
    console.log("Testing db connection and tables...");
    const categoryCount = await prisma.category.count();
    console.log("Category count in DB:", categoryCount);
    const stateCount = await prisma.state.count();
    console.log("State count in DB:", stateCount);
    
    // Check fields in JobPost
    const sampleJob = await prisma.jobPost.findFirst();
    console.log("Sample JobPost fields:", sampleJob ? Object.keys(sampleJob) : "No JobPosts found");
  } catch (err) {
    console.error("Test query failed:", err);
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

main();
