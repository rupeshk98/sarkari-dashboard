import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getCorsHeaders, handleOptionsResponse } from "./cors.ts";

describe("getCorsHeaders", () => {
  it("should return default allow-all origin when no request is passed", () => {
    const headers = getCorsHeaders();
    assert.strictEqual(headers["Access-Control-Allow-Origin"], "*");
    assert.strictEqual(headers["Access-Control-Allow-Methods"], "GET, POST, PUT, DELETE, OPTIONS");
    assert.strictEqual(headers["Access-Control-Max-Age"], "86400");
  });

  it("should reflect trusted localhost origin", () => {
    const req = new Request("http://localhost:3001/api/public/categories", {
      headers: { origin: "http://localhost:3000" },
    });
    const headers = getCorsHeaders(req);
    assert.strictEqual(headers["Access-Control-Allow-Origin"], "http://localhost:3000");
  });

  it("should reflect trusted vercel.app preview origin", () => {
    const req = new Request("http://localhost:3001/api/public/categories", {
      headers: { origin: "https://preview-deploy.vercel.app" },
    });
    const headers = getCorsHeaders(req);
    assert.strictEqual(headers["Access-Control-Allow-Origin"], "https://preview-deploy.vercel.app");
  });

  it("should fallback to wildcard * for untrusted untrusted external origin", () => {
    const req = new Request("http://localhost:3001/api/public/categories", {
      headers: { origin: "https://malicious-site.example.com" },
    });
    const headers = getCorsHeaders(req);
    assert.strictEqual(headers["Access-Control-Allow-Origin"], "*");
  });
});

describe("handleOptionsResponse", () => {
  it("should return a 204 No Content response with CORS headers", () => {
    const req = new Request("http://localhost:3001/api/public/categories", {
      method: "OPTIONS",
      headers: { origin: "http://localhost:3000" },
    });
    const response = handleOptionsResponse(req);
    assert.strictEqual(response.status, 204);
    assert.strictEqual(
      response.headers.get("Access-Control-Allow-Origin"),
      "http://localhost:3000"
    );
    assert.strictEqual(
      response.headers.get("Access-Control-Allow-Methods"),
      "GET, POST, PUT, DELETE, OPTIONS"
    );
  });
});

