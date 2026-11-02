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
  Sparkles,
  RefreshCw,
  Copy,
  Calendar,
  Layers,
  TrendingUp,
  ExternalLink,
  Globe,
  FileText,
  Landmark,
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
import {
  PublishStatusTabs,
  PublishStatusSelect,
  PublishStatusBadge,
  getPublishStateCounts,
  filterByPublishState,
  type PublishStatus,
} from "@/components/ui/PublishStatusFilter";
import { ViewDetailsModal } from "@/components/ui/ViewDetailsModal";

interface Scholarship {
  id: string;
  title: string;
  slug: string;
  provider: string;
  lastDate: string;
  status: string;
  applyLink: string;
  views: number;
  description: string | null;
  officialWebsite: string | null;
  telegramLink: string | null;
  whatsappLink: string | null;
  notificationPdf: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  category?: string;
  state?: string;
  isDraft?: boolean;
  visibility?: string;
  publishedAt?: Date | string | null;
  createdAt: string;
  updatedAt: string;
}

const Scholarships = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams ? searchParams.get("search") || "" : "";
  const [search, setSearch] = useState(query);

  useEffect(() => {
    setSearch(searchParams ? searchParams.get("search") || "" : "");
  }, [searchParams]);

  const [items, setItems] = useState<Scholarship[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [publishStatusFilter, setPublishStatusFilter] = useState<PublishStatus>("all");
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [statesList, setStatesList] = useState<any[]>([]);
  const [sortField, setSortField] = useState<keyof Scholarship>("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);

  // Dialog States
  const [selectedItem, setSelectedItem] = useState<Scholarship | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const itemsPerPage = 20;

  const fetchScholarshipsAndLookups = async (isManualRefresh: boolean = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    else setLoading(true);

    try {
      const [schRes, catRes, stateRes] = await Promise.all([
        fetch("/api/scholarships"),
        fetch("/api/categories"),
        fetch("/api/states"),
      ]);

      if (schRes.ok) {
        const data = await schRes.json();
        setItems(Array.isArray(data) ? data : []);
      } else {
        throw new Error("Failed to fetch scholarships");
      }

      if (catRes.ok) {
        const catData = await catRes.json();
        setCategoriesList(Array.isArray(catData) ? catData : []);
      }

      if (stateRes.ok) {
        const stateData = await stateRes.json();
        setStatesList(Array.isArray(stateData) ? stateData : []);
      }

      if (isManualRefresh) {
        toast.success("Scholarships reloaded!");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to load scholarships");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchScholarshipsAndLookups();
  }, []);

  const handleDeleteScholarship = async () => {
    if (!selectedItem) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/scholarships?id=${selectedItem.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete scholarship post");
      }
      toast.success("Scholarship post deleted successfully");
      setItems((prev) => prev.filter((i) => i.id !== selectedItem.id));
      setDeleteDialogOpen(false);
      setSelectedItem(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete scholarship post");
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenAdd = () => {
    router.push("/scholarships/create");
  };

  const handleOpenEdit = (item: Scholarship) => {
    router.push(`/scholarships/${item.slug}/edit`);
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
    const published = items.filter((s) => !s.isDraft && s.visibility === "public").length;
    const withLinks = items.filter(
      (s) => (s.applyLink && s.applyLink.trim().length > 0 && s.applyLink !== "Coming Soon") || (s.officialWebsite && s.officialWebsite.trim().length > 0)
    ).length;
    const totalViews = items.reduce((acc, curr) => acc + (curr.views || 0), 0);
    return { total, published, withLinks, totalViews };
  }, [items]);

  const filteredItems = useMemo(() => {
    return filterByPublishState(items, publishStatusFilter)
      .filter((item) => {
        const matchSearch =
          search.trim() === "" ||
          item.title.toLowerCase().includes(search.toLowerCase()) ||
          item.slug.toLowerCase().includes(search.toLowerCase()) ||
          item.provider.toLowerCase().includes(search.toLowerCase());
        const matchStatus =
          statusFilter === "all" ||
          (statusFilter === "BLANK"
            ? !item.status || item.status === ""
            : item.status && item.status.toUpperCase() === statusFilter.toUpperCase());
        const matchCategory = categoryFilter === "all" || item.category === categoryFilter;
        const matchState = stateFilter === "all" || item.state === stateFilter;
        return matchSearch && matchStatus && matchCategory && matchState;
      })
      .sort((a, b) => {
        const valA = a[sortField] ?? "";
        const valB = b[sortField] ?? "";
        if (valA < valB) return sortDir === "asc" ? -1 : 1;
        if (valA > valB) return sortDir === "asc" ? 1 : -1;
        return 0;
      });
  }, [items, publishStatusFilter, search, statusFilter, categoryFilter, stateFilter, sortField, sortDir]);

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
  const paginatedItems = useMemo(() => {
    return filteredItems.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );
  }, [filteredItems, currentPage, itemsPerPage]);

  const toggleSort = (field: keyof Scholarship) => {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  const isAnyFilterActive =
    search.trim() !== "" ||
    statusFilter !== "all" ||
    categoryFilter !== "all" ||
    stateFilter !== "all" ||
    publishStatusFilter !== "all";

  const clearAllFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setCategoryFilter("all");
    setStateFilter("all");
    setPublishStatusFilter("all");
    setCurrentPage(1);
  };

  return (
    <div className="space-y-6 pb-12">
      {/* ── 1. Hero Command Header ────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-card via-card/95 to-muted/20 p-6 sm:p-7 shadow-[0_10px_35px_rgba(0,0,0,0.05)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.3)] backdrop-blur-xl">
        {/* Ambient amber/orange backlight glow */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-amber-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-orange-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500/25 to-orange-500/15 text-amber-500 ring-1 ring-amber-500/30 shadow-md shadow-amber-500/10">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                  Scholarships
                </h1>
                <Badge
                  variant="outline"
                  className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25 text-xs font-bold"
                >
                  Grants & Aid
                </Badge>
              </div>
              <p className="text-sm font-medium text-muted-foreground mt-0.5">
                Create, update, and manage national, state, and institutional scholarship schemes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="default"
              onClick={() => fetchScholarshipsAndLookups(true)}
              disabled={isRefreshing}
              className="h-11 px-4 rounded-2xl border-border/70 hover:bg-muted text-xs font-bold transition-all gap-2"
              title="Reload list"
            >
              <RefreshCw
                className={cn("h-4 w-4 text-amber-500", isRefreshing && "animate-spin")}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>

            <Button
              onClick={handleOpenAdd}
              className="btn-primary-glow h-11 px-5 rounded-2xl gap-2 font-bold shadow-lg shadow-primary/25 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <Plus className="h-4 w-4" />
              Add Scholarship
            </Button>
          </div>
        </div>
      </div>

      {/* ── 2. Telemetry KPI Cards ────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Listed */}
        <Card className="rounded-2xl border border-border/60 bg-card p-4 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Total Scholarships
              </span>
              <div className="text-2xl font-black text-foreground tabular-nums mt-0.5">
                {formatNumber(kpiStats.total)}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">Grant schemes registered</p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
              <Landmark className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        {/* Live Published */}
        <Card className="rounded-2xl border border-border/60 bg-card p-4 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Public & Live
              </span>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                {formatNumber(kpiStats.published)}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">Active on student portal</p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold">
              <Sparkles className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        {/* Application Portals */}
        <Card className="rounded-2xl border border-border/60 bg-card p-4 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Active Apply Links
              </span>
              <div className="text-2xl font-black text-blue-600 dark:text-blue-400 tabular-nums mt-0.5">
                {formatNumber(kpiStats.withLinks)}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">Direct student apply links active</p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold">
              <ExternalLink className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        {/* Candidate Views */}
        <Card className="rounded-2xl border border-border/60 bg-card p-4 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Student Views
              </span>
              <div className="text-2xl font-black text-amber-500 tabular-nums mt-0.5">
                {formatNumber(kpiStats.totalViews)}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-emerald-500" />
                Scheme inquiry visits
              </p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
              <Eye className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── 3. Filters & Search Controls ──────────────────────────────────── */}
      <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
        <CardContent className="p-5 space-y-4">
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
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search scholarship by title, provider, or slug..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-10 pr-9 h-10 rounded-xl bg-background/80 border-border/70 text-sm focus:ring-2 focus:ring-primary/20"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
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

              {/* Status Select */}
              <Select
                value={statusFilter}
                onValueChange={(val) => {
                  setStatusFilter(val);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-[130px] h-10 text-xs rounded-xl border-border/70 bg-background/80 font-medium">
                  <Filter className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="NEW">New</SelectItem>
                  <SelectItem value="OUT">Out / Released</SelectItem>
                  <SelectItem value="NOTICE">Notice</SelectItem>
                  <SelectItem value="DATE">Date Announced</SelectItem>
                  <SelectItem value="SOON">Soon / Upcoming</SelectItem>
                  <SelectItem value="BLANK">No Status Tag</SelectItem>
                </SelectContent>
              </Select>

              {/* Category Select */}
              <Select
                value={categoryFilter}
                onValueChange={(val) => {
                  setCategoryFilter(val);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-[150px] h-10 text-xs rounded-xl border-border/70 bg-background/80 font-medium">
                  <Layers className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categoriesList.map((cat) => (
                    <SelectItem key={cat.id} value={cat.slug}>
                      {cat.name}
                    </SelectItem>
                  ))}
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
                <SelectTrigger className="w-[145px] h-10 text-xs rounded-xl border-border/70 bg-background/80 font-medium">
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
                  className="h-10 px-3 rounded-xl text-xs font-semibold text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                  onClick={clearAllFilters}
                >
                  <X className="h-3.5 w-3.5 mr-1" /> Clear All
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── 4. Enhanced Data Table ────────────────────────────────────────── */}
      <Card className="rounded-2xl border border-border/60 overflow-hidden bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)]">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50 bg-muted/30">
                  <th
                    className="text-left font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-4 px-5 cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => toggleSort("title")}
                  >
                    <div className="flex items-center gap-1.5">
                      Scholarship Details <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th className="text-left font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-4 px-3">
                    Publish State
                  </th>
                  <th
                    className="text-left font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-4 px-3 cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => toggleSort("provider")}
                  >
                    <div className="flex items-center gap-1.5">
                      Provider <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th className="text-left font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-4 px-3">
                    Category & State
                  </th>
                  <th
                    className="text-left font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-4 px-3 cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => toggleSort("lastDate")}
                  >
                    <div className="flex items-center gap-1.5">
                      Deadline / Last Date <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th
                    className="text-left font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-4 px-3 cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => toggleSort("status")}
                  >
                    <div className="flex items-center gap-1.5">
                      Status <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th className="text-left font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-4 px-3">
                    Apply & PDF
                  </th>
                  <th
                    className="text-right font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-4 px-3 cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => toggleSort("views")}
                  >
                    <div className="flex items-center gap-1.5 justify-end">
                      Views <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th className="text-right font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-4 px-5">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/20">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="py-20 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center gap-3">
                        <span className="h-7 w-7 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
                        <span className="text-sm font-semibold tracking-wide">
                          Loading scholarships...
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-16 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center gap-2 max-w-sm mx-auto">
                        <div className="h-12 w-12 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground">
                          <Landmark className="h-6 w-6" />
                        </div>
                        <p className="font-bold text-foreground">No scholarships found</p>
                        <p className="text-xs text-muted-foreground">
                          Try adjusting your search criteria, clearing active filters, or add a new scholarship.
                        </p>
                        {isAnyFilterActive && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="mt-2 text-xs font-semibold rounded-xl"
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
                    const categoryObj = categoriesList.find((c) => c.slug === item.category);
                    const stateObj = statesList.find((s) => s.slug === item.state);

                    return (
                      <tr
                        key={item.id}
                        className="group border-b border-border/20 last:border-0 hover:bg-muted/30 dark:hover:bg-white/[0.02] transition-colors duration-150"
                      >
                        {/* 1. Scholarship Details */}
                        <td className="py-3.5 px-5 max-w-[280px]">
                          <div className="flex flex-col gap-1">
                            <span
                              className="font-bold text-foreground group-hover:text-primary transition-colors cursor-pointer line-clamp-2 leading-snug"
                              onClick={() => handleOpenEdit(item)}
                              title={item.title}
                            >
                              {item.title}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] text-muted-foreground font-mono truncate max-w-[180px]">
                                /{item.slug}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  copyToClipboard(
                                    `https://fastsarkarialert.com/scholarships/${item.slug}`,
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
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <PublishStatusBadge item={item} />
                        </td>

                        {/* 3. Provider */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <Badge
                            variant="outline"
                            className="bg-amber-500/10 border-amber-500/25 text-amber-700 dark:text-amber-300 font-bold text-xs px-2.5 py-1 rounded-xl"
                          >
                            <Landmark className="h-3 w-3 mr-1 text-amber-500" />
                            {item.provider}
                          </Badge>
                        </td>

                        {/* 4. Category & State */}
                        <td className="py-3.5 px-3">
                          <div className="flex flex-col gap-0.5 text-xs">
                            <span className="font-semibold text-foreground/90 truncate max-w-[130px]">
                              {categoryObj?.name || item.category || "—"}
                            </span>
                            <span className="text-[11px] text-muted-foreground truncate max-w-[130px]">
                              {item.state === "all-india"
                                ? "All India"
                                : stateObj?.name || item.state || "—"}
                            </span>
                          </div>
                        </td>

                        {/* 5. Last Date */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground/80">
                            <Calendar className="h-3.5 w-3.5 text-amber-500/80" />
                            <span>{safeFormatDate(item.lastDate)}</span>
                          </div>
                        </td>

                        {/* 6. Status */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          {item.status ? (
                            <div
                              className={cn(
                                "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10.5px] font-bold uppercase tracking-wider border shadow-2xs",
                                statusColors[item.status.toUpperCase()] ||
                                  "bg-muted/70 text-foreground border-border/50"
                              )}
                            >
                              <div className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                              {item.status}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground italic">None</span>
                          )}
                        </td>

                        {/* 7. Apply & PDF */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            {item.applyLink && item.applyLink.trim().length > 0 && item.applyLink !== "Coming Soon" ? (
                              <a
                                href={item.applyLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-7 px-2.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                                title="Apply Link"
                              >
                                <ExternalLink className="h-3 w-3" />
                                Apply
                              </a>
                            ) : null}

                            {item.officialWebsite && item.officialWebsite.trim().length > 0 ? (
                              <a
                                href={item.officialWebsite}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-7 w-7 rounded-lg bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground inline-flex items-center justify-center transition-colors"
                                title="Official Portal"
                              >
                                <Globe className="h-3.5 w-3.5" />
                              </a>
                            ) : null}

                            {item.notificationPdf && item.notificationPdf.trim().length > 0 ? (
                              <a
                                href={item.notificationPdf}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-7 w-7 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 inline-flex items-center justify-center transition-colors"
                                title="Notification PDF"
                              >
                                <FileText className="h-3.5 w-3.5" />
                              </a>
                            ) : null}

                            {!item.applyLink && !item.officialWebsite && !item.notificationPdf && (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </div>
                        </td>

                        {/* 8. Views */}
                        <td className="py-3.5 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-foreground/80">
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                            {formatNumber(item.views || 0)}
                          </div>
                        </td>

                        {/* 9. Actions */}
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
                              onClick={() => {
                                setSelectedItem(item);
                                setViewDialogOpen(true);
                              }}
                              title="Quick View Details"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
                              onClick={() => handleOpenEdit(item)}
                              title="Edit Scholarship"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 rounded-xl text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 transition-all"
                              onClick={() => {
                                setSelectedItem(item);
                                setDeleteDialogOpen(true);
                              }}
                              title="Delete Scholarship"
                            >
                              <Trash2 className="h-4 w-4" />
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
            <div className="flex flex-col sm:flex-row items-center justify-between px-5 py-4 border-t border-border/40 bg-muted/15 gap-3">
              <span className="text-xs font-semibold text-muted-foreground">
                Showing{" "}
                <span className="font-bold text-foreground">
                  {(currentPage - 1) * itemsPerPage + 1}
                </span>{" "}
                to{" "}
                <span className="font-bold text-foreground">
                  {Math.min(currentPage * itemsPerPage, filteredItems.length)}
                </span>{" "}
                of{" "}
                <span className="font-bold text-foreground">
                  {filteredItems.length}
                </span>{" "}
                entries
              </span>

              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 rounded-xl border-border/70 hover:bg-muted disabled:opacity-40"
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
                            "h-8 w-8 text-xs font-bold rounded-xl transition-all",
                            currentPage === page
                              ? "shadow-sm shadow-primary/25"
                              : "border-border/70 hover:bg-muted"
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
                  className="h-8 w-8 rounded-xl border-border/70 hover:bg-muted disabled:opacity-40"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages || totalPages === 0}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── 5. View Details Modal ─────────────────────────────────────────── */}
      <ViewDetailsModal
        open={viewDialogOpen}
        onOpenChange={setViewDialogOpen}
        item={selectedItem}
        type="scholarship"
        editPath={selectedItem ? `/scholarships/${selectedItem.slug}/edit` : undefined}
      />

      {/* ── 6. Delete Confirmation Dialog ─────────────────────────────────── */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="h-10 w-10 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center font-bold">
                <Trash2 className="h-5 w-5" />
              </div>
              <DialogTitle className="text-lg font-bold">
                Delete Scholarship Post
              </DialogTitle>
            </div>
            <DialogDescription className="text-sm text-muted-foreground leading-relaxed">
              Are you sure you want to delete{" "}
              <span className="font-bold text-foreground">
                "{selectedItem?.title}"
              </span>
              ? This action cannot be undone and will permanently remove this scholarship scheme from the website and API endpoints.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button
              variant="outline"
              className="rounded-xl"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="rounded-xl font-bold bg-rose-600 hover:bg-rose-700"
              onClick={handleDeleteScholarship}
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

export default Scholarships;
