/**
 * Utility for sorting job listings in decreasing order according to their Last Date to Apply (lastDate).
 */

export const parseLastDateToTimestamp = (lastDate?: string | null): number => {
  if (!lastDate || typeof lastDate !== "string") return 0;
  let cleaned = lastDate.trim();
  if (!cleaned) return 0;

  // Ignore non-date keywords
  if (/^(as per|coming|soon|notify|update|check|various|rules|see|n\/a|na|tba|available)/i.test(cleaned)) {
    return 0;
  }

  // Strip common label prefixes like "Last Date:", "Apply Till:", "Extended to:"
  cleaned = cleaned.replace(/^(last\s*date\s*[:\s]*|apply\s*till\s*[:\s]*|extended\s*(to\s*)?[:\s]*)/i, "").trim();

  // 1. DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY
  const ddmmyyyy = cleaned.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (ddmmyyyy) {
    const day = parseInt(ddmmyyyy[1], 10);
    const month = parseInt(ddmmyyyy[2], 10) - 1;
    const year = parseInt(ddmmyyyy[3], 10);
    const parsedDate = new Date(year, month, day, 23, 59, 59);
    if (!isNaN(parsedDate.getTime())) {
      return parsedDate.getTime();
    }
  }

  // 2. YYYY-MM-DD or YYYY/MM/DD
  const yyyymmdd = cleaned.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (yyyymmdd) {
    const year = parseInt(yyyymmdd[1], 10);
    const month = parseInt(yyyymmdd[2], 10) - 1;
    const day = parseInt(yyyymmdd[3], 10);
    const parsedDate = new Date(year, month, day, 23, 59, 59);
    if (!isNaN(parsedDate.getTime())) {
      return parsedDate.getTime();
    }
  }

  // 3. "30th September 2026", "25 August 2026", "15-Aug-2026"
  const cleanOrdinal = cleaned.replace(/(\d+)(st|nd|rd|th)/i, "$1").replace(/-/g, " ");
  const parsedOrdinal = Date.parse(cleanOrdinal);
  if (!isNaN(parsedOrdinal) && parsedOrdinal > 0) {
    const d = new Date(parsedOrdinal);
    d.setHours(23, 59, 59, 999);
    return d.getTime();
  }

  // 4. Standard Date.parse
  const directParse = Date.parse(cleaned);
  if (!isNaN(directParse) && directParse > 0) {
    const d = new Date(directParse);
    d.setHours(23, 59, 59, 999);
    return d.getTime();
  }

  return 0;
};

/**
 * Sorts an array of job items in decreasing order (descending) by lastDate.
 * Items with valid future/latest last dates appear first, followed by non-date entries
 * which are sorted by createdAt descending.
 */
export const sortJobsByLastDateDesc = <T extends { lastDate?: string | null; createdAt?: string | Date | null }>(
  items: T[]
): T[] => {
  if (!Array.isArray(items)) return [];
  return [...items].sort((a, b) => {
    const timeB = parseLastDateToTimestamp(b.lastDate);
    const timeA = parseLastDateToTimestamp(a.lastDate);

    if (timeB > 0 && timeA > 0) {
      if (timeB !== timeA) {
        return timeB - timeA; // Decreasing: latest last date first
      }
    } else if (timeB > 0 && timeA === 0) {
      return 1; // b (valid date) comes before a (no date)
    } else if (timeA > 0 && timeB === 0) {
      return -1; // a (valid date) comes before b (no date)
    }

    const createdB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    const createdA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    return createdB - createdA;
  });
};

/**
 * Automatically computes job status based on Current Date and "Last Date to Apply".
 *
 * Rules:
 * - diffDays < 0: Deadline passed -> "Closed"
 * - diffDays <= 1: 0 to 1 day / 24-48h left -> "ALERT" (Last-date urgency alert)
 * - diffDays <= 5: 2 to 5 days left -> "Closing Soon" (Application deadline approaching)
 * - Recently published (<= 3 days) -> "NEW" (Brand new notification just published)
 * - Otherwise -> "Apply Online" (Application window is open and active)
 */
export const computeAutoJobStatus = (
  job: {
    lastDate?: string | null;
    createdAt?: string | Date | null;
    publishedAt?: string | Date | null;
    status?: string | null;
  },
  nowTimestamp: number = Date.now()
): string => {
  const targetLastDate = parseLastDateToTimestamp(job.lastDate);

  if (targetLastDate > 0) {
    // If the deadline timestamp has already passed, the job is strictly Closed
    if (targetLastDate < nowTimestamp) {
      return "Closed";
    }

    const diffDays = Math.ceil((targetLastDate - nowTimestamp) / (1000 * 60 * 60 * 24));

    // 1. Deadline passed -> Closed
    if (diffDays <= 0) {
      return "Closed";
    }

    // 2. ALERT: Last-date urgency alert (0 to 1 day remaining)
    if (diffDays <= 1) {
      return "ALERT";
    }

    // 3. Closing Soon: Deadline approaching within 2 to 5 days
    if (diffDays <= 5) {
      return "Closing Soon";
    }
  }

  // 4. NEW: Brand new notification just published (within 3 days of publish/creation)
  const createdDate = job.publishedAt || job.createdAt;
  if (createdDate) {
    const createdTimestamp = new Date(createdDate).getTime();
    if (!isNaN(createdTimestamp) && createdTimestamp > 0) {
      const daysSinceCreated = (nowTimestamp - createdTimestamp) / (1000 * 60 * 60 * 24);
      if (daysSinceCreated >= 0 && daysSinceCreated <= 3) {
        return "NEW";
      }
    }
  }

  // Preserve manual administrative overrides if not closing soon
  const manual = (job.status || "").trim();
  if (manual.toUpperCase() === "REOPEN" || manual.toUpperCase() === "REVISED") {
    return manual;
  }

  // 5. Apply Online: The vacancy application window is open and active
  return "Apply Online";
};
