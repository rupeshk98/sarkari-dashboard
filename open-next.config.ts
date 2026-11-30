import { defineCloudflareConfig } from "@opennextjs/cloudflare";
// import kvIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/kv-incremental-cache";

export default defineCloudflareConfig({
  // Uncomment after creating and binding NEXT_CACHE_WORKERS_KV in wrangler.jsonc:
  // incrementalCache: kvIncrementalCache,
});
