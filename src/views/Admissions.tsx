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
  GraduationCap,
  RefreshCw,
  Copy,
  Calendar,
  Layers,
  Sparkles,
  TrendingUp,
  ExternalLink,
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

interface Admission {
  id: string;
  title: string;
  slug: string;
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

const Admissions = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams ? searchParams.get("search") || "" : "";
  const [search, setSearch] = useState(query);

  useEffect(() => {
    setSearch(searchParams ? searchParams.get("search") || "" : "");
  }, [searchParams]);

  const [items, setItems] = useState<Admission[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [publishStatusFilter, setPublishStatusFilter] = useState<PublishStatus>("all");
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [statesList, setStatesList] = useState<any[]>([]);
  const [sortField, setSortField] = useState<keyof Admission>("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);

  // Dialog States
  const [selectedItem, setSelectedItem] = useState<Admission | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const itemsPerPage = 20;

  const fetchAdmissionsAndLookups = async (isManualRefresh: boolean = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    else setLoading(true);

    try {
      const [admRes, catRes, stateRes] = await Promise.all([
        fetch("/api/admissions"),
        fetch("/api/categories"),
        fetch("/api/states"),
      ]);

      if (admRes.ok) {
        const data = await admRes.json();
        setItems(Array.isArray(data) ? data : []);
      } else {
        throw new Error("Failed to fetch admissions");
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
        toast.success("Admissions list reloaded!");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to load admissions");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAdmissionsAndLookups();
  }, []);

  const handleDeleteAdmission = async () => {
    if (!selectedItem) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/admissions?id=${selectedItem.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete admission post");
      }
      toast.success("Admission post deleted successfully");
      setItems((prev) => prev.filter((i) => i.id !== selectedItem.id));
      setDeleteDialogOpen(false);
      setSelectedItem(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete admission post");
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenAdd = () => {
    router.push("/admissions/create");
  };

  const handleOpenEdit = (item: Admission) => {
    router.push(`/admissions/${item.slug}/edit`);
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
    const published = items.filter((a) => !a.isDraft && a.visibility === "public").length;
    const withLinks = items.filter(
      (a) => a.applyLink && a.applyLink.trim().length > 0 && a.applyLink !== "Coming Soon"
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
          item.slug.toLowerCase().includes(search.toLowerCase());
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

  const toggleSort = (field: keyof Admission) => {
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
        {/* Ambient sky/cyan backlight glow */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-sky-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500/25 to-blue-500/15 text-sky-500 ring-1 ring-sky-500/30 shadow-md shadow-sky-500/10">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                  Admissions
                </h1>
                <Badge
                  variant="outline"
                  className="bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25 text-xs font-bold"
                >
                  Entrance & Enrollment
                </Badge>
              </div>
              <p className="text-sm font-medium text-muted-foreground mt-0.5">
                Manage university admissions, entrance examination notices, and application deadlines
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="default"
              onClick={() => fetchAdmissionsAndLookups(true)}
              disabled={isRefreshing}
              className="h-11 px-4 rounded-2xl border-border/70 hover:bg-muted text-xs font-bold transition-all gap-2"
              title="Reload list"
            >
              <RefreshCw
                className={cn("h-4 w-4 text-sky-500", isRefreshing && "animate-spin")}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>

            <Button
              onClick={handleOpenAdd}
              className="btn-primary-glow h-11 px-5 rounded-2xl gap-2 font-bold shadow-lg shadow-primary/25 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <Plus className="h-4 w-4" />
              Add Admission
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
                Total Admissions
              </span>
              <div className="text-2xl font-black text-foreground tabular-nums mt-0.5">
                {formatNumber(kpiStats.total)}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">Enrollment drives recorded</p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-sky-500/10 text-sky-500 flex items-center justify-center font-bold">
              <GraduationCap className="h-5 w-5" />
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
              <p className="text-[11px] text-muted-foreground mt-1">Active on candidate portal</p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold">
              <Sparkles className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        {/* Online Application Windows */}
        <Card className="rounded-2xl border border-border/60 bg-card p-4 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Active Apply Links
              </span>
              <div className="text-2xl font-black text-blue-600 dark:text-blue-400 tabular-nums mt-0.5">
                {formatNumber(kpiStats.withLinks)}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">Direct student application links</p>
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
                Admission inquiry visits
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
                placeholder="Search admission notice by title or slug..."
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

              {/* Status filter */}
              <Select
                value={statusFilter}
                onValueChange={(val) => {
                  setStatusFilter(val);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-[130px] h-10 text-xs rounded-xl border-border/70 bg-background/80">
                  <Filter className="h-3 w-3 mr-1 text-muted-foreground" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="NEW">New</SelectItem>
                  <SelectItem value="ONLINE">Online</SelectItem>
                  <SelectItem value="EXTEND">Extend</SelectItem>
                  <SelectItem value="BLANK">Blank</SelectItem>
                </SelectContent>
              </Select>

              {/* Category filter */}
              <Select
                value={categoryFilter}
                onValueChange={(val) => {
                  setCategoryFilter(val);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-[150px] h-10 text-xs rounded-xl border-border/70 bg-background/80">
                  <Layers className="h-3 w-3 mr-1 text-muted-foreground" />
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

              {/* State filter */}
              <Select
                value={stateFilter}
                onValueChange={(val) => {
                  setStateFilter(val);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-[150px] h-10 text-xs rounded-xl border-border/70 bg-background/80">
                  <Filter className="h-3 w-3 mr-1 text-muted-foreground" />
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
                  className="h-10 px-3 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted"
                  onClick={clearAllFilters}
                >
                  <X className="h-3.5 w-3.5 mr-1" /> Clear
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── 4. Main Data Table ────────────────────────────────────────────── */}
      <Card className="rounded-2xl border border-border/60 overflow-hidden bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)]">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/40 bg-muted/25">
                  <th
                    className="text-left font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-3.5 px-5 cursor-pointer select-none"
                    onClick={() => toggleSort("title")}
                  >
                    <div className="flex items-center gap-1 hover:text-foreground transition-colors">
                      Admission Particulars <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th className="text-left font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-3.5 px-3">
                    Publish State
                  </th>
                  <th className="text-left font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-3.5 px-3">
                    Category
                  </th>
                  <th className="text-left font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-3.5 px-3">
                    State
                  </th>
                  <th
                    className="text-left font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-3.5 px-3 cursor-pointer select-none"
                    onClick={() => toggleSort("lastDate")}
                  >
                    <div className="flex items-center gap-1 hover:text-foreground transition-colors">
                      Last Date <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th
                    className="text-left font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-3.5 px-3 cursor-pointer select-none"
                    onClick={() => toggleSort("status")}
                  >
                    <div className="flex items-center gap-1 hover:text-foreground transition-colors">
                      Status <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th
                    className="text-left font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-3.5 px-3 cursor-pointer select-none"
                    onClick={() => toggleSort("createdAt")}
                  >
                    <div className="flex items-center gap-1 hover:text-foreground transition-colors">
                      Posted Date <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th
                    className="text-right font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-3.5 px-3 cursor-pointer select-none"
                    onClick={() => toggleSort("views")}
                  >
                    <div className="flex items-center justify-end gap-1 hover:text-foreground transition-colors">
                      Views <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th className="text-right font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-3.5 px-5">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/20">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="py-16 text-center text-muted-foreground">
                      <div className="flex items-center justify-center gap-2.5">
                        <span className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        Loading live admissions...
                      </div>
                    </td>
                  </tr>
                ) : paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-16 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <GraduationCap className="h-8 w-8 text-muted-foreground/40" />
                        <p className="text-sm font-semibold">No admissions found matching your criteria</p>
                        <p className="text-xs text-muted-foreground/70">
                          Try searching for a different keyword or resetting your filters.
                        </p>
                        {isAnyFilterActive && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="mt-2 rounded-xl text-xs"
                            onClick={clearAllFilters}
                          >
                            Reset All Filters
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item) => (
                    <tr
                      key={item.id}
                      className="group border-b border-border/20 last:border-0 hover:bg-muted/30 transition-all cursor-pointer duration-200"
                    >
                      {/* Title & Slug */}
                      <td className="py-3.5 px-5" onClick={() => handleOpenEdit(item)}>
                        <div className="max-w-[320px]">
                          <p className="font-bold text-foreground group-hover:text-primary transition-colors truncate">
                            {item.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] font-mono text-muted-foreground/70 bg-muted/60 px-1.5 py-0.5 rounded">
                              /admission/{item.slug}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Publish State */}
                      <td className="py-3.5 px-3">
                        <PublishStatusBadge item={item} />
                      </td>

                      {/* Category */}
                      <td
                        className="py-3.5 px-3 text-muted-foreground text-xs font-medium"
                        onClick={() => handleOpenEdit(item)}
                      >
                        <Badge
                          variant="outline"
                          className="text-[11px] bg-muted/40 border-border/60 font-semibold"
                        >
                          {categoriesList.find((c) => c.slug === item.category)?.name ||
                            item.category ||
                            "—"}
                        </Badge>
                      </td>

                      {/* State */}
                      <td
                        className="py-3.5 px-3 text-muted-foreground text-xs font-medium"
                        onClick={() => handleOpenEdit(item)}
                      >
                        <span className="text-xs font-semibold text-foreground/80">
                          {item.state === "all-india"
                            ? "All India"
                            : statesList.find((s) => s.slug === item.state)?.name ||
                              item.state ||
                              "—"}
                        </span>
                      </td>

                      {/* Last Date */}
                      <td
                        className="py-3.5 px-3 text-muted-foreground text-xs font-semibold"
                        onClick={() => handleOpenEdit(item)}
                      >
                        {item.lastDate || "—"}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-3" onClick={() => handleOpenEdit(item)}>
                        {item.status ? (
                          <div
                            className={cn(
                              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10.5px] font-bold uppercase tracking-wider border shadow-2xs",
                              statusColors[item.status.toUpperCase()] ||
                                "bg-muted text-foreground border-border/50"
                            )}
                          >
                            <div className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                            {item.status}
                          </div>
                        ) : (
                          <span className="text-muted-foreground/60 text-xs">—</span>
                        )}
                      </td>

                      {/* Posted Date */}
                      <td
                        className="py-3.5 px-3 text-muted-foreground text-xs font-semibold"
                        onClick={() => handleOpenEdit(item)}
                      >
                        <div className="inline-flex items-center gap-1.5 text-xs text-foreground/80">
                          <Calendar className="h-3 w-3 text-muted-foreground/60" />
                          {safeFormatDate(item.createdAt)}
                        </div>
                      </td>

                      {/* Views */}
                      <td
                        className="py-3.5 px-3 text-right text-muted-foreground text-xs font-bold tabular-nums"
                        onClick={() => handleOpenEdit(item)}
                      >
                        <div className="inline-flex items-center justify-end gap-1 text-xs font-bold text-foreground">
                          <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                          {formatNumber(item.views || 0)}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-5">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
                            onClick={(e) => {
                              e.stopPropagation();
                              copyToClipboard(
                                `https://fastsarkarialert.com/admissions/${item.slug}`,
                                "Admission URL"
                              );
                            }}
                            title="Copy Public Link"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
                            onClick={(e) => {
                              e.stopPropagation();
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
                            className="h-8 w-8 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenEdit(item);
                            }}
                            title="Edit Admission"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-xl text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 transition-all"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedItem(item);
                              setDeleteDialogOpen(true);
                            }}
                            title="Delete Admission"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!loading && filteredItems.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-4 border-t border-border/40 bg-muted/10">
              <span className="text-xs font-medium text-muted-foreground">
                Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
                {Math.min(currentPage * itemsPerPage, filteredItems.length)} of {filteredItems.length}{" "}
                admission notices
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 rounded-xl border-border/70 hover:bg-muted"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <Button
                    key={page}
                    variant={currentPage === page ? "default" : "outline"}
                    size="icon"
                    className={cn(
                      "h-8 w-8 text-xs font-bold rounded-xl",
                      currentPage === page
                        ? "shadow-sm shadow-primary/25"
                        : "border-border/70 hover:bg-muted"
                    )}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </Button>
                ))}
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 rounded-xl border-border/70 hover:bg-muted"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── 5. Rich View Details Modal ────────────────────────────────────── */}
      {selectedItem && (
        <ViewDetailsModal
          open={viewDialogOpen}
          onOpenChange={setViewDialogOpen}
          item={selectedItem}
          type="admission"
          editPath={`/admissions/${selectedItem.slug}/edit`}
        />
      )}

      {/* ── 6. Delete Confirmation Dialog ─────────────────────────────────── */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Delete Admission Post</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-1">
              Are you sure you want to delete &ldquo;{selectedItem?.title}&rdquo;? This action cannot be
              undone and will remove the admission notification from student portals.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-3">
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl text-xs"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              className="rounded-xl text-xs"
              onClick={handleDeleteAdmission}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Delete Permanently"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Admissions;
