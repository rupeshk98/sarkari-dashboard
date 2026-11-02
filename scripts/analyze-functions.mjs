import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import ts from "typescript";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dashboardRoot = path.resolve(__dirname, "..");
const workspaceRoot = path.resolve(dashboardRoot, "..");

const getAllFiles = (dir, exts = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs"]) => {
  let files = [];
  if (!fs.existsSync(dir)) return files;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === "node_modules" || entry.name === ".next" || entry.name === ".git") {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files = files.concat(getAllFiles(fullPath, exts));
    } else if (entry.isFile() && exts.some((ext) => entry.name.endsWith(ext))) {
      files.push(fullPath);
    }
  }
  return files;
};

const targetDirs = [
  path.join(dashboardRoot, "src"),
  path.join(dashboardRoot, "scripts"),
  path.join(dashboardRoot, "prisma"),
];

const targetIndividualFiles = [
  path.join(workspaceRoot, "check_cache.cjs"),
];

let allFiles = [];
for (const dir of targetDirs) {
  allFiles = allFiles.concat(getAllFiles(dir));
}
for (const file of targetIndividualFiles) {
  if (fs.existsSync(file)) {
    allFiles.push(file);
  }
}
allFiles = Array.from(new Set(allFiles));

console.log(`Total backend files scanned: ${allFiles.length}`);

let funcDecls = 0;
let exportDefaultFuncs = 0;
let exportFuncs = 0;
let regularFuncs = 0;
let funcExprs = 0;

for (const file of allFiles) {
  const content = fs.readFileSync(file, "utf8");
  const sourceFile = ts.createSourceFile(
    file,
    content,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith(".tsx") || file.endsWith(".jsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  );

  const visit = (node) => {
    if (ts.isFunctionDeclaration(node)) {
      funcDecls++;
      const isExport = node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
      const isDefault = node.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword);
      const name = node.name ? node.name.text : "anonymous";
      const relPath = path.relative(dashboardRoot, file);

      if (isDefault) {
        exportDefaultFuncs++;
        console.log(`[EXPORT DEFAULT] ${relPath}: ${name}`);
      } else if (isExport) {
        exportFuncs++;
        console.log(`[EXPORT] ${relPath}: ${name}`);
      } else {
        regularFuncs++;
        console.log(`[LOCAL] ${relPath}: ${name}`);
      }
    } else if (ts.isFunctionExpression(node)) {
      funcExprs++;
    }
    ts.forEachChild(node, visit);
  };

  visit(sourceFile);
}

console.log("\nSummary of remaining traditional function keywords:");
console.log(`Function declarations: ${funcDecls}`);
console.log(` - export default: ${exportDefaultFuncs}`);
console.log(` - export: ${exportFuncs}`);
console.log(` - local: ${regularFuncs}`);
console.log(`Function expressions: ${funcExprs}`);
