import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { categories, states } from "./seedData";


// Manually load .env variables if not already loaded (e.g. when run via direct tsx command)
const loadEnv = () => {
  try {
    const paths = [
      path.resolve(process.cwd(), ".env"),
      path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.env")
    ];
    let loaded = false;
    for (const envPath of paths) {
      if (fs.existsSync(envPath)) {
        console.log(`Loading environment variables from: ${envPath}`);
        const envContent = fs.readFileSync(envPath, "utf-8");
        envContent.split(/\r?\n/).forEach((line) => {
          const trimmed = line.trim();
          if (trimmed && !trimmed.startsWith("#")) {
            const eqIdx = trimmed.indexOf("=");
            if (eqIdx !== -1) {
              const key = trimmed.substring(0, eqIdx).trim();
              let val = trimmed.substring(eqIdx + 1).trim();
              // strip quotes
              if (val.startsWith('"') && val.endsWith('"')) {
                val = val.substring(1, val.length - 1);
              } else if (val.startsWith("'") && val.endsWith("'")) {
                val = val.substring(1, val.length - 1);
              }
              if (key) {
                process.env[key] = val;
              }
            }
          }
        });
        loaded = true;
        break;
      }
    }
    if (!loaded) {
      console.warn("Warning: No .env file found in search paths:", paths);
    }
  } catch (e) {
    console.error("Warning: Failed to load .env file manually:", e);
  }
}

loadEnv();

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!connectionString) {
  console.error("Error: DATABASE_URL or DIRECT_URL environment variable is missing.");
  process.exit(1);
}

const isLocal = connectionString?.includes("localhost") || connectionString?.includes("127.0.0.1");
const pool = new pg.Pool({
  connectionString,
  ssl: isLocal ? false : { rejectUnauthorized: false }
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const main = async () => {
  console.log("Start seeding categories and states...");

  // 1. Categories
  console.log(`Seeding ${categories.length} categories...`);
  for (const cat of categories) {
    // Delete any conflicting records by id, name, or slug to prevent unique constraint errors
    await prisma.category.deleteMany({
      where: {
        OR: [
          { id: cat.id },
          { name: cat.name },
          { slug: cat.slug },
        ],
      },
    });

    await prisma.category.create({
      data: {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        icon: cat.icon,
        jobCount: 0,
        description: cat.description,
        isActive: cat.isActive,
        createdAt: new Date(cat.createdAt),
        updatedAt: new Date(cat.updatedAt),
      },
    });
  }
  console.log("Categories seeded successfully.");

  // 2. States
  console.log(`Seeding ${states.length} states...`);
  for (const st of states) {
    // Delete any conflicting records by id, name, slug, or code to prevent unique constraint errors
    await prisma.state.deleteMany({
      where: {
        OR: [
          { id: st.id },
          { name: st.name },
          { slug: st.slug },
          { code: st.code },
        ],
      },
    });

    await prisma.state.create({
      data: {
        id: st.id,
        name: st.name,
        slug: st.slug,
        code: st.code,
        jobCount: 0,
        isActive: st.isActive,
        createdAt: new Date(st.createdAt),
        updatedAt: new Date(st.updatedAt),
      },
    });
  }
  console.log("States seeded successfully.");

  // 3. Sync job counts in the database based on actual JobPost records
  const { syncJobCounts } = await import("../src/lib/sync");
  await syncJobCounts();
}

main()
  .catch((e) => {
    console.error("Error seeding categories and states:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
    console.log("Done.");
  });

