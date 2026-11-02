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

export const transformFileContent = (filePath, content) => {
  const isTsx = filePath.endsWith(".tsx") || filePath.endsWith(".jsx");
  const sf = ts.createSourceFile(
    filePath,
    content,
    ts.ScriptTarget.Latest,
    true,
    isTsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  );

  const replacements = [];

  const visit = (node) => {
    if (ts.isFunctionDeclaration(node)) {
      if (!node.body) {
        // Skip function signatures/overloads without bodies
        return;
      }

      const isExport = node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
      const isDefault = node.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword);
      const isAsync = node.modifiers?.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword);
      const name = node.name ? node.name.text : null;

      if (!name) {
        return;
      }

      // Determine start of parameters or type parameters
      let sigStart;
      if (node.typeParameters && node.typeParameters.length > 0) {
        sigStart = content.lastIndexOf("<", node.typeParameters[0].getStart());
      } else {
        sigStart = content.indexOf("(", node.name.getEnd());
      }

      // Determine end of return type or parameter list
      let sigEnd;
      if (node.type) {
        sigEnd = node.type.getEnd();
      } else {
        sigEnd = content.lastIndexOf(")", node.body.getStart()) + 1;
      }

      const sig = content.slice(sigStart, sigEnd);
      const body = content.slice(node.body.getStart(), node.body.getEnd());

      let replacement;
      if (isDefault) {
        replacement = `const ${name} = ${isAsync ? "async " : ""}${sig} => ${body};\n\nexport default ${name};`;
      } else if (isExport) {
        replacement = `export const ${name} = ${isAsync ? "async " : ""}${sig} => ${body};`;
      } else {
        replacement = `const ${name} = ${isAsync ? "async " : ""}${sig} => ${body};`;
      }

      replacements.push({
        start: node.getStart(),
        end: node.getEnd(),
        replacement,
        name,
        type: isDefault ? "export default" : isExport ? "export" : "local",
      });
    } else if (ts.isFunctionExpression(node)) {
      // Check if it's an assignment to a variable or property like `window.fetch = async function (...) { ... }`
      if (
        node.parent &&
        ts.isBinaryExpression(node.parent) &&
        node.parent.operatorToken.kind === ts.SyntaxKind.EqualsToken &&
        node.parent.right === node &&
        node.body
      ) {
        const isAsync = node.modifiers?.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword);
        const sigStart = content.indexOf("(", node.getStart());
        let sigEnd;
        if (node.type) {
          sigEnd = node.type.getEnd();
        } else {
          sigEnd = content.lastIndexOf(")", node.body.getStart()) + 1;
        }

        const sig = content.slice(sigStart, sigEnd);
        const body = content.slice(node.body.getStart(), node.body.getEnd());
        const replacement = `${isAsync ? "async " : ""}${sig} => ${body}`;

        replacements.push({
          start: node.getStart(),
          end: node.getEnd(),
          replacement,
          name: "anonymous assignment",
          type: "function expression",
        });
      }
    }

    ts.forEachChild(node, visit);
  };

  visit(sf);

  if (replacements.length === 0) {
    return { modified: false, content, count: 0 };
  }

  // Sort replacements descending by start position to prevent offset disruption
  replacements.sort((a, b) => b.start - a.start);

  let newContent = content;
  for (const rep of replacements) {
    newContent = newContent.slice(0, rep.start) + rep.replacement + newContent.slice(rep.end);
  }

  return { modified: true, content: newContent, count: replacements.length, replacements };
};

// Target scan directories and files across the backend
const isApply = process.argv.includes("--apply");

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

// Ensure no duplicates
allFiles = Array.from(new Set(allFiles));

console.log(`🔍 Scanning ${allFiles.length} backend files across dashboard & scripts...`);
let totalTransformedFiles = 0;
let totalFunctionsTransformed = 0;

for (const file of allFiles) {
  const content = fs.readFileSync(file, "utf8");
  const result = transformFileContent(file, content);

  if (result.modified) {
    totalTransformedFiles++;
    totalFunctionsTransformed += result.count;
    const rel = path.relative(dashboardRoot, file);
    console.log(`✓ [${result.count} functions converted] ${rel}`);

    if (isApply) {
      fs.writeFileSync(file, result.content, "utf8");
    }
  }
}

console.log("\n============================================");
console.log(`Mode: ${isApply ? "APPLIED CHANGES" : "DRY-RUN (Pass --apply to write changes)"}`);
console.log(`Total backend files modified: ${totalTransformedFiles}`);
console.log(`Total functions converted: ${totalFunctionsTransformed}`);
console.log("============================================\n");
