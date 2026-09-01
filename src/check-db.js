const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const count = await prisma.result.count();
  const results = await prisma.result.findMany();
  console.log("TOTAL RESULTS IN DB:", count);
  console.log("RESULTS:", JSON.stringify(results, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
