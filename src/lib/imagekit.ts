/**
 * ImageKit AI & Smart Transformation Utility for Dashboard
 * Decreases image file size (KB/MB) dramatically using ImageKit AI format & visually lossless compression
 * while maintaining 100% crisp visual quality.
 */

export interface ImageKitTransformOptions {
  width?: number;
  height?: number;
  quality?: number | "auto";
  format?: "auto" | "webp" | "avif" | "jpg" | "png";
  crop?: "at_max" | "force" | "pad_resize";
  blur?: number;
}

/**
 * Transforms an ImageKit URL to apply automatic format selection (AVIF/WebP),
 * AI visually-lossless quality compression (q-auto), and optional dimension bounds.
 */
export const optimizeImageKitUrl = (
  url?: string | null,
  options: ImageKitTransformOptions = {}
): string => {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed || !trimmed.includes("ik.imagekit.io")) return trimmed;

  try {
    const parsed = new URL(trimmed);
    const trParts: string[] = [];

    // 1. Next-gen format (AVIF/WebP auto-selection based on browser)
    const format = options.format || "auto";
    trParts.push(`f-${format}`);

    // 2. Intelligent AI quality compression (preserves crisp edges & text with 0 loss)
    const quality = options.quality !== undefined ? options.quality : "auto";
    trParts.push(`q-${quality}`);

    // 3. Responsive dimension constraints
    if (options.width) {
      trParts.push(`w-${options.width}`);
    }
    if (options.height) {
      trParts.push(`h-${options.height}`);
    }

    if (options.crop) {
      trParts.push(`c-${options.crop}`);
    } else if (options.width || options.height) {
      trParts.push("c-at_max");
    }

    if (options.blur) {
      trParts.push(`bl-${options.blur}`);
    }

    const trValue = trParts.join(",");

    // Set or replace transformation query parameter
    parsed.searchParams.set("tr", trValue);

    return parsed.toString();
  } catch {
    // Fallback for non-standard URL strings
    if (trimmed.includes("tr=")) return trimmed;
    const sep = trimmed.includes("?") ? "&" : "?";
    return `${trimmed}${sep}tr=f-auto,q-auto`;
  }
};

/**
 * Generates an optimized crystal-clear thumbnail URL for media library / grid preview.
 */
export const getImageKitThumbnail = (url?: string | null, size = 500): string => {
  return optimizeImageKitUrl(url, {
    width: size,
    crop: "at_max",
    format: "auto",
    quality: "auto",
  });
};

export interface ImageSizePreset {
  key: string;
  name: string;
  tag: string;
  description: string;
  url: string;
}

/**
 * Returns available image size presets for copying or inserting from Media Library.
 */
export const getImageSizePresets = (url: string): ImageSizePreset[] => {
  if (!url || typeof url !== "string") return [];
  const cleanUrl = url.replace(/[?&]tr=[^&]+/, "");

  return [
    {
      key: "optimized",
      name: "AI Web Optimized",
      tag: "Best for Web",
      description: "Auto AVIF/WebP + Lossless Compression",
      url: optimizeImageKitUrl(cleanUrl, { format: "auto", quality: "auto" }),
    },
    {
      key: "large",
      name: "Large Banner",
      tag: "1200px",
      description: "High-resolution banner & header",
      url: optimizeImageKitUrl(cleanUrl, { width: 1200, crop: "at_max", format: "auto", quality: "auto" }),
    },
    {
      key: "medium",
      name: "Medium Content",
      tag: "800px",
      description: "Article content & post body",
      url: optimizeImageKitUrl(cleanUrl, { width: 800, crop: "at_max", format: "auto", quality: "auto" }),
    },
    {
      key: "small",
      name: "Small Preview",
      tag: "400px",
      description: "Card thumbnail & sidebar",
      url: optimizeImageKitUrl(cleanUrl, { width: 400, crop: "at_max", format: "auto", quality: "auto" }),
    },
    {
      key: "thumbnail",
      name: "Square Thumbnail",
      tag: "150×150",
      description: "Compact avatar / icon size",
      url: optimizeImageKitUrl(cleanUrl, { width: 150, height: 150, crop: "at_max", format: "auto", quality: "auto" }),
    },
    {
      key: "original",
      name: "Original Raw",
      tag: "Full Size",
      description: "Uncompressed original upload",
      url: cleanUrl,
    },
  ];
};
