import prisma from "./prisma";
import { computeAutoJobStatus } from "./date-sorter";

export const syncJobCounts = async () => {
  try {
    const [states, categories, educations, designations, jobs] = await Promise.all([
      prisma.state.findMany({ select: { id: true, name: true, slug: true, jobCount: true } }),
      prisma.category.findMany({ select: { id: true, name: true, slug: true, jobCount: true } }),
      prisma.education.findMany({ select: { id: true, name: true, slug: true, jobCount: true } }),
      prisma.designation.findMany({ select: { id: true, name: true, slug: true, jobCount: true } }),
      prisma.jobPost.findMany({
        where: { isDraft: false, visibility: "public" },
        select: { state: true, category: true, education: true, designation: true },
      }),
    ]);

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
        const cats = job.category.split(",").map((c) => c.trim().toLowerCase());
        cats.forEach((cat) => {
          if (cat) {
            categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);
          }
        });
      }
      if (job.education) {
        const edus = job.education.split(",").map((e) => e.trim().toLowerCase());
        edus.forEach((edu) => {
          if (edu) {
            educationCounts.set(edu, (educationCounts.get(edu) || 0) + 1);
          }
        });
      }
      if (job.designation) {
        const desgs = job.designation.split(",").map((d) => d.trim().toLowerCase());
        desgs.forEach((desg) => {
          if (desg) {
            designationCounts.set(desg, (designationCounts.get(desg) || 0) + 1);
          }
        });
      }
    });

    const updatePromises: Promise<any>[] = [];

    // Collect changed states
    for (const st of states) {
      const count = stateCounts.get(st.name.toLowerCase()) || stateCounts.get(st.slug.toLowerCase()) || 0;
      if (st.jobCount !== count) {
        updatePromises.push(prisma.state.update({ where: { id: st.id }, data: { jobCount: count } }));
      }
    }

    // Collect changed categories
    for (const cat of categories) {
      const count = categoryCounts.get(cat.name.toLowerCase()) || categoryCounts.get(cat.slug.toLowerCase()) || 0;
      if (cat.jobCount !== count) {
        updatePromises.push(prisma.category.update({ where: { id: cat.id }, data: { jobCount: count } }));
      }
    }

    // Collect changed educations
    for (const edu of educations) {
      const count = educationCounts.get(edu.name.toLowerCase()) || educationCounts.get(edu.slug.toLowerCase()) || 0;
      if (edu.jobCount !== count) {
        updatePromises.push(prisma.education.update({ where: { id: edu.id }, data: { jobCount: count } }));
      }
    }

    // Collect changed designations
    for (const desg of designations) {
      const count = designationCounts.get(desg.name.toLowerCase()) || designationCounts.get(desg.slug.toLowerCase()) || 0;
      if (desg.jobCount !== count) {
        updatePromises.push(prisma.designation.update({ where: { id: desg.id }, data: { jobCount: count } }));
      }
    }

    if (updatePromises.length > 0) {
      await Promise.all(updatePromises);
    }
  } catch (error) {
    console.error("Error syncing job counts:", error);
  }
};

export const syncJobStatusesInDb = async () => {
  try {
    const jobs = await prisma.jobPost.findMany({
      where: { isDraft: false },
      select: { id: true, lastDate: true, createdAt: true, publishedAt: true, status: true },
    });
    const now = Date.now();
    const updatePromises: Promise<any>[] = [];

    for (const job of jobs) {
      const autoStatus = computeAutoJobStatus(job, now);
      if (autoStatus && autoStatus !== job.status) {
        updatePromises.push(
          prisma.jobPost.update({
            where: { id: job.id },
            data: { status: autoStatus },
          })
        );
      }
    }

    if (updatePromises.length > 0) {
      await Promise.all(updatePromises);
    }
    return { success: true, updatedCount: updatePromises.length, totalChecked: jobs.length };
  } catch (error) {
    console.error("Error syncing job statuses in DB:", error);
    return { success: false, error: (error as Error).message };
  }
};
