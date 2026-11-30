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
  CheckCircle2,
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
  const [publishStatusFilter, setPublishStatusFilter] =
    useState<PublishStatus>("all");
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

  const fetchAdmissionsAndLookups = async (
    isManualRefresh: boolean = false,
  ) => {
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

  const safeFormatDate = (
    dateStr: any,
    formatPattern: string = "dd MMM, yyyy",
    fallback: string = "—",
  ) => {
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
    const published = items.filter(
      (a) => !a.isDraft && a.visibility === "public",
    ).length;
    const withLinks = items.filter(
      (a) =>
        a.applyLink &&
        a.applyLink.trim().length > 0 &&
        a.applyLink !== "Coming Soon",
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
            : item.status &&
              item.status.toUpperCase() === statusFilter.toUpperCase());
        const matchCategory =
          categoryFilter === "all" || item.category === categoryFilter;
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
  }, [
    items,
    publishStatusFilter,
    search,
    statusFilter,
    categoryFilter,
    stateFilter,
    sortField,
    sortDir,
  ]);

  const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
  const paginatedItems = useMemo(() => {
    return filteredItems.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage,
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
      {/* ── 1. Hero Header ────────────────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                  Admissions
                </h1>
                <Badge
                  variant="outline"
                  className="bg-muted/50 border-border text-muted-foreground text-xs font-normal"
                >
                  Entrance & enrollment
                </Badge>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                Manage university admissions, entrance examination notices, and application deadlines
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="default"
              onClick={() => fetchAdmissionsAndLookups(true)}
              disabled={isRefreshing}
              className="h-9 px-3 rounded-lg border-border hover:bg-muted text-foreground text-xs font-medium transition-colors gap-1.5"
              title="Reload list"
            >
              <RefreshCw
                className={cn(
                  "h-3.5 w-3.5 text-muted-foreground",
                  isRefreshing && "animate-spin",
                )}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>

            <Button
              onClick={handleOpenAdd}
              className="h-9 px-4 rounded-lg gap-1.5 text-sm font-medium"
            >
              <Plus className="h-4 w-4 shrink-0" />
              Add admission
            </Button>
          </div>
        </div>
      </div>

      {/* ── 2. Telemetry KPI Cards ────────────────────────────────────────── */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {/* Total Listed */}
        <Card className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-xs font-medium text-muted-foreground">
                Total admissions
              </span>
              <div className="text-2xl font-semibold text-foreground tabular-nums mt-0.5">
                {formatNumber(kpiStats.total)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Enrollment drives recorded
              </p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <GraduationCap className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        {/* Live Published */}
        <Card className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-xs font-medium text-muted-foreground">
                Public & live
              </span>
              <div className="text-2xl font-semibold text-foreground tabular-nums mt-0.5">
                {formatNumber(kpiStats.published)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Active on candidate portal
              </p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        {/* Online Application Windows */}
        <Card className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-xs font-medium text-muted-foreground">
                Active apply links
              </span>
              <div className="text-2xl font-semibold text-foreground tabular-nums mt-0.5">
                {formatNumber(kpiStats.withLinks)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Direct student application links
              </p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <ExternalLink className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        {/* Candidate Views */}
        <Card className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-xs font-medium text-muted-foreground">
                Student views
              </span>
              <div className="text-2xl font-semibold text-foreground tabular-nums mt-0.5">
                {formatNumber(kpiStats.totalViews)}
              </div>
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-emerald-500" />
                Admission inquiry visits
              </p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Eye className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── 3. Filters & Search Controls ──────────────────────────────────── */}
      <Card className="rounded-xl border border-border bg-card overflow-hidden">
        <CardContent className="p-4 space-y-3.5">
          <PublishStatusTabs
            value={publishStatusFilter}
            onChange={(val) => {
              setPublishStatusFilter(val);
              setCurrentPage(1);
            }}
            counts={counts}
          />

          <div className="flex flex-col lg:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search admission notice by title or slug..."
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

              {/* Status filter */}
              <Select
                value={statusFilter}
                onValueChange={(val) => {
                  setStatusFilter(val);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="w-[120px] h-9 text-xs rounded-lg border-border bg-background">
                  <Filter className="h-3 w-3 mr-1 text-muted-foreground" />
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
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
                <SelectTrigger className="w-[140px] h-9 text-xs rounded-lg border-border bg-background">
                  <Layers className="h-3 w-3 mr-1 text-muted-foreground" />
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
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
                <SelectTrigger className="w-[130px] h-9 text-xs rounded-lg border-border bg-background">
                  <Filter className="h-3 w-3 mr-1 text-muted-foreground" />
                  <SelectValue placeholder="State" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All states</SelectItem>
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
                  className="h-9 px-2.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted"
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
      <Card className="rounded-xl border border-border overflow-hidden bg-card">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/20">
                  <th
                    className="text-left font-medium text-xs text-muted-foreground py-3 px-4 cursor-pointer select-none"
                    onClick={() => toggleSort("title")}
                  >
                    <div className="flex items-center gap-1 hover:text-foreground transition-colors">
                      Admission particulars <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th className="text-left font-medium text-xs text-muted-foreground py-3 px-3">
                    Publish state
                  </th>
                  <th className="text-left font-medium text-xs text-muted-foreground py-3 px-3">
                    Category
                  </th>
                  <th className="text-left font-medium text-xs text-muted-foreground py-3 px-3">
                    State
                  </th>
                  <th
                    className="text-left font-medium text-xs text-muted-foreground py-3 px-3 cursor-pointer select-none"
                    onClick={() => toggleSort("lastDate")}
                  >
                    <div className="flex items-center gap-1 hover:text-foreground transition-colors">
                      Last date <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th
                    className="text-left font-medium text-xs text-muted-foreground py-3 px-3 cursor-pointer select-none"
                    onClick={() => toggleSort("status")}
                  >
                    <div className="flex items-center gap-1 hover:text-foreground transition-colors">
                      Status <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th
                    className="text-left font-medium text-xs text-muted-foreground py-3 px-3 cursor-pointer select-none"
                    onClick={() => toggleSort("createdAt")}
                  >
                    <div className="flex items-center gap-1 hover:text-foreground transition-colors">
                      Posted date <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th
                    className="text-right font-medium text-xs text-muted-foreground py-3 px-3 cursor-pointer select-none"
                    onClick={() => toggleSort("views")}
                  >
                    <div className="flex items-center justify-end gap-1 hover:text-foreground transition-colors">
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
                    <td
                      colSpan={9}
                      className="py-16 text-center text-muted-foreground"
                    >
                      <div className="flex items-center justify-center gap-2.5">
                        <span className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        Loading live admissions...
                      </div>
                    </td>
                  </tr>
                ) : paginatedItems.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="py-16 text-center text-muted-foreground"
                    >
                      <div className="flex flex-col items-center justify-center gap-2">
                        <GraduationCap className="h-8 w-8 text-muted-foreground/40" />
                        <p className="text-sm font-medium text-foreground">
                          No admissions found matching your criteria
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Try searching for a different keyword or resetting your filters.
                        </p>
                        {isAnyFilterActive && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="mt-2 rounded-lg text-xs"
                            onClick={clearAllFilters}
                          >
                            Reset all filters
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item) => (
                    <tr
                      key={item.id}
                      className="group border-b border-border/30 last:border-0 hover:bg-muted/40 transition-colors cursor-pointer"
                    >
                      {/* Title & Slug */}
                      <td
                        className="py-3 px-4"
                        onClick={() => handleOpenEdit(item)}
                      >
                        <div className="max-w-[320px]">
                          <p className="font-medium text-foreground group-hover:text-primary transition-colors truncate">
                            {item.title}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[11px] font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                              /admission/{item.slug}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Publish State */}
                      <td className="py-3 px-3">
                        <PublishStatusBadge item={item} />
                      </td>

                      {/* Category */}
                      <td
                        className="py-3 px-3 text-muted-foreground text-xs"
                        onClick={() => handleOpenEdit(item)}
                      >
                        <Badge
                          variant="outline"
                          className="bg-muted/30 border-border text-muted-foreground font-normal text-xs px-2 py-0.5 rounded-md"
                        >
                          {categoriesList.find((c) => c.slug === item.category)
                            ?.name ||
                            item.category ||
                            "—"}
                        </Badge>
                      </td>

                      {/* State */}
                      <td
                        className="py-3 px-3 text-muted-foreground text-xs"
                        onClick={() => handleOpenEdit(item)}
                      >
                        <span className="text-xs text-foreground/90 capitalize">
                          {item.state === "all-india"
                            ? "All India"
                            : statesList.find((s) => s.slug === item.state)
                                ?.name ||
                              item.state ||
                              "—"}
                        </span>
                      </td>

                      {/* Last Date */}
                      <td
                        className="py-3 px-3 text-muted-foreground text-xs"
                        onClick={() => handleOpenEdit(item)}
                      >
                        {item.lastDate || "—"}
                      </td>

                      {/* Status */}
                      <td
                        className="py-3 px-3"
                        onClick={() => handleOpenEdit(item)}
                      >
                        {item.status ? (
                          <div
                            className={cn(
                              "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border",
                              statusColors[item.status.toUpperCase()] ||
                                "bg-muted text-foreground border-border",
                            )}
                          >
                            <div className="h-1.5 w-1.5 rounded-full bg-current" />
                            {item.status}
                          </div>
                        ) : (
                          <span className="text-muted-foreground/60 text-xs">
                            —
                          </span>
                        )}
                      </td>

                      {/* Posted Date */}
                      <td
                        className="py-3 px-3 text-muted-foreground text-xs"
                        onClick={() => handleOpenEdit(item)}
                      >
                        <div className="inline-flex items-center gap-1.5 text-xs text-foreground/80">
                          <Calendar className="h-3 w-3 text-muted-foreground/60" />
                          {safeFormatDate(item.createdAt)}
                        </div>
                      </td>

                      {/* Views */}
                      <td
                        className="py-3 px-3 text-right text-muted-foreground text-xs tabular-nums"
                        onClick={() => handleOpenEdit(item)}
                      >
                        <div className="inline-flex items-center justify-end gap-1 text-xs text-muted-foreground font-medium">
                          <Eye className="h-3.5 w-3.5 text-muted-foreground/70" />
                          {formatNumber(item.views || 0)}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                            onClick={(e) => {
                              e.stopPropagation();
                              copyToClipboard(
                                `https://fastsarkarialert.com/admissions/${item.slug}`,
                                "Admission URL",
                              );
                            }}
                            title="Copy Public Link"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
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
                            className="h-8 w-8 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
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
                            className="h-8 w-8 rounded-lg text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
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
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border bg-muted/10">
              <span className="text-xs text-muted-foreground">
                Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
                {Math.min(currentPage * itemsPerPage, filteredItems.length)} of{" "}
                {filteredItems.length} admission notices
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 rounded-lg border-border hover:bg-muted"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (page) => (
                    <Button
                      key={page}
                      variant={currentPage === page ? "default" : "outline"}
                      size="icon"
                      className={cn(
                        "h-8 w-8 text-xs font-medium rounded-lg",
                        currentPage === page
                          ? ""
                          : "border-border hover:bg-muted",
                      )}
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </Button>
                  ),
                )}
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 rounded-lg border-border hover:bg-muted"
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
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
        <DialogContent className="max-w-sm rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">
              Delete Admission Post
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-1">
              Are you sure you want to delete &ldquo;{selectedItem?.title}
              &rdquo;? This action cannot be undone and will remove the
              admission notification from student portals.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-3">
            <Button
              variant="outline"
              size="sm"
              className="rounded-lg text-xs"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              className="rounded-lg text-xs"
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
