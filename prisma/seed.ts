import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  jobPosts,
  admitCards,
  results,
  syllabus,
  answerKeys,
  categories,
  states,
  subscribers,
  activityLogs,
} from "./seedData";

// Manually load .env variables if not already loaded
const loadEnv = () => {
  try {
    const paths = [
      path.resolve(process.cwd(), ".env"),
      path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.env")
    ];
    for (const envPath of paths) {
      if (fs.existsSync(envPath)) {
        console.log(`Loading env from: ${envPath}`);
        const envContent = fs.readFileSync(envPath, "utf-8");
        envContent.split(/\r?\n/).forEach((line) => {
          const trimmed = line.trim();
          if (trimmed && !trimmed.startsWith("#")) {
            const eqIdx = trimmed.indexOf("=");
            if (eqIdx !== -1) {
              const key = trimmed.substring(0, eqIdx).trim();
              let val = trimmed.substring(eqIdx + 1).trim();
              if (val.startsWith('"') && val.endsWith('"')) val = val.substring(1, val.length - 1);
              if (val.startsWith("'") && val.endsWith("'")) val = val.substring(1, val.length - 1);
              if (key) process.env[key] = val;
            }
          }
        });
        break;
      }
    }
  } catch (e) {
    console.error(e);
  }
};

loadEnv();

const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
const isLocal = connectionString?.includes("localhost") || connectionString?.includes("127.0.0.1");
const pool = new pg.Pool({
  connectionString,
  ssl: isLocal ? false : { rejectUnauthorized: false }
});
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const main = async () => {
  console.log("Start seeding...");

  // 1. Categories
  console.log("Seeding categories...");
  for (const cat of categories) {
    // Delete any conflicting records by id, name, or slug to prevent unique constraint errors
    await prisma.category.deleteMany({
      where: {
        OR: [
          { id: cat.id },
          { name: cat.name },
          { slug: cat.slug },
        ],
      },
    });

    await prisma.category.create({
      data: {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        icon: cat.icon,
        jobCount: cat.jobCount,
        description: cat.description,
        isActive: cat.isActive,
        createdAt: new Date(cat.createdAt),
        updatedAt: new Date(cat.updatedAt),
      },
    });
  }

  // 2. States
  console.log("Seeding states...");
  for (const st of states) {
    // Delete any conflicting records by id, name, slug, or code to prevent unique constraint errors
    await prisma.state.deleteMany({
      where: {
        OR: [
          { id: st.id },
          { name: st.name },
          { slug: st.slug },
          { code: st.code },
        ],
      },
    });

    await prisma.state.create({
      data: {
        id: st.id,
        name: st.name,
        slug: st.slug,
        code: st.code,
        jobCount: st.jobCount,
        isActive: st.isActive,
        createdAt: new Date(st.createdAt),
        updatedAt: new Date(st.updatedAt),
      },
    });
  }

  // 3. JobPosts
  console.log("Seeding job posts...");
  for (const job of jobPosts) {
    await prisma.jobPost.upsert({
      where: { slug: job.slug },
      update: {
        title: job.title,
        education: job.education,
        category: job.category,
        state: job.state,
        totalPosts: job.totalPosts,
        ageLimit: job.ageLimit,
        qualification: job.qualification,
        applicationFee: job.applicationFee,
        salary: job.salary,
        lastDate: job.lastDate,
        status: job.status,
        notificationDate: job.notificationDate,
        onlineFormStart: job.onlineFormStart,
        admitCard: job.admitCard,
        examDate: job.examDate,
        resultDate: job.resultDate || null,
        selectionProcess: job.selectionProcess,
        howToApply: job.howToApply,
        applyLink: job.applyLink,
        notificationPdf: job.notificationPdf,
        syllabusPdf: job.syllabusPdf,
        views: job.views,
      },
      create: {
        id: job.id,
        title: job.title,
        slug: job.slug,
        education: job.education,
        category: job.category,
        state: job.state,
        totalPosts: job.totalPosts,
        ageLimit: job.ageLimit,
        qualification: job.qualification,
        applicationFee: job.applicationFee,
        salary: job.salary,
        lastDate: job.lastDate,
        status: job.status,
        notificationDate: job.notificationDate,
        onlineFormStart: job.onlineFormStart,
        admitCard: job.admitCard,
        examDate: job.examDate,
        resultDate: job.resultDate || null,
        selectionProcess: job.selectionProcess,
        howToApply: job.howToApply,
        applyLink: job.applyLink,
        notificationPdf: job.notificationPdf,
        syllabusPdf: job.syllabusPdf,
        views: job.views,
        createdAt: new Date(job.createdAt),
        updatedAt: new Date(job.updatedAt),
      },
    });
  }

  // 4. AdmitCards
  console.log("Seeding admit cards...");
  for (const ac of admitCards) {
    await prisma.admitCard.upsert({
      where: { slug: ac.slug },
      update: {
        title: ac.title,
        examDate: ac.examDate,
        status: ac.status,
        downloadLink: ac.downloadLink,
        views: ac.views,
      },
      create: {
        id: ac.id,
        title: ac.title,
        slug: ac.slug,
        examDate: ac.examDate,
        status: ac.status,
        downloadLink: ac.downloadLink,
        views: ac.views,
        createdAt: new Date(ac.createdAt),
        updatedAt: new Date(ac.updatedAt),
      },
    });
  }

  // 5. Results
  console.log("Seeding results...");
  for (const res of results) {
    await prisma.result.upsert({
      where: { slug: res.slug },
      update: {
        title: res.title,
        resultDate: res.resultDate,
        status: res.status,
        resultLink: res.resultLink,
        cutOffMarks: res.cutOffMarks || null,
        views: res.views,
      },
      create: {
        id: res.id,
        title: res.title,
        slug: res.slug,
        resultDate: res.resultDate,
        status: res.status,
        resultLink: res.resultLink,
        cutOffMarks: res.cutOffMarks || null,
        views: res.views,
        createdAt: new Date(res.createdAt),
        updatedAt: new Date(res.updatedAt),
      },
    });
  }

  // 6. syllabus
  console.log("Seeding syllabus...");
  for (const syl of syllabus) {
    await prisma.syllabus.upsert({
      where: { slug: syl.slug },
      update: {
        title: syl.title,
        examType: syl.examType,
        status: syl.status,
        pdfLink: syl.pdfLink,
        views: syl.views,
      },
      create: {
        id: syl.id,
        title: syl.title,
        slug: syl.slug,
        examType: syl.examType,
        status: syl.status,
        pdfLink: syl.pdfLink,
        views: syl.views,
        createdAt: new Date(syl.createdAt),
        updatedAt: new Date(syl.updatedAt),
      },
    });
  }

  // 7. AnswerKeys
  console.log("Seeding answer keys...");
  for (const ak of answerKeys) {
    await prisma.answerKey.upsert({
      where: { slug: ak.slug },
      update: {
        title: ak.title,
        examDate: ak.examDate,
        status: ak.status,
        downloadLink: ak.downloadLink,
        views: ak.views,
      },
      create: {
        id: ak.id,
        title: ak.title,
        slug: ak.slug,
        examDate: ak.examDate,
        status: ak.status,
        downloadLink: ak.downloadLink,
        views: ak.views,
        createdAt: new Date(ak.createdAt),
        updatedAt: new Date(ak.updatedAt),
      },
    });
  }

  // 8. Subscribers
  console.log("Seeding subscribers...");
  for (const sub of subscribers) {
    await prisma.subscriber.upsert({
      where: { email: sub.email },
      update: {
        name: sub.name,
        phone: sub.phone,
        state: sub.state,
        category: sub.category,
        education: sub.education,
        isActive: sub.isActive,
      },
      create: {
        id: sub.id,
        email: sub.email,
        name: sub.name,
        phone: sub.phone,
        state: sub.state,
        category: sub.category,
        education: sub.education,
        isActive: sub.isActive,
        subscribedAt: new Date(sub.subscribedAt),
      },
    });
  }

  // 9. ActivityLogs
  console.log("Seeding activity logs...");
  const logCount = await prisma.activityLog.count();
  if (logCount === 0) {
    for (const log of activityLogs) {
      await prisma.activityLog.create({
        data: {
          id: log.id,
          action: log.action,
          entity: log.entity,
          entityId: log.entityId,
          details: log.details || "",
          performedBy: log.performedBy,
          performedAt: new Date(log.performedAt),
        },
      });
    }
  }

  console.log("Seeding completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
