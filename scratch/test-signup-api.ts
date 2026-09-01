import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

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

async function test() {
  console.log("Testing auth handler directly...");
  try {
    const { auth } = await import("../src/lib/auth");
    const req = new Request("http://localhost:3001/api/auth/sign-up/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: "test-auth@gmail.com",
        password: "Password123!",
        name: "Test User",
      }),
    });
    const res = await auth.handler(req);
    console.log("Status:", res.status);
    console.log("Headers:", Object.fromEntries(res.headers.entries()));
    const body = await res.text();
    console.log("Body:", body);
  } catch (err) {
    console.error("Error testing auth handler:", err);
  }
}

test();
