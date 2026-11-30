import { defineCloudflareConfig } from "@opennextjs/cloudflare";
// import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";

const config = defineCloudflareConfig({
  // Uncomment after creating and binding NEXT_CACHE_WORKERS_KV in wrangler.jsonc:
  // incrementalCache: kvIncrementalCache,
});

export default {
  ...config,
  buildCommand: "npm run build:next",
};

