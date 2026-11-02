import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import "dotenv/config";

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
const isLocal = connectionString?.includes("localhost") || connectionString?.includes("127.0.0.1");
const pool = new pg.Pool({
  connectionString,
  ssl: isLocal ? false : { rejectUnauthorized: false }
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const main = async () => {
  console.log("Checking and updating job statuses in database...");

  // 1. Update ALERT, SOON, CLOSING jobs to "Closing Soon"
  const closingSoonResult = await prisma.jobPost.updateMany({
    where: {
      status: {
        in: ["ALERT", "SOON", "CLOSING", "alert", "soon", "closing"],
      },
    },
    data: {
      status: "Closing Soon",
    },
  });
  console.log(`Updated to "Closing Soon": ${closingSoonResult.count} jobs`);

  // 2. Update NEW jobs to "Apply Online" (the new default)
  const applyOnlineResult = await prisma.jobPost.updateMany({
    where: {
      status: {
        in: ["NEW", "new"],
      },
    },
    data: {
      status: "Apply Online",
    },
  });
  console.log(`Updated to "Apply Online": ${applyOnlineResult.count} jobs`);

  // 3. Fetch all jobs to verify
  const allJobs = await prisma.jobPost.findMany({
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      lastDate: true,
      education: true,
      category: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  console.log("\nCurrent jobs in database after update:");
  console.table(
    allJobs.map((j) => ({
      Title: j.title.substring(0, 45) + "...",
      Status: j.status,
      LastDate: j.lastDate,
      Category: j.category,
    }))
  );

  await prisma.$disconnect();
  await pool.end();
};

main().catch((err) => {
  console.error("Error updating job statuses:", err);
  process.exit(1);
});
