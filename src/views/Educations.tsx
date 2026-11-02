"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  GraduationCap,
  X,
  RefreshCw,
  Copy,
  LayoutGrid,
  List,
  Layers,
  TrendingUp,
  Activity,
  ArrowUpDown,
  Briefcase,
  Award,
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
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn, formatNumber } from "@/lib/utils";
import { toast } from "sonner";
import type { Education } from "@prisma/client";

const Educations = () => {
  const [items, setItems] = useState<Education[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | 'active' | 'inactive'
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [sortField, setSortField] = useState<keyof Education>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  // Dialog states
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Education | null>(null);

  // Edit form states
  const [editName, setEditName] = useState("");
  const [editActive, setEditActive] = useState(false);

  // Add form states
  const [addName, setAddName] = useState("");
  const [addSlug, setAddSlug] = useState("");

  const fetchEducations = async (isManualRefresh: boolean = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    else setLoading(true);

    try {
      const response = await fetch("/api/educations");
      if (!response.ok) {
        throw new Error("Failed to fetch educations");
      }
      const data = await response.json();
      setItems(Array.isArray(data) ? data : []);
      if (isManualRefresh) {
        toast.success("Educations list reloaded!");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to load educations");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchEducations();
  }, []);

  const copyToClipboard = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success(`Copied ${label} to clipboard!`);
  };

  // Telemetry KPIs
  const kpiStats = useMemo(() => {
    const total = items.length;
    const active = items.filter((e) => e.isActive).length;
    const inactive = items.filter((e) => !e.isActive).length;
    const totalJobs = items.reduce((acc, curr) => acc + (curr.jobCount || 0), 0);
    return { total, active, inactive, totalJobs };
  }, [items]);

  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        const matchSearch =
          search.trim() === "" ||
          item.name.toLowerCase().includes(search.toLowerCase()) ||
          item.slug.toLowerCase().includes(search.toLowerCase());

        let matchStatus = true;
        if (statusFilter === "active") matchStatus = item.isActive === true;
        else if (statusFilter === "inactive") matchStatus = item.isActive === false;

        return matchSearch && matchStatus;
      })
      .sort((a, b) => {
        const valA = a[sortField] ?? "";
        const valB = b[sortField] ?? "";
        if (valA < valB) return sortDir === "asc" ? -1 : 1;
        if (valA > valB) return sortDir === "asc" ? 1 : -1;
        return 0;
      });
  }, [items, search, statusFilter, sortField, sortDir]);

  const toggleSort = (field: keyof Education) => {
    if (sortField === field) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const handleToggleActive = async (id: string, active: boolean) => {
    // Optimistic update
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isActive: active } : item))
    );
    try {
      const response = await fetch("/api/educations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isActive: active }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update education status");
      }
      toast.success(`Qualification marked as ${active ? "Active" : "Inactive"}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to update education status");
      // Revert status
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, isActive: !active } : item))
      );
    }
  };

  const handleOpenEdit = (item: Education) => {
    setSelectedItem(item);
    setEditName(item.name);
    setEditActive(item.isActive);
    setEditDialogOpen(true);
  };

  const handleSaveChanges = async () => {
    if (!selectedItem) return;
    setSaving(true);
    try {
      const computedSlug = editName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");

      const response = await fetch("/api/educations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedItem.id,
          name: editName.trim(),
          slug: computedSlug,
          isActive: editActive,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update education");
      }
      setItems((prev) =>
        prev.map((item) => (item.id === selectedItem.id ? data : item))
      );
      toast.success("Qualification updated successfully");
      setEditDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to update education");
    } finally {
      setSaving(false);
    }
  };

  const handleAddEducation = async () => {
    if (!addName.trim()) {
      toast.error("Education Name is required");
      return;
    }
    const computedSlug =
      addSlug.trim() ||
      addName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");

    setCreating(true);
    try {
      const response = await fetch("/api/educations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: addName.trim(),
          slug: computedSlug,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to create education");
      }
      setItems((prev) => [...prev, data]);
      toast.success("Qualification created successfully");
      setAddName("");
      setAddSlug("");
      setAddDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to create education");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteEducation = async () => {
    if (!selectedItem) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/educations?id=${selectedItem.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete education");
      }
      setItems((prev) => prev.filter((item) => item.id !== selectedItem.id));
      toast.success("Qualification deleted successfully");
      setDeleteDialogOpen(false);
      setSelectedItem(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete education");
    } finally {
      setDeleting(false);
    }
  };

  const isAnyFilterActive = search.trim() !== "" || statusFilter !== "all";

  const clearAllFilters = () => {
    setSearch("");
    setStatusFilter("all");
  };

  return (
    <div className="space-y-6 pb-12">
      {/* ── 1. Hero Command Header ────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-card via-card/95 to-muted/20 p-6 sm:p-7 shadow-[0_10px_35px_rgba(0,0,0,0.05)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.3)] backdrop-blur-xl">
        {/* Ambient violet/purple backlight glow */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-violet-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/25 to-indigo-500/15 text-violet-500 ring-1 ring-violet-500/30 shadow-md shadow-violet-500/10">
              <GraduationCap className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                  Educations
                </h1>
                <Badge
                  variant="outline"
                  className="bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/25 text-xs font-bold"
                >
                  Qualifications & Degrees
                </Badge>
              </div>
              <p className="text-sm font-medium text-muted-foreground mt-0.5">
                Manage eligibility criteria and academic qualifications for job postings
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="default"
              onClick={() => fetchEducations(true)}
              disabled={isRefreshing}
              className="h-11 px-4 rounded-2xl border-border/70 hover:bg-muted text-xs font-bold transition-all gap-2"
              title="Reload educations"
            >
              <RefreshCw
                className={cn("h-4 w-4 text-violet-500", isRefreshing && "animate-spin")}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>

            <Button
              onClick={() => setAddDialogOpen(true)}
              className="btn-primary-glow h-11 px-5 rounded-2xl gap-2 font-bold shadow-lg shadow-primary/25 hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <Plus className="h-4 w-4" />
              Add Qualification
            </Button>
          </div>
        </div>
      </div>

      {/* ── 2. Telemetry KPI Cards ────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Qualifications */}
        <Card className="rounded-2xl border border-border/60 bg-card p-4 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Total Qualifications
              </span>
              <div className="text-2xl font-black text-foreground tabular-nums mt-0.5">
                {formatNumber(kpiStats.total)}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">Configured degree levels</p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-violet-500/10 text-violet-500 flex items-center justify-center font-bold">
              <Award className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        {/* Active Qualifications */}
        <Card className="rounded-2xl border border-border/60 bg-card p-4 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Active & Live
              </span>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                {formatNumber(kpiStats.active)}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">Enabled for job filtering</p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold">
              <Activity className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        {/* Inactive Qualifications */}
        <Card className="rounded-2xl border border-border/60 bg-card p-4 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Hidden / Draft
              </span>
              <div className="text-2xl font-black text-amber-500 tabular-nums mt-0.5">
                {formatNumber(kpiStats.inactive)}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">Temporarily disabled</p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
              <Layers className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        {/* Total Associated Jobs */}
        <Card className="rounded-2xl border border-border/60 bg-card p-4 hover:shadow-lg transition-all duration-300">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Associated Jobs
              </span>
              <div className="text-2xl font-black text-blue-600 dark:text-blue-400 tabular-nums mt-0.5">
                {formatNumber(kpiStats.totalJobs)}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-emerald-500" />
                Opportunities by education
              </p>
            </div>
            <div className="h-11 w-11 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold">
              <Briefcase className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── 3. Filters & Search Hub ───────────────────────────────────────── */}
      <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
        <CardContent className="p-4 sm:p-5 space-y-4">
          {/* Quick Segment Tabs */}
          <div className="flex flex-wrap gap-1.5 border-b border-border/40 pb-3">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5",
                statusFilter === "all"
                  ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                  : "bg-muted/50 text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              All Qualifications
              <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-background/25">
                {kpiStats.total}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("active")}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5",
                statusFilter === "active"
                  ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/25"
                  : "bg-muted/50 text-muted-foreground hover:text-emerald-600 hover:bg-emerald-500/10"
              )}
            >
              Active Only
              <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-background/25">
                {kpiStats.active}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("inactive")}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all inline-flex items-center gap-1.5",
                statusFilter === "inactive"
                  ? "bg-amber-600 text-white shadow-sm shadow-amber-600/25"
                  : "bg-muted/50 text-muted-foreground hover:text-amber-600 hover:bg-amber-500/10"
              )}
            >
              Inactive Only
              <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-background/25">
                {kpiStats.inactive}
              </span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:max-w-md">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search qualification by name or slug..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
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

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              {isAnyFilterActive && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-10 px-3 rounded-xl text-xs font-semibold text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                  onClick={clearAllFilters}
                >
                  <X className="h-3.5 w-3.5 mr-1" /> Clear Filter
                </Button>
              )}

              {/* View Mode Toggle */}
              <div className="flex items-center p-1 rounded-xl bg-muted/60 border border-border/60">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={cn(
                    "p-1.5 rounded-lg transition-all",
                    viewMode === "grid"
                      ? "bg-card text-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  title="Grid Cards View"
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={cn(
                    "p-1.5 rounded-lg transition-all",
                    viewMode === "table"
                      ? "bg-card text-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  title="Table View"
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── 4. Main Content (Grid vs Table) ───────────────────────────────── */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3">
          <span className="h-7 w-7 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
          <span className="text-sm font-semibold tracking-wide text-muted-foreground">
            Loading education qualifications...
          </span>
        </div>
      ) : filteredItems.length === 0 ? (
        <Card className="rounded-2xl border border-border/60 bg-card p-12 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted/60 text-muted-foreground mb-3">
            <GraduationCap className="h-7 w-7" />
          </div>
          <p className="text-base font-bold text-foreground">No qualifications found</p>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Try adjusting your search query, clearing your active filter, or add a new education level.
          </p>
          {isAnyFilterActive && (
            <Button
              variant="outline"
              size="sm"
              className="mt-4 rounded-xl text-xs font-semibold"
              onClick={clearAllFilters}
            >
              Clear Active Filters
            </Button>
          )}
        </Card>
      ) : viewMode === "grid" ? (
        /* ── Grid View ── */
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredItems.map((item) => (
            <Card
              key={item.id}
              className="rounded-2xl border border-border/60 bg-card hover:border-violet-500/40 transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] hover:shadow-lg hover:-translate-y-0.5 overflow-hidden group"
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/15 to-indigo-500/10 border border-violet-500/25 text-violet-600 dark:text-violet-400 font-black text-xs shadow-inner group-hover:scale-105 transition-transform">
                      <GraduationCap className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-foreground text-sm tracking-tight truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                        {item.name}
                      </h3>
                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-mono mt-0.5">
                        <span className="truncate">/{item.slug}</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(item.slug, "Qualification Slug")}
                          className="opacity-50 hover:opacity-100 transition-opacity"
                          title="Copy Slug"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <Switch
                    checked={item.isActive}
                    onCheckedChange={(checked) => handleToggleActive(item.id, checked)}
                    className="data-[state=checked]:bg-emerald-500 shrink-0 scale-90"
                    title={item.isActive ? "Active (Click to disable)" : "Inactive (Click to activate)"}
                  />
                </div>

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-border/40 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-foreground/80">
                    <Briefcase className="h-3.5 w-3.5 text-violet-500" />
                    <span className="tabular-nums">{item.jobCount}</span>
                    <span className="text-[11px] text-muted-foreground">jobs</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 rounded-lg text-xs font-semibold gap-1 text-muted-foreground hover:text-foreground hover:bg-muted"
                      onClick={() => handleOpenEdit(item)}
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 rounded-lg text-xs font-semibold gap-1 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10"
                      onClick={() => {
                        setSelectedItem(item);
                        setDeleteDialogOpen(true);
                      }}
                    >
                      <Trash2 className="h-3 w-3" /> Delete
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        /* ── Table View ── */
        <Card className="rounded-2xl border border-border/60 overflow-hidden bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)]">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50 bg-muted/30">
                    <th
                      className="text-left font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-4 px-5 cursor-pointer select-none hover:text-foreground transition-colors"
                      onClick={() => toggleSort("name")}
                    >
                      <div className="flex items-center gap-1.5">
                        Qualification Name <ArrowUpDown className="h-3 w-3" />
                      </div>
                    </th>
                    <th className="text-left font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-4 px-3">
                      Slug
                    </th>
                    <th className="text-left font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-4 px-3">
                      Status
                    </th>
                    <th
                      className="text-center font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-4 px-3 cursor-pointer select-none hover:text-foreground transition-colors"
                      onClick={() => toggleSort("jobCount")}
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        Linked Jobs <ArrowUpDown className="h-3 w-3" />
                      </div>
                    </th>
                    <th className="text-right font-bold uppercase tracking-wider text-[11px] text-muted-foreground py-4 px-5">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/20">
                  {filteredItems.map((item) => (
                    <tr
                      key={item.id}
                      className="group border-b border-border/20 last:border-0 hover:bg-muted/30 dark:hover:bg-white/[0.02] transition-colors duration-150"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 font-bold text-xs">
                            <GraduationCap className="h-4 w-4" />
                          </div>
                          <span className="font-bold text-foreground group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                            {item.name}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground">
                          <span>/{item.slug}</span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(item.slug, "Qualification Slug")}
                            className="opacity-50 hover:opacity-100 transition-opacity"
                            title="Copy Slug"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={item.isActive}
                            onCheckedChange={(checked) => handleToggleActive(item.id, checked)}
                            className="data-[state=checked]:bg-emerald-500 scale-90"
                          />
                          <span
                            className={cn(
                              "text-xs font-bold",
                              item.isActive
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-muted-foreground"
                            )}
                          >
                            {item.isActive ? "Active" : "Inactive"}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className="bg-muted/50 text-foreground font-bold text-xs px-2.5 py-0.5 rounded-lg border-border/60"
                        >
                          {formatNumber(item.jobCount)} jobs
                        </Badge>
                      </td>

                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-all"
                            onClick={() => handleOpenEdit(item)}
                            title="Edit Qualification"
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
                            title="Delete Qualification"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── 5. Edit Education Dialog ─────────────────────────────────────── */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="rounded-2xl border-border/70 bg-card shadow-2xl max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <div className="h-10 w-10 rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center font-bold">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold">Edit Qualification</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Update degree or qualification name and listing visibility.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {selectedItem && (
            <div className="space-y-4 mt-2">
              <div className="space-y-1.5">
                <Label htmlFor="editName" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Education Name
                </Label>
                <Input
                  id="editName"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="h-10 rounded-xl bg-background/80 border-border/70 text-sm"
                  disabled={saving}
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 p-3.5">
                <div>
                  <Label htmlFor="editActive" className="text-xs font-bold text-foreground cursor-pointer">
                    Active for Qualification Browsing
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Candidates can filter career opportunities by this degree
                  </p>
                </div>
                <Switch
                  id="editActive"
                  checked={editActive}
                  onCheckedChange={setEditActive}
                  className="data-[state=checked]:bg-emerald-500"
                  disabled={saving}
                />
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              disabled={saving}
              className="h-10 rounded-xl font-semibold text-xs"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveChanges}
              disabled={saving}
              className="btn-primary-glow h-10 rounded-xl font-bold text-xs"
            >
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── 6. Add Education Dialog ──────────────────────────────────────── */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="rounded-2xl border-border/70 bg-card shadow-2xl max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <div className="h-10 w-10 rounded-2xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center font-bold">
                <Plus className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold">Add Qualification</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Add a new academic eligibility level (e.g. 10th Pass, Diploma, B.Tech).
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label htmlFor="addName" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Education Name *
              </Label>
              <Input
                id="addName"
                value={addName}
                onChange={(e) => {
                  const val = e.target.value;
                  setAddName(val);
                  if (
                    !addSlug ||
                    addSlug ===
                      addName
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/(^-|-$)+/g, "")
                  ) {
                    setAddSlug(
                      val
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/(^-|-$)+/g, "")
                    );
                  }
                }}
                placeholder="e.g., Post Graduate Diploma"
                className="h-10 rounded-xl bg-background/80 border-border/70 text-sm"
                disabled={creating}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="addSlug" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                URL Slug
              </Label>
              <Input
                id="addSlug"
                value={addSlug}
                onChange={(e) => setAddSlug(e.target.value)}
                placeholder="e.g., post-graduate-diploma"
                className="h-10 rounded-xl bg-background/80 border-border/70 text-sm font-mono"
                disabled={creating}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button
              variant="outline"
              onClick={() => setAddDialogOpen(false)}
              disabled={creating}
              className="h-10 rounded-xl font-semibold text-xs"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddEducation}
              disabled={creating}
              className="btn-primary-glow h-10 rounded-xl font-bold text-xs"
            >
              {creating ? "Creating..." : "Create Qualification"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── 7. Delete Confirmation Dialog ─────────────────────────────────── */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="h-10 w-10 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center font-bold">
                <Trash2 className="h-5 w-5" />
              </div>
              <DialogTitle className="text-lg font-bold">
                Delete Qualification
              </DialogTitle>
            </div>
            <DialogDescription className="text-sm text-muted-foreground leading-relaxed">
              Are you sure you want to delete{" "}
              <span className="font-bold text-foreground">
                "{selectedItem?.name}"
              </span>
              ? This action will unlink this education requirement from all associated job openings.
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
              onClick={handleDeleteEducation}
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

export default Educations;
