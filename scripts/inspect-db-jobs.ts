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
  const jobs = await prisma.jobPost.findMany({
    select: {
      id: true,
      title: true,
      slug: true,
      lastDate: true,
      status: true,
      category: true,
      education: true,
      state: true,
    }
  });

  console.log(`Total jobs found in DB: ${jobs.length}`);
  console.log(JSON.stringify(jobs, null, 2));

  await prisma.$disconnect();
  await pool.end();
};

main().catch(console.error);
