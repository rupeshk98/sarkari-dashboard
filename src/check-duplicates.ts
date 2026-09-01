import prisma from "./lib/prisma";

async function main() {
  try {
    const duplicates = await prisma.$queryRaw`
      SELECT "providerId", "accountId", COUNT(*)
      FROM "account"
      GROUP BY "providerId", "accountId"
      HAVING COUNT(*) > 1
    `;
    console.log("DUPLICATES FOUND:", duplicates);
  } catch (err) {
    console.error("Error checking duplicates:", err);
  }
}

main().finally(() => prisma.$disconnect());
