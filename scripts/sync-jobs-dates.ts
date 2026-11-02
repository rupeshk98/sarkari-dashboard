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
  console.log("Updating job lastDates and statuses in database...");

  // 1. BPSSC Forest Range Officer -> Closing Soon (5 days left: 31 October 2026)
  await prisma.jobPost.updateMany({
    where: {
      slug: "bpssc-forest-range-officer-vacancy-2026",
    },
    data: {
      lastDate: "31 October 2026",
      status: "Closing Soon",
    },
  });

  // 2. Active Jobs -> Apply Online (future dates in November 2026)
  await prisma.jobPost.updateMany({
    where: {
      slug: "bpssc-bihar-police-si-general-closed-cadre-vacancy-2026",
    },
    data: {
      lastDate: "15 November 2026",
      status: "Apply Online",
    },
  });

  await prisma.jobPost.updateMany({
    where: {
      slug: "isro-ursc-apprentice-recruitment-2026-online-form",
    },
    data: {
      lastDate: "20 November 2026",
      status: "Apply Online",
    },
  });

  await prisma.jobPost.updateMany({
    where: {
      slug: "patna-high-court-ex-cadre-assistant-vacancy-2026-68-posts-apply-online",
    },
    data: {
      lastDate: "25 November 2026",
      status: "Apply Online",
    },
  });

  // Query and print all jobs with calculated diffDays relative to today
  const allJobs = await prisma.jobPost.findMany({
    select: {
      title: true,
      slug: true,
      status: true,
      lastDate: true,
      category: true,
      education: true,
    },
  });

  const now = new Date("2026-10-26T01:51:59").getTime();
  console.log("\nUpdated Database Jobs:");
  console.table(
    allJobs.map((j) => {
      const target = Date.parse(j.lastDate);
      const diffDays = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
      return {
        Title: j.title.substring(0, 40) + "...",
        Status: j.status,
        LastDate: j.lastDate,
        "Days Left": diffDays,
        "Is Closing Soon (<= 5 days)": diffDays >= 0 && diffDays <= 5 ? "YES" : "NO",
      };
    })
  );

  await prisma.$disconnect();
  await pool.end();
};

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
