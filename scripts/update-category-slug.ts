import "dotenv/config";
import prisma from "../src/lib/prisma";

const main = async () => {
  console.log("Checking category current-job...");
  const cat = await prisma.category.findFirst({ where: { slug: "current-job" } });
  if (cat) {
    await prisma.category.update({
      where: { id: cat.id },
      data: { slug: "latest-jobs", name: "Latest Jobs" }
    });
    console.log("Category current-job updated to slug latest-jobs, name: Latest Jobs");
  } else {
    console.log("Category current-job not found. Checking latest-jobs...");
    const existing = await prisma.category.findFirst({ where: { slug: "latest-jobs" } });
    console.log("Existing latest-jobs category:", existing?.name);
  }

  const updatedJobs = await prisma.jobPost.updateMany({
    where: { category: "current-job" },
    data: { category: "latest-jobs" }
  });
  console.log("Updated JobPosts count:", updatedJobs.count);

  const allCategories = await prisma.category.findMany({
    where: { isActive: true },
    select: { id: true, name: true, slug: true }
  });
  console.log("Active categories:", allCategories);
};

main()
  .then(() => {
    console.log("Done!");
    process.exit(0);
  })
  .catch((err) => {
    console.error("Error:", err);
    process.exit(1);
  });
