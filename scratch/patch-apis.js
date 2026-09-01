import fs from "fs";
import path from "path";

const apiDir = path.resolve("src/app/api");
const routes = [
  "admit-cards",
  "admissions",
  "blogs",
  "jobs",
  "results",
  "scholarships",
  "university-updates",
  "yojanas",
  "syllabus",
  "answer-keys"
];

for (const route of routes) {
  const filePath = path.join(apiDir, route, "route.ts");
  if (!fs.existsSync(filePath)) {
    console.log(`File not found: ${filePath}`);
    continue;
  }

  let content = fs.readFileSync(filePath, "utf-8");

  // Update POST data block
  // We locate prisma.[model].create({ and then data: {
  const createRegex = /(prisma\.[a-zA-Z]+\.create\(\s*\{\s*data:\s*\{)/g;
  if (createRegex.test(content)) {
    content = content.replace(createRegex, `$1\n        isDraft: body.isDraft !== undefined ? body.isDraft : false,\n        visibility: body.visibility || "public",\n        publishedAt: body.publishedAt ? new Date(body.publishedAt) : undefined,`);
    console.log(`Updated POST in ${route}`);
  }

  // Update PATCH data block
  // We locate prisma.[model].update({ and then data: {
  const updateRegex = /(prisma\.[a-zA-Z]+\.update\(\s*\{\s*where:\s*\{\s*id\s*\}\s*,\s*data:\s*\{)/g;
  if (updateRegex.test(content)) {
    content = content.replace(updateRegex, `$1\n        isDraft: body.isDraft !== undefined ? body.isDraft : undefined,\n        visibility: body.visibility !== undefined ? body.visibility : undefined,\n        publishedAt: body.publishedAt !== undefined ? (body.publishedAt ? new Date(body.publishedAt) : null) : undefined,`);
    console.log(`Updated PATCH in ${route}`);
  } else {
    // Try matching without where: { id } exactly if it varies
    const updateRegexGeneric = /(prisma\.[a-zA-Z]+\.update\(\s*\{\s*where:\s*\{[^{}]+\}\s*,\s*data:\s*\{)/g;
    if (updateRegexGeneric.test(content)) {
      content = content.replace(updateRegexGeneric, `$1\n        isDraft: body.isDraft !== undefined ? body.isDraft : undefined,\n        visibility: body.visibility !== undefined ? body.visibility : undefined,\n        publishedAt: body.publishedAt !== undefined ? (body.publishedAt ? new Date(body.publishedAt) : null) : undefined,`);
      console.log(`Updated PATCH (generic) in ${route}`);
    }
  }

  fs.writeFileSync(filePath, content, "utf-8");
}
console.log("All API routes updated.");
