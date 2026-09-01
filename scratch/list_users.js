const { PrismaClient } = require("@prisma/client");

// Need to set SSL support for Supabase connection
const prisma = new PrismaClient();

async function main() {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      }
    });
    console.log("Users:", JSON.stringify(users, null, 2));
  } catch (err) {
    console.error("Error querying users:", err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
