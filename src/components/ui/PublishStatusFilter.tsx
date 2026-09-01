"use client";

import React from "react";
import { Filter, Calendar, FileText, CheckCircle2, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type PublishStatus = "all" | "published" | "scheduled" | "draft";

export interface PublishStateItem {
  isDraft?: boolean;
  publishedAt?: Date | string | null;
}

export function getPublishState(item: PublishStateItem): "draft" | "scheduled" | "published" {
  if (item.isDraft) return "draft";
  if (item.publishedAt && new Date(item.publishedAt).getTime() > Date.now()) return "scheduled";
  return "published";
}

export function filterByPublishState<T extends PublishStateItem>(
  items: T[],
  filter: PublishStatus
): T[] {
  if (filter === "all") return items;
  return items.filter((item) => getPublishState(item) === filter);
}

export function getPublishStateCounts<T extends PublishStateItem>(items: T[]) {
  let published = 0;
  let scheduled = 0;
  let draft = 0;

  for (const item of items) {
    const state = getPublishState(item);
    if (state === "published") published++;
    else if (state === "scheduled") scheduled++;
    else if (state === "draft") draft++;
  }

  return {
    all: items.length,
    published,
    scheduled,
    draft,
  };
}

interface PublishStatusTabsProps {
  value: PublishStatus;
  onChange: (value: PublishStatus) => void;
  counts: { all: number; published: number; scheduled: number; draft: number };
}

export const PublishStatusTabs: React.FC<PublishStatusTabsProps> = ({
  value,
  onChange,
  counts,
}) => {
  return (
    <div className="flex items-center gap-1 text-xs border-b border-border/40 pb-2.5 overflow-x-auto">
      <button
        type="button"
        onClick={() => onChange("all")}
        className={cn(
          "px-3 py-1 rounded-md font-medium transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer",
          value === "all"
            ? "bg-primary text-primary-foreground shadow-xs font-semibold"
            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
        )}
      >
        All <span className="opacity-70 text-[11px]">({counts.all})</span>
      </button>

      <button
        type="button"
        onClick={() => onChange("published")}
        className={cn(
          "px-3 py-1 rounded-md font-medium transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer",
          value === "published"
            ? "bg-emerald-600 text-white shadow-xs font-semibold"
            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
        )}
      >
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
        Published <span className="opacity-70 text-[11px]">({counts.published})</span>
      </button>

      <button
        type="button"
        onClick={() => onChange("scheduled")}
        className={cn(
          "px-3 py-1 rounded-md font-medium transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer",
          value === "scheduled"
            ? "bg-amber-600 text-white shadow-xs font-semibold"
            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
        )}
      >
        <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
        Scheduled <span className="opacity-70 text-[11px]">({counts.scheduled})</span>
      </button>

      <button
        type="button"
        onClick={() => onChange("draft")}
        className={cn(
          "px-3 py-1 rounded-md font-medium transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer",
          value === "draft"
            ? "bg-zinc-600 text-white shadow-xs font-semibold"
            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
        )}
      >
        <span className="h-2 w-2 rounded-full bg-zinc-400" />
        Drafts <span className="opacity-70 text-[11px]">({counts.draft})</span>
      </button>
    </div>
  );
};

interface PublishStatusSelectProps {
  value: PublishStatus;
  onChange: (value: PublishStatus) => void;
  counts: { all: number; published: number; scheduled: number; draft: number };
}

export const PublishStatusSelect: React.FC<PublishStatusSelectProps> = ({
  value,
  onChange,
  counts,
}) => {
  return (
    <Select value={value} onValueChange={(val) => onChange(val as PublishStatus)}>
      <SelectTrigger className="w-[160px] h-9 text-xs">
        <Filter className="h-3 w-3 mr-1" />
        <SelectValue placeholder="Publish Status" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All Publish Status</SelectItem>
        <SelectItem value="published">Published ({counts.published})</SelectItem>
        <SelectItem value="scheduled">Scheduled ({counts.scheduled})</SelectItem>
        <SelectItem value="draft">Draft ({counts.draft})</SelectItem>
      </SelectContent>
    </Select>
  );
};

interface PublishStatusBadgeProps {
  item: PublishStateItem;
}

export const PublishStatusBadge: React.FC<PublishStatusBadgeProps> = ({ item }) => {
  const state = getPublishState(item);

  if (state === "draft") {
    return (
      <Badge variant="outline" className="bg-zinc-500/10 text-zinc-400 border-zinc-500/30 text-[10px] font-medium px-2 py-0.5 gap-1">
        <FileText className="h-3 w-3" />
        Draft
      </Badge>
    );
  }

  if (state === "scheduled") {
    const formattedDate = item.publishedAt
      ? new Date(item.publishedAt).toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";

    return (
      <Badge
        variant="outline"
        className="bg-amber-500/15 text-amber-500 border-amber-500/30 text-[10px] font-medium px-2 py-0.5 gap-1"
        title={item.publishedAt ? `Scheduled for ${new Date(item.publishedAt).toLocaleString()}` : "Scheduled"}
      >
        <Clock className="h-3 w-3 animate-pulse" />
        Scheduled {formattedDate ? `(${formattedDate})` : ""}
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="bg-emerald-500/15 text-emerald-500 border-emerald-500/30 text-[10px] font-medium px-2 py-0.5 gap-1">
      <CheckCircle2 className="h-3 w-3" />
      Published
    </Badge>
  );
};
