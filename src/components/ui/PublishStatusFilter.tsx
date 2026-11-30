"use client";

import React from "react";
import { Filter, FileText, CheckCircle2, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type PublishStatus = "all" | "published" | "scheduled" | "draft";

export interface PublishStateItem {
  isDraft?: boolean;
  publishedAt?: Date | string | null;
}

export const getPublishState = (item: PublishStateItem): "draft" | "scheduled" | "published" => {
  if (item.isDraft) return "draft";
  if (item.publishedAt && new Date(item.publishedAt).getTime() > Date.now()) return "scheduled";
  return "published";
};

export const filterByPublishState = <T extends PublishStateItem>(
  items: T[],
  filter: PublishStatus
): T[] => {
  if (filter === "all") return items;
  return items.filter((item) => getPublishState(item) === filter);
};

export const getPublishStateCounts = <T extends PublishStateItem>(items: T[]) => {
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
};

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
    <div className="flex items-center gap-1.5 text-xs border-b border-border/40 pb-3 overflow-x-auto scrollbar-none max-w-full -mx-1 px-1">
      <button
        type="button"
        onClick={() => onChange("all")}
        className={cn(
          "px-3.5 py-1.5 rounded-xl font-semibold transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer text-xs shrink-0",
          value === "all"
            ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
            : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
        )}
      >
        All <span className={cn("px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums", value === "all" ? "bg-white/20 text-white" : "bg-muted text-muted-foreground")}>{counts.all}</span>
      </button>

      <button
        type="button"
        onClick={() => onChange("published")}
        className={cn(
          "px-3.5 py-1.5 rounded-xl font-semibold transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer text-xs shrink-0",
          value === "published"
            ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
            : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
        )}
      >
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
        </span>
        Published <span className={cn("px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums", value === "published" ? "bg-white/20 text-white" : "bg-muted text-muted-foreground")}>{counts.published}</span>
      </button>

      <button
        type="button"
        onClick={() => onChange("scheduled")}
        className={cn(
          "px-3.5 py-1.5 rounded-xl font-semibold transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer text-xs shrink-0",
          value === "scheduled"
            ? "bg-amber-600 text-white shadow-sm shadow-amber-600/20"
            : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
        )}
      >
        <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
        Scheduled <span className={cn("px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums", value === "scheduled" ? "bg-white/20 text-white" : "bg-muted text-muted-foreground")}>{counts.scheduled}</span>
      </button>

      <button
        type="button"
        onClick={() => onChange("draft")}
        className={cn(
          "px-3.5 py-1.5 rounded-xl font-semibold transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer text-xs shrink-0",
          value === "draft"
            ? "bg-zinc-700 text-white shadow-sm shadow-zinc-700/20"
            : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
        )}
      >
        <span className="h-2 w-2 rounded-full bg-zinc-400" />
        Drafts <span className={cn("px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums", value === "draft" ? "bg-white/20 text-white" : "bg-muted text-muted-foreground")}>{counts.draft}</span>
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
      <SelectTrigger className="w-[160px] h-9 text-xs rounded-xl border-border/70 bg-background/80">
        <Filter className="h-3 w-3 mr-1 text-muted-foreground" />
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
      <Badge variant="outline" className="bg-zinc-500/10 text-zinc-500 dark:text-zinc-400 border-zinc-500/25 text-[10.5px] font-semibold px-2.5 py-0.5 gap-1.5 rounded-lg shadow-2xs">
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
        className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10.5px] font-semibold px-2.5 py-0.5 gap-1.5 rounded-lg shadow-2xs"
        title={item.publishedAt ? `Scheduled for ${new Date(item.publishedAt).toLocaleString()}` : "Scheduled"}
      >
        <Clock className="h-3 w-3 animate-pulse" />
        Scheduled {formattedDate ? `(${formattedDate})` : ""}
      </Badge>
    );
  }

  return (
    <Badge variant="outline" className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10.5px] font-semibold px-2.5 py-0.5 gap-1.5 rounded-lg shadow-2xs">
      <CheckCircle2 className="h-3 w-3" />
      Published
    </Badge>
  );
};
