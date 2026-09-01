import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => {
  return twMerge(clsx(inputs))
}

export const formatNumber = (num: number): string => {
  return new Intl.NumberFormat("en-IN").format(num);
}

