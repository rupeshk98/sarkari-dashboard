"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  Filter,
  Plus,
  Pencil,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  X,
  FileText,
  RefreshCw,
  Copy,
  Calendar,
  Layers,
  CheckCircle2,
  TrendingUp,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { statusColors } from "@/data/constants";
import { toast } from "sonner";
import { cn, formatNumber } from "@/lib/utils";
import { format } from "date-fns";
import type { BlogPost } from "@prisma/client";
import {
  PublishStatusTabs,
  PublishStatusSelect,
  PublishStatusBadge,
  getPublishStateCounts,
  filterByPublishState,
  type PublishStatus,
} from "@/components/ui/PublishStatusFilter";
import { ViewDetailsModal } from "@/components/ui/ViewDetailsModal";

const Blogs = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams ? searchParams.get("search") || "" : "";
  const [search, setSearch] = useState(query);

  useEffect(() => {
    setSearch(searchParams ? searchParams.get("search") || "" : "");
  }, [searchParams]);

  const [items, setItems] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [publishStatusFilter, setPublishStatusFilter] = useState<PublishStatus>("all");
  const [statesList, setStatesList] = useState<any[]>([]);
  const [sortField, setSortField] = useState<keyof BlogPost>("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);

  // Dialog States
  const [selectedItem, setSelectedItem] = useState<BlogPost | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const itemsPerPage = 20;

  const fetchBlogsAndStates = async (isManualRefresh: boolean = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    else setLoading(true);

    try {
      const [blogRes, stateRes] = await Promise.all([
        fetch("/api/blogs"),
        fetch("/api/states"),
      ]);

      if (blogRes.ok) {
        const data = await blogRes.json();
        setItems(Array.isArray(data) ? data : []);
      } else {
        throw new Error("Failed to fetch blogs");
      }

      if (stateRes.ok) {
        const stateData = await stateRes.json();
        setStatesList(Array.isArray(stateData) ? stateData : []);
      }

      if (isManualRefresh) {
        toast.success("Blog posts reloaded!");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to load blogs");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBlogsAndStates();
  }, []);

  const handleDeleteBlog = async () => {
    if (!selectedItem) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/blogs?id=${selectedItem.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete blog post");
      }
      toast.success("Blog post deleted successfully");
      setItems((prev) => prev.filter((i) => i.id !== selectedItem.id));
      setDeleteDialogOpen(false);
      setSelectedItem(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete blog post");
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenAdd = () => {
    router.push("/blogs/create");
  };

  const handleOpenEdit = (item: BlogPost) => {
    router.push(`/blogs/${item.slug}/edit`);
  };

  const copyToClipboard = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success(`Copied ${label} to clipboard!`);
  };

  const safeFormatDate = (dateStr: any, formatPattern: string = "dd MMM, yyyy", fallback: string = "—") => {
    if (!dateStr || String(dateStr).trim() === "") return fallback;
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return String(dateStr);
      return format(d, formatPattern);
    } catch {
      return String(dateStr);
    }
  };

  const counts = getPublishStateCounts(items);

  // Quick KPI telemetry stats
  const kpiStats = useMemo(() => {
    const total = items.length;
    const published = items.filter((b) => !b.isDraft && b.visibility === "public").length;
    const categoriesCount = new Set(items.map((b) => b.category).filter(Boolean)).size;
    const totalViews = items.reduce((acc, curr) => acc + (curr.views || 0), 0);
    return { total, published, categoriesCount, totalViews };
  }, [items]);

  // Distinct categories from existing blogs
  const distinctCategories = useMemo(() => {
    return Array.from(new Set(items.map((item) => item.category).filter(Boolean)));
  }, [items]);

  const filteredItems = useMemo(() => {
    return filterByPublishState(items, publishStatusFilter)
      .filter((item) => {
        const matchSearch =
          search.trim() === "" ||
          item.title.toLowerCase().includes(search.toLowerCase()) ||
          item.slug.toLowerCase().includes(search.toLowerCase()) ||
          (item.category && item.category.toLowerCase().includes(search.toLowerCase()));
        const matchCategory =
          categoryFilter === "all" ||
          (item.category && item.category.toUpperCase() === categoryFilter.toUpperCase());
        const matchStatus =
          statusFilter === "all" ||
          (statusFilter === "BLANK"
            ? !item.status || item.status === ""
            : item.status && item.status.toUpperCase() === statusFilter.toUpperCase());
        const matchState = stateFilter === "all" || item.state === stateFilter;
        return matchSearch && matchCategory && matchStatus && matchState;
      })
      .sort((a, b) => {
        const valA = a[sortField] ?? "";
        const valB = b[sortField] ?? "";
        if (valA < valB) return sortDir === "asc" ? -1 : 1;
        if (valA > valB) return sortDir === "asc" ? 1 : -1;
        return 0;
      });
  }, [items, publishStatusFilter, search, categoryFilter, statusFilter, stateFilter, sortField, sortDir]);

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
  const paginatedItems = useMemo(() => {
    return filteredItems.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );
  }, [filteredItems, currentPage, itemsPerPage]);

  const toggleSort = (field: keyof BlogPost) => {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  const isAnyFilterActive =
    search.trim() !== "" ||
    categoryFilter !== "all" ||
    statusFilter !== "all" ||
    stateFilter !== "all" ||
    publishStatusFilter !== "all";

  const clearAllFilters = () => {
    setSearch("");
    setCategoryFilter("all");
    setStatusFilter("all");
    setStateFilter("all");
    setPublishStatusFilter("all");
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* ── 1. Hero Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                Blog Posts
              </h1>
              <Badge variant="outline" className="text-xs font-normal bg-muted/50 border-border text-muted-foreground">
                Articles & Editorial
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Create, update, and manage informative blogs, career guides, and exam preparation tips
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchBlogsAndStates(true)}
            disabled={isRefreshing}
            className="h-9 px-3 rounded-lg border-border hover:bg-muted text-xs font-medium gap-1.5"
            title="Reload list"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")}
            />
            <span className="hidden sm:inline">Refresh</span>
          </Button>

          <Button
            size="sm"
            onClick={handleOpenAdd}
            className="h-9 px-3.5 rounded-lg text-xs font-medium gap-1.5 shadow-none"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Blog Post
          </Button>
        </div>
      </div>

      {/* ── 2. Telemetry KPI Cards ────────────────────────────────────────── */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {/* Total Articles */}
        <div className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Articles</span>
            <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-semibold tracking-tight tabular-nums mt-1 text-foreground">
            {formatNumber(kpiStats.total)}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Editorial posts drafted</p>
        </div>

        {/* Live Published */}
        <div className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Public & Live</span>
            <div className="h-9 w-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-semibold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
            {formatNumber(kpiStats.published)}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Active on public website</p>
        </div>

        {/* Categories Topics */}
        <div className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Topics & Categories</span>
            <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <BookOpen className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-semibold tracking-tight text-foreground tabular-nums mt-1">
            {formatNumber(kpiStats.categoriesCount)}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Unique editorial topics</p>
        </div>

        {/* Reader Views */}
        <div className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Reader Views</span>
            <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Eye className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-semibold tracking-tight text-foreground tabular-nums mt-1">
            {formatNumber(kpiStats.totalViews)}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
            <TrendingUp className="h-3 w-3 text-emerald-500" />
            Aggregated article reads
          </p>
        </div>
      </div>

      {/* ── 3. Filters & Search Controls ──────────────────────────────────── */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-3.5">
        <PublishStatusTabs
          value={publishStatusFilter}
          onChange={(val) => {
            setPublishStatusFilter(val);
            setCurrentPage(1);
          }}
          counts={counts}
        />

        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search blog by title, category, or slug..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-9 pr-8 h-9 rounded-lg bg-background border-border text-sm"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <PublishStatusSelect
              value={publishStatusFilter}
              onChange={(val) => {
                setPublishStatusFilter(val);
                setCurrentPage(1);
              }}
              counts={counts}
            />

            {/* Category Select */}
            <Select
              value={categoryFilter}
              onValueChange={(val) => {
                setCategoryFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-[145px] h-9 text-xs rounded-lg border-border bg-background">
                <Layers className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {distinctCategories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Status Select */}
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-[125px] h-9 text-xs rounded-lg border-border bg-background">
                <Filter className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="NEW">New</SelectItem>
                <SelectItem value="OUT">Out / Released</SelectItem>
                <SelectItem value="UPDATE">Update</SelectItem>
                <SelectItem value="NOTICE">Notice</SelectItem>
                <SelectItem value="SOON">Soon</SelectItem>
                <SelectItem value="BLANK">No Status</SelectItem>
              </SelectContent>
            </Select>

            {/* State Select */}
            <Select
              value={stateFilter}
              onValueChange={(val) => {
                setStateFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-[135px] h-9 text-xs rounded-lg border-border bg-background">
                <Filter className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                <SelectValue placeholder="State" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All States</SelectItem>
                <SelectItem value="all-india">All India</SelectItem>
                {statesList
                  .filter((s) => s.slug !== "all-india")
                  .map((s) => (
                    <SelectItem key={s.id} value={s.slug}>
                      {s.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>

            {isAnyFilterActive && (
              <Button
                variant="ghost"
                size="sm"
                className="h-9 px-2.5 rounded-lg text-xs font-medium text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                onClick={clearAllFilters}
              >
                <X className="h-3.5 w-3.5 mr-1" /> Clear
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* ── 4. Enhanced Data Table ────────────────────────────────────────── */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th
                  className="text-left font-medium text-xs text-muted-foreground py-3 px-4 cursor-pointer select-none hover:text-foreground transition-colors"
                  onClick={() => toggleSort("title")}
                >
                  <div className="flex items-center gap-1.5">
                    Blog Details <ArrowUpDown className="h-3 w-3" />
                  </div>
                </th>
                <th className="text-left font-medium text-xs text-muted-foreground py-3 px-3">
                  Publish State
                </th>
                <th
                  className="text-left font-medium text-xs text-muted-foreground py-3 px-3 cursor-pointer select-none hover:text-foreground transition-colors"
                  onClick={() => toggleSort("category")}
                >
                  <div className="flex items-center gap-1.5">
                    Category <ArrowUpDown className="h-3 w-3" />
                  </div>
                </th>
                <th className="text-left font-medium text-xs text-muted-foreground py-3 px-3">
                  State
                </th>
                <th
                  className="text-left font-medium text-xs text-muted-foreground py-3 px-3 cursor-pointer select-none hover:text-foreground transition-colors"
                  onClick={() => toggleSort("status")}
                >
                  <div className="flex items-center gap-1.5">
                    Status <ArrowUpDown className="h-3 w-3" />
                  </div>
                </th>
                <th
                  className="text-left font-medium text-xs text-muted-foreground py-3 px-3 cursor-pointer select-none hover:text-foreground transition-colors"
                  onClick={() => toggleSort("createdAt")}
                >
                  <div className="flex items-center gap-1.5">
                    Published Date <ArrowUpDown className="h-3 w-3" />
                  </div>
                </th>
                <th
                  className="text-right font-medium text-xs text-muted-foreground py-3 px-3 cursor-pointer select-none hover:text-foreground transition-colors"
                  onClick={() => toggleSort("views")}
                >
                  <div className="flex items-center gap-1.5 justify-end">
                    Views <ArrowUpDown className="h-3 w-3" />
                  </div>
                </th>
                <th className="text-right font-medium text-xs text-muted-foreground py-3 px-4">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-20 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <span className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                      <span className="text-xs font-medium">
                        Loading blog posts...
                      </span>
                    </div>
                  </td>
                </tr>
              ) : paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2 max-w-sm mx-auto">
                      <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center text-muted-foreground">
                        <FileText className="h-5 w-5" />
                      </div>
                      <p className="font-medium text-foreground text-sm">No blog posts found</p>
                      <p className="text-xs text-muted-foreground">
                        Try adjusting your search criteria, clearing active filters, or add a new article.
                      </p>
                      {isAnyFilterActive && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-2 text-xs font-medium rounded-lg"
                          onClick={clearAllFilters}
                        >
                          Clear All Filters
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedItems.map((item) => {
                  const stateObj = statesList.find((s) => s.slug === item.state);

                  return (
                    <tr
                      key={item.id}
                      className="group hover:bg-muted/40 transition-colors"
                    >
                      {/* 1. Blog Details */}
                      <td className="py-3 px-4 max-w-[300px]">
                        <div className="flex flex-col gap-0.5">
                          <span
                            className="font-medium text-foreground group-hover:text-primary transition-colors cursor-pointer line-clamp-2 leading-snug"
                            onClick={() => handleOpenEdit(item)}
                            title={item.title}
                          >
                            {item.title}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-muted-foreground font-mono truncate max-w-[200px]">
                              /blog/{item.slug}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                copyToClipboard(
                                  `https://fastsarkarialert.com/blog/${item.slug}`,
                                  "Public URL"
                                );
                              }}
                              className="text-muted-foreground hover:text-foreground opacity-60 hover:opacity-100 transition-opacity"
                              title="Copy public link"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* 2. Publish State */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <PublishStatusBadge item={item} />
                      </td>

                      {/* 3. Category */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className="bg-muted/50 border-border text-foreground font-medium text-xs px-2 py-0.5 rounded-md capitalize"
                        >
                          {item.category || "General"}
                        </Badge>
                      </td>

                      {/* 4. State */}
                      <td className="py-3 px-3 whitespace-nowrap text-xs text-muted-foreground">
                        {item.state === "all-india"
                          ? "All India"
                          : stateObj?.name || item.state || "—"}
                      </td>

                      {/* 5. Status */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {item.status ? (
                          <div
                            className={cn(
                              "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border",
                              statusColors[item.status.toUpperCase()] ||
                                "bg-muted/70 text-foreground border-border"
                            )}
                          >
                            <div className="h-1.5 w-1.5 rounded-full bg-current" />
                            {item.status}
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">None</span>
                        )}
                      </td>

                      {/* 6. Created Date */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5 text-muted-foreground/70" />
                          <span>{safeFormatDate(item.createdAt, "dd MMM, yyyy")}</span>
                        </div>
                      </td>

                      {/* 7. Views */}
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 text-xs tabular-nums text-foreground/80 font-medium">
                          <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                          {formatNumber(item.views || 0)}
                        </div>
                      </td>

                      {/* 8. Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
                            onClick={() => {
                              setSelectedItem(item);
                              setViewDialogOpen(true);
                            }}
                            title="Quick View Details"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
                            onClick={() => handleOpenEdit(item)}
                            title="Edit Article"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-500/10"
                            onClick={() => {
                              setSelectedItem(item);
                              setDeleteDialogOpen(true);
                            }}
                            title="Delete Article"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && filteredItems.length > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 border-t border-border/40 bg-muted/20 gap-3">
            <span className="text-xs text-muted-foreground">
              Showing{" "}
              <span className="font-medium text-foreground">
                {(currentPage - 1) * itemsPerPage + 1}
              </span>{" "}
              to{" "}
              <span className="font-medium text-foreground">
                {Math.min(currentPage * itemsPerPage, filteredItems.length)}
              </span>{" "}
              of{" "}
              <span className="font-medium text-foreground">
                {filteredItems.length}
              </span>{" "}
              entries
            </span>

            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-lg border-border hover:bg-muted disabled:opacity-40"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter((page) => {
                  if (totalPages <= 5) return true;
                  if (page === 1 || page === totalPages) return true;
                  return Math.abs(page - currentPage) <= 1;
                })
                .map((page, index, arr) => {
                  const prevPage = arr[index - 1];
                  const showEllipsis = prevPage && page - prevPage > 1;

                  return (
                    <div key={page} className="flex items-center">
                      {showEllipsis && (
                        <span className="px-1 text-xs text-muted-foreground">…</span>
                      )}
                      <Button
                        variant={currentPage === page ? "default" : "outline"}
                        size="icon"
                        className={cn(
                          "h-8 w-8 text-xs font-medium rounded-lg",
                          currentPage !== page && "border-border hover:bg-muted"
                        )}
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </Button>
                    </div>
                  );
                })}

              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-lg border-border hover:bg-muted disabled:opacity-40"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages || totalPages === 0}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* ── 5. View Details Modal ─────────────────────────────────────────── */}
      <ViewDetailsModal
        open={viewDialogOpen}
        onOpenChange={setViewDialogOpen}
        item={selectedItem}
        type="blog"
        editPath={selectedItem ? `/blogs/${selectedItem.slug}/edit` : undefined}
      />

      {/* ── 6. Delete Confirmation Dialog ─────────────────────────────────── */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-md rounded-xl">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="h-9 w-9 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center">
                <Trash2 className="h-4 w-4" />
              </div>
              <DialogTitle className="text-base font-semibold">
                Delete Blog Post
              </DialogTitle>
            </div>
            <DialogDescription className="text-sm text-muted-foreground leading-relaxed">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-foreground">
                "{selectedItem?.title}"
              </span>
              ? This action cannot be undone and will permanently remove this article from the website and search engines.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button
              variant="outline"
              className="rounded-lg text-xs font-medium h-9"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="rounded-lg text-xs font-medium h-9"
              onClick={handleDeleteBlog}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Confirm Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Blogs;
