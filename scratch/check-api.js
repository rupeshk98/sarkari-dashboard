import fs from "fs";
import path from "path";

const main = async () => {
  const logPath = path.resolve(process.cwd(), "scratch/api-debug.log");
  let output = `API Debug Log - ${new Date().toISOString()}\n\n`;

  try {
    output += "Fetching http://localhost:3000/api/categories...\n";
    const res = await fetch("http://localhost:3000/api/categories");
    output += `Status: ${res.status} ${res.statusText}\n`;
    output += `Headers: ${JSON.stringify(Object.fromEntries(res.headers.entries()), null, 2)}\n`;
    const text = await res.text();
    output += `Body: ${text}\n`;
  } catch (err) {
    output += `Error: ${err.message}\nStack: ${err.stack}\n`;
  }

  fs.writeFileSync(logPath, output, "utf-8");
  console.log("Logged results to scratch/api-debug.log");
}

main();
