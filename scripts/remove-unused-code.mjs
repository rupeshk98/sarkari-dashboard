import { ESLint } from "eslint";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const run = async () => {
  console.log("🧹 Running ESLint unused code cleanup on dashboard/src...");

  const eslint = new ESLint({
    fix: true,
    cwd: projectRoot,
  });

  const results = await eslint.lintFiles(["src/**/*.{ts,tsx,js,jsx}"]);

  // Apply fixes
  await ESLint.outputFixes(results);

  let totalErrors = 0;
  let totalWarnings = 0;
  let fixedFiles = 0;

  for (const result of results) {
    if (result.output) {
      fixedFiles++;
      const relativePath = path.relative(projectRoot, result.filePath);
      console.log(`  ✓ Fixed & removed unused code: ${relativePath}`);
    }
    totalErrors += result.errorCount;
    totalWarnings += result.warningCount;
  }

  console.log(`\n🎉 Completed! Cleaned ${fixedFiles} files.`);
  if (totalErrors > 0) {
    console.log(`⚠️ Remaining issues: ${totalErrors} errors, ${totalWarnings} warnings.`);
  } else {
    console.log(`✨ All clean! 0 errors remaining.`);
  }
};

run().catch((err) => {
  console.error("Error running ESLint cleanup:", err);
  process.exit(1);
});
