import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";


// Manually load .env variables if not already loaded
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

const defaultEducations = [
  { name: "8th Pass", slug: "8th-pass" },
  { name: "10th Pass", slug: "10th-pass" },
  { name: "12th Pass", slug: "12th-pass" },
  { name: "ITI", slug: "iti" },
  { name: "Diploma", slug: "diploma" },
  { name: "Graduate", slug: "graduate" },
  { name: "Any Graduate", slug: "any-graduate" },
  { name: "B.Tech/B.E", slug: "btech-be" },
  { name: "B.Com", slug: "bcom" },
  { name: "B.Sc", slug: "bsc" },
  { name: "BA", slug: "ba" },
  { name: "BCA", slug: "bca" },
  { name: "B.Ed", slug: "bed" },
  { name: "Post Graduate", slug: "post-graduate" },
  { name: "MCA", slug: "mca" },
  { name: "MBBS", slug: "mbbs" },
  { name: "Nursing", slug: "nursing" },
  { name: "Pharmacy", slug: "pharmacy" },
  { name: "LLB", slug: "llb" },
  { name: "CA / ICWA", slug: "ca-icwa" },
  { name: "Ph.D", slug: "phd" }
];

const main = async () => {
  console.log("Start seeding educations...");

  console.log(`Seeding ${defaultEducations.length} educations...`);
  for (const edu of defaultEducations) {
    // Delete any conflicting records by name or slug
    await prisma.education.deleteMany({
      where: {
        OR: [
          { name: edu.name },
          { slug: edu.slug }
        ]
      }
    });

    await prisma.education.create({
      data: {
        name: edu.name,
        slug: edu.slug,
        jobCount: 0,
        isActive: true
      }
    });
  }
  console.log("Educations seeded successfully.");

  // Sync job counts based on actual JobPost records
  const { syncJobCounts } = await import("../src/lib/sync");
  await syncJobCounts();
}

main()
  .catch((e) => {
    console.error("Error seeding educations:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
    console.log("Done.");
  });
