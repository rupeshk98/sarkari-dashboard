import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { cn, formatNumber, getFrontendUrl } from "./utils.ts";

describe("cn (tailwind merge & clsx)", () => {
  it("should merge basic class names", () => {
    assert.strictEqual(cn("px-4", "py-2"), "px-4 py-2");
  });

  it("should resolve tailwind conflict overrides", () => {
    assert.strictEqual(cn("px-2 text-sm", "px-6 text-lg"), "px-6 text-lg");
  });

  it("should handle conditional and falsy expressions", () => {
    const isPrimary = false;
    const isLarge = true;
    assert.strictEqual(
      cn("base-btn", isPrimary && "btn-primary", isLarge && "btn-lg", null, undefined),
      "base-btn btn-lg"
    );
  });
});

describe("formatNumber", () => {
  it("should format numbers with Indian locale numbering system", () => {
    assert.strictEqual(formatNumber(100), "100");
    assert.strictEqual(formatNumber(1000), "1,000");
    assert.strictEqual(formatNumber(100000), "1,00,000");
    assert.strictEqual(formatNumber(5000000), "50,00,000");
  });
});

describe("getFrontendUrl", () => {
  it("should return http://localhost:3000 as default fallback in server environment", () => {
    const originalNextPublicFrontend = process.env.NEXT_PUBLIC_FRONTEND_URL;
    const originalNextPublicSite = process.env.NEXT_PUBLIC_SITE_URL;

    delete process.env.NEXT_PUBLIC_FRONTEND_URL;
    delete process.env.NEXT_PUBLIC_SITE_URL;

    const url = getFrontendUrl();
    assert.strictEqual(url, "http://localhost:3000");

    if (originalNextPublicFrontend) {
      process.env.NEXT_PUBLIC_FRONTEND_URL = originalNextPublicFrontend;
    }
    if (originalNextPublicSite) {
      process.env.NEXT_PUBLIC_SITE_URL = originalNextPublicSite;
    }
  });

  it("should respect NEXT_PUBLIC_FRONTEND_URL environment variable without trailing slash", () => {
    process.env.NEXT_PUBLIC_FRONTEND_URL = "https://fastsarkarialert.com/";
    assert.strictEqual(getFrontendUrl(), "https://fastsarkarialert.com");
    delete process.env.NEXT_PUBLIC_FRONTEND_URL;
  });
});

