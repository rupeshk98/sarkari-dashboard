/**
 * Utility for sorting job listings in decreasing order according to their Last Date to Apply (lastDate).
 */

export function parseLastDateToTimestamp(lastDate?: string | null): number {
  if (!lastDate || typeof lastDate !== "string") return 0;
  const cleaned = lastDate.trim();
  if (!cleaned) return 0;

  // Ignore non-date keywords
  if (/^(as per|coming|soon|notify|update|check|various|rules|see|n\/a|na|tba|available)/i.test(cleaned)) {
    return 0;
  }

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
    return parsedOrdinal;
  }

  // 4. Standard Date.parse
  const directParse = Date.parse(cleaned);
  if (!isNaN(directParse) && directParse > 0) {
    return directParse;
  }

  return 0;
}

/**
 * Sorts an array of job items in decreasing order (descending) by lastDate.
 * Items with valid future/latest last dates appear first, followed by non-date entries
 * which are sorted by createdAt descending.
 */
export function sortJobsByLastDateDesc<T extends { lastDate?: string | null; createdAt?: string | Date | null }>(
  items: T[]
): T[] {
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
}
