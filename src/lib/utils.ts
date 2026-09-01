import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => {
  return twMerge(clsx(inputs));
};

const numberFormatter = new Intl.NumberFormat("en-IN");

export const formatNumber = (num: number): string => {
  return numberFormatter.format(num);
};

export const getFrontendUrl = (): string => {
  if (process.env.NEXT_PUBLIC_FRONTEND_URL) {
    return process.env.NEXT_PUBLIC_FRONTEND_URL.replace(/\/$/, "");
  }
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  }

  if (typeof window !== "undefined") {
    const hostname = window.location.hostname;
    const protocol = window.location.protocol;

    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return "http://localhost:3000";
    }

    if (hostname.includes("sarkari-dashboard.vercel.app")) {
      return "https://sarkari-career.vercel.app";
    }

    if (hostname.startsWith("admin.") || hostname.startsWith("dashboard.")) {
      const mainDomain = hostname.replace(/^(admin\.|dashboard\.)/, "");
      return `${protocol}//${mainDomain}`;
    }

    return "https://www.fastsarkarialert.com";
  }

  return "https://www.fastsarkarialert.com";
};
