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
  Briefcase,
  RefreshCw,
  Copy,
  Clock,
  Layers,
  Sparkles,
  TrendingUp,
  Users,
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
import { statusColors, statusLabels, jobStatusOptions } from "@/data/constants";
import type { JobPost } from "@prisma/client";
import { cn, formatNumber } from "@/lib/utils";
import { toast } from "sonner";
import {
  PublishStatusTabs,
  PublishStatusSelect,
  PublishStatusBadge,
  getPublishStateCounts,
  filterByPublishState,
  type PublishStatus,
} from "@/components/ui/PublishStatusFilter";
import { ViewDetailsModal } from "@/components/ui/ViewDetailsModal";

const Jobs = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = searchParams ? searchParams.get("search") || "" : "";
  const [search, setSearch] = useState(query);

  useEffect(() => {
    setSearch(searchParams ? searchParams.get("search") || "" : "");
  }, [searchParams]);

  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncingStatus, setIsSyncingStatus] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [publishStatusFilter, setPublishStatusFilter] = useState<PublishStatus>("all");
  const [sortField, setSortField] = useState<keyof JobPost>("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);

  // Modal States
  const [selectedJob, setSelectedJob] = useState<JobPost | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [statesList, setStatesList] = useState<any[]>([]);

  const itemsPerPage = 20;

  const fetchJobsAndLookups = async (isManualRefresh: boolean = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    else setLoading(true);

    try {
      const [jobsRes, catRes, stateRes] = await Promise.all([
        fetch("/api/jobs"),
        fetch("/api/categories"),
        fetch("/api/states"),
      ]);

      if (jobsRes.ok) {
        const data = await jobsRes.json();
        setJobs(Array.isArray(data) ? data : []);
      } else {
        throw new Error("Failed to fetch jobs");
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
        toast.success("Job posts list reloaded!");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to load jobs");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchJobsAndLookups();
  }, []);

  const handleDeleteJob = async () => {
    if (!selectedJob) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/jobs?id=${selectedJob.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete job");
      }
      toast.success("Job post deleted successfully");
      setJobs((prev) => prev.filter((j) => j.id !== selectedJob.id));
      setDeleteDialogOpen(false);
      setSelectedJob(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete job");
    } finally {
      setDeleting(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success(`Copied ${label} to clipboard!`);
  };

  const handleSyncStatuses = async () => {
    setIsSyncingStatus(true);
    try {
      const res = await fetch("/api/jobs/sync-status", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || `Synchronized job statuses in database!`);
        await fetchJobsAndLookups(true);
      } else {
        toast.error(data.error || "Failed to sync statuses");
      }
    } catch {
      toast.error("Error connecting to sync status API");
    } finally {
      setIsSyncingStatus(false);
    }
  };

  const counts = getPublishStateCounts(jobs);

  // Quick KPI telemetry stats
  const kpiStats = useMemo(() => {
    const total = jobs.length;
    const published = jobs.filter((j) => !j.isDraft && j.visibility === "public").length;
    const totalVacancies = jobs.reduce((acc, curr) => acc + (curr.totalPosts || 0), 0);
    const totalViews = jobs.reduce((acc, curr) => acc + (curr.views || 0), 0);
    return { total, published, totalVacancies, totalViews };
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    return filterByPublishState(jobs, publishStatusFilter)
      .filter((job) => {
        const matchSearch =
          search.trim() === "" ||
          job.title.toLowerCase().includes(search.toLowerCase()) ||
          job.education.toLowerCase().includes(search.toLowerCase()) ||
          job.slug.toLowerCase().includes(search.toLowerCase());
        const matchCategory = categoryFilter === "all" || job.category === categoryFilter;
        const matchStatus =
          statusFilter === "all" ||
          (job.status && job.status.toUpperCase() === statusFilter.toUpperCase());
        const matchState = stateFilter === "all" || job.state === stateFilter;
        return matchSearch && matchCategory && matchStatus && matchState;
      })
      .sort((a, b) => {
        const valA = a[sortField];
        const valB = b[sortField];
        if ((valA === undefined || valA === null) && (valB === undefined || valB === null)) return 0;
        if (valA === undefined || valA === null) return sortDir === "asc" ? 1 : -1;
        if (valB === undefined || valB === null) return sortDir === "asc" ? -1 : 1;
        if (valA < valB) return sortDir === "asc" ? -1 : 1;
        if (valA > valB) return sortDir === "asc" ? 1 : -1;
        return 0;
      });
  }, [jobs, publishStatusFilter, search, categoryFilter, statusFilter, stateFilter, sortField, sortDir]);

  const totalPages = Math.ceil(filteredJobs.length / itemsPerPage);
  const paginatedJobs = useMemo(() => {
    return filteredJobs.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );
  }, [filteredJobs, currentPage, itemsPerPage]);

  const toggleSort = (field: keyof JobPost) => {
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
      {/* ── 1. Hero Command Header ────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-card via-card/95 to-muted/20 p-6 sm:p-7 shadow-[0_10px_35px_rgba(0,0,0,0.05)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.3)] backdrop-blur-xl">
        {/* Ambient blue backlight glow */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-blue-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500/25 to-indigo-500/15 text-blue-500 ring-1 ring-blue-500/30 shadow-md shadow-blue-500/10">
              <Briefcase className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                  Job Posts
                </h1>
                <Badge
                  variant="outline"
                  className="bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25 text-xs font-bold"
                >
                  Live Vacancies
                </Badge>
              </div>
              <p className="text-sm font-medium text-muted-foreground mt-0.5">
                Manage all government employment notifications, eligibility, and deadlines
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="default"
              onClick={handleSyncStatuses}
              disabled={isSyncingStatus || isRefreshing}
              className="h-11 px-3.5 rounded-2xl border-amber-500/30 hover:bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-bold transition-all gap-1.5 cursor-pointer shadow-xs"
              title="Auto-check current date vs Last Date to Apply for all jobs and update their status in the database"
            >
              <Clock className={cn("h-4 w-4", isSyncingStatus && "animate-spin")} />
              <span className="hidden md:inline">Auto-Sync Statuses</span>
            </Button>

            <Button
              variant="outline"
              size="default"
              onClick={() => fetchJobsAndLookups(true)}
              disabled={isRefreshing || isSyncingStatus}
              className="h-11 px-4 rounded-2xl border-border/70 hover:bg-muted text-xs font-bold transition-all gap-2"
              title="Reload list"
            >
              <RefreshCw
                className={cn("h-4 w-4 text-blue-500", isRefreshing && "animate-spin")}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>

            <Button
              onClick={() => router.push("/jobs/create")}
              className="btn-primary-glow h-11 px-5 rounded-2xl gap-2 font-bold shadow-lg shadow-primary/25 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <Plus className="h-4 w-4" />
              Add Job Post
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
                Total Listed
              </span>
              <div className="text-2xl font-black text-foreground tabular-nums mt-0.5">
                {formatNumber(kpiStats.total)}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">Recruitment notices in system</p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold">
              <Briefcase className="h-5 w-5" />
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
              <p className="text-[11px] text-muted-foreground mt-1">Active on public portal</p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold">
              <Sparkles className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        {/* Total Vacancies */}
        <Card className="rounded-2xl border border-border/60 bg-card p-4 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Total Vacancies
              </span>
              <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400 tabular-nums mt-0.5">
                {formatNumber(kpiStats.totalVacancies)}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">Open posts advertised</p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center font-bold">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        {/* Total Views */}
        <Card className="rounded-2xl border border-border/60 bg-card p-4 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Candidate Views
              </span>
              <div className="text-2xl font-black text-amber-500 tabular-nums mt-0.5">
                {formatNumber(kpiStats.totalViews)}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-emerald-500" />
                Active aspirant visits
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
                placeholder="Search job by title, qualification, or department..."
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
                  {jobStatusOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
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
                  {statesList
                    .filter((s) => s.slug !== "all-india")
                    .map((s) => (
                      <SelectItem key={s.id} value={s.slug}>
                        {s.name}
                      </SelectItem>
                    ))}
                  <SelectItem value="all-india">All India</SelectItem>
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
                      Job Particulars <ArrowUpDown className="h-3 w-3" />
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
                    onClick={() => toggleSort("status")}
                  >
                    <div className="flex items-center gap-1 hover:text-foreground transition-colors">
                      Status <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th
                    className="text-left font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-3.5 px-3 cursor-pointer select-none"
                    onClick={() => toggleSort("lastDate")}
                  >
                    <div className="flex items-center gap-1 hover:text-foreground transition-colors">
                      Closing Date <ArrowUpDown className="h-3 w-3" />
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
                    <td colSpan={8} className="py-16 text-center text-muted-foreground">
                      <div className="flex items-center justify-center gap-2.5">
                        <span className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                        Loading live job posts...
                      </div>
                    </td>
                  </tr>
                ) : paginatedJobs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-16 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Briefcase className="h-8 w-8 text-muted-foreground/40" />
                        <p className="text-sm font-semibold">No job posts match your criteria</p>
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
                  paginatedJobs.map((job) => (
                    <tr
                      key={job.id}
                      className="group border-b border-border/20 last:border-0 hover:bg-muted/30 transition-all cursor-pointer duration-200"
                    >
                      {/* Title & Education */}
                      <td className="py-3.5 px-5" onClick={() => router.push(`/jobs/${job.slug}/edit`)}>
                        <div className="max-w-[320px]">
                          <p className="font-bold text-foreground group-hover:text-primary transition-colors truncate">
                            {job.title}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-muted-foreground/80 truncate max-w-[220px]">
                              {job.education || "Any Degree / 12th Pass"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Publish State */}
                      <td className="py-3.5 px-3">
                        <PublishStatusBadge item={job} />
                      </td>

                      {/* Category */}
                      <td
                        className="py-3.5 px-3 text-muted-foreground text-xs font-medium"
                        onClick={() => router.push(`/jobs/${job.slug}/edit`)}
                      >
                        <Badge
                          variant="outline"
                          className="bg-muted/40 border-border/60 text-foreground/80 font-medium text-xs px-2.5 py-0.5 rounded-lg group-hover:border-primary/30 group-hover:bg-muted transition-all shadow-2xs"
                        >
                          {job.category}
                        </Badge>
                      </td>

                      {/* State */}
                      <td
                        className="py-3.5 px-3 text-muted-foreground text-xs font-medium"
                        onClick={() => router.push(`/jobs/${job.slug}/edit`)}
                      >
                        <span className="text-xs font-semibold text-foreground/80 capitalize">
                          {job.state}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-3" onClick={() => router.push(`/jobs/${job.slug}/edit`)}>
                        <div
                          className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10.5px] font-bold uppercase tracking-wider border shadow-2xs",
                            statusColors[job.status?.toUpperCase() || "NEW"] ||
                              "bg-muted text-foreground border-border/50"
                          )}
                        >
                          <div className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                          {statusLabels[job.status?.toUpperCase()] || job.status || "New"}
                        </div>
                      </td>

                      {/* Last Date */}
                      <td
                        className="py-3.5 px-3 text-muted-foreground text-xs font-semibold"
                        onClick={() => router.push(`/jobs/${job.slug}/edit`)}
                      >
                        <div className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                          <Clock className="h-3 w-3 text-muted-foreground/60" />
                          {job.lastDate || "N/A"}
                        </div>
                      </td>

                      {/* Views */}
                      <td
                        className="py-3.5 px-3 text-right text-muted-foreground text-xs font-bold tabular-nums"
                        onClick={() => router.push(`/jobs/${job.slug}/edit`)}
                      >
                        <div className="inline-flex items-center justify-end gap-1 text-xs font-bold text-foreground">
                          <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                          {formatNumber(job.views || 0)}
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
                                `https://fastsarkarialert.com/jobs/${job.slug}`,
                                "Job URL"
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
                              setSelectedJob(job);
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
                              router.push(`/jobs/${job.slug}/edit`);
                            }}
                            title="Edit Job Post"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-xl text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 transition-all"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedJob(job);
                              setDeleteDialogOpen(true);
                            }}
                            title="Delete Job Post"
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
          {!loading && filteredJobs.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-4 border-t border-border/40 bg-muted/10">
              <span className="text-xs font-medium text-muted-foreground">
                Showing {(currentPage - 1) * itemsPerPage + 1} to{" "}
                {Math.min(currentPage * itemsPerPage, filteredJobs.length)} of {filteredJobs.length}{" "}
                job postings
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
      {selectedJob && (
        <ViewDetailsModal
          open={viewDialogOpen}
          onOpenChange={setViewDialogOpen}
          item={selectedJob}
          type="job"
          editPath={`/jobs/${selectedJob.slug}/edit`}
        />
      )}

      {/* ── 6. Delete Confirmation Dialog ─────────────────────────────────── */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Delete Job Post</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-1">
              Are you sure you want to delete &ldquo;{selectedJob?.title}&rdquo;? This action cannot be
              undone and will remove the listing from all search portals.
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
              onClick={handleDeleteJob}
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

export default Jobs;
