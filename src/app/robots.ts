import type { MetadataRoute } from "next";

/**
 * Configure robots.txt for the admin dashboard backend.
 * Disallows search engine crawlers from indexing any admin pages or backend APIs.
 */
const robots = (): MetadataRoute.Robots => {
  return {
    rules: {
      userAgent: "*",
      disallow: "/",
    },
  };
};

export default robots;
