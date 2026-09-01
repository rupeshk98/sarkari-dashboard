import prisma from "./prisma";

export const syncJobCounts = async () => {
  try {
    console.log("Synchronizing job counts for states, categories, educations, and designations...");
    const states = await prisma.state.findMany();
    const categories = await prisma.category.findMany();
    const educations = await prisma.education.findMany();
    const designations = await prisma.designation.findMany();

    const jobs = await prisma.jobPost.findMany({
      select: { state: true, category: true, education: true, designation: true },
    });

    const stateCounts = new Map<string, number>();
    const categoryCounts = new Map<string, number>();
    const educationCounts = new Map<string, number>();
    const designationCounts = new Map<string, number>();

    jobs.forEach((job) => {
      if (job.state) {
        const stKey = job.state.toLowerCase().trim();
        stateCounts.set(stKey, (stateCounts.get(stKey) || 0) + 1);
      }
      if (job.category) {
        const catKey = job.category.toLowerCase().trim();
        categoryCounts.set(catKey, (categoryCounts.get(catKey) || 0) + 1);
      }
      if (job.education) {
        // Split by comma for multiple education selection
        const edus = job.education.split(",").map((e) => e.trim().toLowerCase());
        edus.forEach((edu) => {
          if (edu) {
            educationCounts.set(edu, (educationCounts.get(edu) || 0) + 1);
          }
        });
      }
      if (job.designation) {
        // Split by comma for multiple designation selection
        const desgs = job.designation.split(",").map((d) => d.trim().toLowerCase());
        desgs.forEach((desg) => {
          if (desg) {
            designationCounts.set(desg, (designationCounts.get(desg) || 0) + 1);
          }
        });
      }
    });

    // Update states in db
    let updatedStatesCount = 0;
    for (const st of states) {
      const count =
        stateCounts.get(st.name.toLowerCase()) ||
        stateCounts.get(st.slug.toLowerCase()) ||
        0;
      if (st.jobCount !== count) {
        await prisma.state.update({
          where: { id: st.id },
          data: { jobCount: count },
        });
        updatedStatesCount++;
      }
    }

    // Update categories in db
    let updatedCategoriesCount = 0;
    for (const cat of categories) {
      const count =
        categoryCounts.get(cat.name.toLowerCase()) ||
        categoryCounts.get(cat.slug.toLowerCase()) ||
        0;
      if (cat.jobCount !== count) {
        await prisma.category.update({
          where: { id: cat.id },
          data: { jobCount: count },
        });
        updatedCategoriesCount++;
      }
    }

    // Update educations in db
    let updatedEducationsCount = 0;
    for (const edu of educations) {
      const count =
        educationCounts.get(edu.name.toLowerCase()) ||
        educationCounts.get(edu.slug.toLowerCase()) ||
        0;
      if (edu.jobCount !== count) {
        await prisma.education.update({
          where: { id: edu.id },
          data: { jobCount: count },
        });
        updatedEducationsCount++;
      }
    }

    // Update designations in db
    let updatedDesignationsCount = 0;
    for (const desg of designations) {
      const count =
        designationCounts.get(desg.name.toLowerCase()) ||
        designationCounts.get(desg.slug.toLowerCase()) ||
        0;
      if (desg.jobCount !== count) {
        await prisma.designation.update({
          where: { id: desg.id },
          data: { jobCount: count },
        });
        updatedDesignationsCount++;
      }
    }

    console.log(
      `Job counts sync complete. Updated ${updatedStatesCount} states, ${updatedCategoriesCount} categories, ${updatedEducationsCount} educations, and ${updatedDesignationsCount} designations in the database.`
    );
  } catch (error) {
    console.error("Error syncing job counts:", error);
  }
};
