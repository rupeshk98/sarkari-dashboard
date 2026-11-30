"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Map,
  MapPin,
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
  Globe,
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
import type { State } from "@prisma/client";

const States = () => {
  const [items, setItems] = useState<State[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | 'active' | 'inactive'
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [sortField, setSortField] = useState<keyof State>("name");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  // Dialog states
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<State | null>(null);

  // Edit form states
  const [editName, setEditName] = useState("");
  const [editCode, setEditCode] = useState("");
  const [editActive, setEditActive] = useState(false);

  // Add form states
  const [addName, setAddName] = useState("");
  const [addCode, setAddCode] = useState("");
  const [addSlug, setAddSlug] = useState("");

  const fetchStates = async (isManualRefresh: boolean = false) => {
    if (isManualRefresh) setIsRefreshing(true);
    else setLoading(true);

    try {
      const response = await fetch("/api/states");
      if (!response.ok) {
        throw new Error("Failed to fetch states");
      }
      const data = await response.json();
      setItems(Array.isArray(data) ? data : []);
      if (isManualRefresh) {
        toast.success("States list reloaded!");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to load states");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStates();
  }, []);

  const copyToClipboard = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success(`Copied ${label} to clipboard!`);
  };

  // Telemetry KPIs
  const kpiStats = useMemo(() => {
    const total = items.length;
    const active = items.filter((s) => s.isActive).length;
    const inactive = items.filter((s) => !s.isActive).length;
    const totalJobs = items.reduce(
      (acc, curr) => acc + (curr.jobCount || 0),
      0,
    );
    return { total, active, inactive, totalJobs };
  }, [items]);

  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        const matchSearch =
          search.trim() === "" ||
          item.name.toLowerCase().includes(search.toLowerCase()) ||
          item.code.toLowerCase().includes(search.toLowerCase()) ||
          item.slug.toLowerCase().includes(search.toLowerCase());

        let matchStatus = true;
        if (statusFilter === "active") matchStatus = item.isActive === true;
        else if (statusFilter === "inactive")
          matchStatus = item.isActive === false;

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

  const toggleSort = (field: keyof State) => {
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
      prev.map((item) =>
        item.id === id ? { ...item, isActive: active } : item,
      ),
    );
    try {
      const response = await fetch("/api/states", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isActive: active }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update state status");
      }
      toast.success(`State marked as ${active ? "Active" : "Inactive"}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to update state status");
      // Revert status
      setItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, isActive: !active } : item,
        ),
      );
    }
  };

  const handleOpenEdit = (item: State) => {
    setSelectedItem(item);
    setEditName(item.name);
    setEditCode(item.code);
    setEditActive(item.isActive);
    setEditDialogOpen(true);
  };

  const handleSaveChanges = async () => {
    if (!selectedItem) return;
    setSaving(true);
    try {
      const response = await fetch("/api/states", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedItem.id,
          name: editName.trim(),
          code: editCode.toUpperCase().trim(),
          isActive: editActive,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update state");
      }
      setItems((prev) =>
        prev.map((item) => (item.id === selectedItem.id ? data : item)),
      );
      toast.success("State updated successfully");
      setEditDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to update state");
    } finally {
      setSaving(false);
    }
  };

  const handleAddState = async () => {
    if (!addName.trim() || !addCode.trim()) {
      toast.error("State Name and Code are required");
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
      const response = await fetch("/api/states", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: addName.trim(),
          code: addCode.toUpperCase().trim(),
          slug: computedSlug,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to create state");
      }
      setItems((prev) => [...prev, data]);
      toast.success("State created successfully");
      setAddName("");
      setAddCode("");
      setAddSlug("");
      setAddDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to create state");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteState = async () => {
    if (!selectedItem) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/states?id=${selectedItem.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete state");
      }
      setItems((prev) => prev.filter((item) => item.id !== selectedItem.id));
      toast.success("State deleted successfully");
      setDeleteDialogOpen(false);
      setSelectedItem(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete state");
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
      {/* ── 1. Hero Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Map className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                States & UTs
              </h1>
              <Badge variant="outline" className="text-xs font-normal bg-muted/50 border-border text-muted-foreground">
                Regional Directory
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Manage states and union territories for regional government recruitment and portal browsing
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchStates(true)}
            disabled={isRefreshing}
            className="h-9 px-3 rounded-lg border-border hover:bg-muted text-xs font-medium gap-1.5"
            title="Reload states"
          >
            <RefreshCw
              className={cn(
                "h-3.5 w-3.5",
                isRefreshing && "animate-spin",
              )}
            />
            <span className="hidden sm:inline">Refresh</span>
          </Button>

          <Button
            size="sm"
            onClick={() => setAddDialogOpen(true)}
            className="h-9 px-3.5 rounded-lg text-xs font-medium gap-1.5 shadow-none"
          >
            <Plus className="h-3.5 w-3.5" />
            Add State
          </Button>
        </div>
      </div>

      {/* ── 2. Telemetry KPI Cards ────────────────────────────────────────── */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {/* Total States */}
        <div className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Regions</span>
            <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Globe className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-semibold tracking-tight tabular-nums mt-1 text-foreground">
            {formatNumber(kpiStats.total)}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">States & Union Territories</p>
        </div>

        {/* Active States */}
        <div className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Active & Live</span>
            <div className="h-9 w-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-semibold tracking-tight text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
            {formatNumber(kpiStats.active)}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Visible on user state filters</p>
        </div>

        {/* Inactive States */}
        <div className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Hidden / Draft</span>
            <div className="h-9 w-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Layers className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-semibold tracking-tight text-amber-600 dark:text-amber-400 tabular-nums mt-1">
            {formatNumber(kpiStats.inactive)}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">Temporarily disabled regions</p>
        </div>

        {/* Total Associated Jobs */}
        <div className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">State Vacancies</span>
            <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Briefcase className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-semibold tracking-tight text-foreground tabular-nums mt-1">
            {formatNumber(kpiStats.totalJobs)}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
            <TrendingUp className="h-3 w-3 text-emerald-500" />
            Aggregated state opportunities
          </p>
        </div>
      </div>

      {/* ── 3. Filters & Search Hub ───────────────────────────────────────── */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-3.5">
        {/* Quick Segment Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-border/50 pb-3">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={cn(
              "px-3 py-1 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5",
              statusFilter === "all"
                ? "bg-primary text-primary-foreground"
                : "bg-muted/50 text-muted-foreground hover:text-foreground hover:bg-muted",
            )}
          >
            All Regions
            <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-background/25">
              {kpiStats.total}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter("active")}
            className={cn(
              "px-3 py-1 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5",
              statusFilter === "active"
                ? "bg-emerald-600 text-white"
                : "bg-muted/50 text-muted-foreground hover:text-emerald-600 hover:bg-emerald-500/10",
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
              "px-3 py-1 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5",
              statusFilter === "inactive"
                ? "bg-amber-600 text-white"
                : "bg-muted/50 text-muted-foreground hover:text-amber-600 hover:bg-amber-500/10",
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
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search state by name, code, or slug..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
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

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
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

            {/* View Mode Toggle */}
            <div className="flex items-center p-0.5 rounded-lg bg-muted border border-border">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={cn(
                  "p-1.5 rounded-md transition-colors",
                  viewMode === "grid"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
                title="Grid Cards View"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={cn(
                  "p-1.5 rounded-md transition-colors",
                  viewMode === "table"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
                title="Table View"
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── 4. Main Content (Grid vs Table) ───────────────────────────────── */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3">
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <span className="text-xs font-medium text-muted-foreground">
            Loading states and union territories...
          </span>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground mb-3">
            <Map className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-foreground">No states found</p>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Try adjusting your search query, clearing your active filter, or add
            a new state.
          </p>
          {isAnyFilterActive && (
            <Button
              variant="outline"
              size="sm"
              className="mt-4 rounded-lg text-xs font-medium"
              onClick={clearAllFilters}
            >
              Clear Active Filters
            </Button>
          )}
        </div>
      ) : viewMode === "grid" ? (
        /* ── Grid View ── */
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30 flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary font-semibold text-xs">
                      {item.code || <MapPin className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-medium text-foreground text-sm truncate group-hover:text-primary transition-colors">
                        {item.name}
                      </h3>
                      <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground font-mono mt-0.5">
                        <span className="truncate">/{item.slug}</span>
                        <button
                          type="button"
                          onClick={() =>
                            copyToClipboard(item.slug, "State Slug")
                          }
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
                    onCheckedChange={(checked) =>
                      handleToggleActive(item.id, checked)
                    }
                    className="shrink-0 scale-75"
                    title={
                      item.isActive
                        ? "Active (Click to disable)"
                        : "Inactive (Click to activate)"
                    }
                  />
                </div>
              </div>

              <div className="flex items-center justify-between mt-4 pt-3 border-t border-border/40 text-xs">
                <div className="flex items-center gap-1.5 font-medium text-foreground/80">
                  <Briefcase className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="tabular-nums">{item.jobCount}</span>
                  <span className="text-[11px] text-muted-foreground">
                    vacancies
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 rounded-md text-xs font-medium gap-1 text-muted-foreground hover:text-foreground"
                    onClick={() => handleOpenEdit(item)}
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 rounded-md text-xs font-medium gap-1 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10"
                    onClick={() => {
                      setSelectedItem(item);
                      setDeleteDialogOpen(true);
                    }}
                  >
                    <Trash2 className="h-3 w-3" /> Delete
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* ── Table View ── */
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th
                    className="text-left font-medium text-xs text-muted-foreground py-3 px-4 cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => toggleSort("name")}
                  >
                    <div className="flex items-center gap-1.5">
                      State / Territory <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th
                    className="text-center font-medium text-xs text-muted-foreground py-3 px-3 cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => toggleSort("code")}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      Code <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th className="text-left font-medium text-xs text-muted-foreground py-3 px-3">
                    Slug
                  </th>
                  <th className="text-left font-medium text-xs text-muted-foreground py-3 px-3">
                    Status
                  </th>
                  <th
                    className="text-center font-medium text-xs text-muted-foreground py-3 px-3 cursor-pointer select-none hover:text-foreground transition-colors"
                    onClick={() => toggleSort("jobCount")}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      Linked Jobs <ArrowUpDown className="h-3 w-3" />
                    </div>
                  </th>
                  <th className="text-right font-medium text-xs text-muted-foreground py-3 px-4">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    className="group hover:bg-muted/40 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary font-medium text-xs">
                          {item.code || <MapPin className="h-3.5 w-3.5" />}
                        </div>
                        <span className="font-medium text-foreground group-hover:text-primary transition-colors">
                          {item.name}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <Badge
                        variant="outline"
                        className="bg-muted/50 text-foreground font-mono font-medium text-xs px-2 py-0.5 rounded-md border-border uppercase"
                      >
                        {item.code}
                      </Badge>
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1 text-xs font-mono text-muted-foreground">
                        <span>/{item.slug}</span>
                        <button
                          type="button"
                          onClick={() =>
                            copyToClipboard(item.slug, "State Slug")
                          }
                          className="opacity-50 hover:opacity-100 transition-opacity"
                          title="Copy Slug"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={item.isActive}
                          onCheckedChange={(checked) =>
                            handleToggleActive(item.id, checked)
                          }
                          className="scale-75"
                        />
                        <span
                          className={cn(
                            "text-xs font-medium",
                            item.isActive
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-muted-foreground",
                          )}
                        >
                          {item.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <Badge
                        variant="outline"
                        className="bg-muted/50 text-foreground font-medium text-xs px-2 py-0.5 rounded-md border-border"
                      >
                        {formatNumber(item.jobCount)} vacancies
                      </Badge>
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground"
                          onClick={() => handleOpenEdit(item)}
                          title="Edit State"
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
                          title="Delete State"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── 5. Edit State Dialog ─────────────────────────────────────────── */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="rounded-xl border-border bg-card max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <MapPin className="h-4 w-4" />
              </div>
              <div>
                <DialogTitle className="text-base font-semibold">
                  Edit State
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Update state name, 2-letter abbreviation code, and portal
                  visibility.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {selectedItem && (
            <div className="space-y-4 mt-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="editName"
                  className="text-xs font-medium text-muted-foreground"
                >
                  State Name
                </Label>
                <Input
                  id="editName"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="h-9 rounded-lg bg-background border-border text-sm"
                  disabled={saving}
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="editCode"
                  className="text-xs font-medium text-muted-foreground"
                >
                  State Code (2-letter)
                </Label>
                <Input
                  id="editCode"
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value.toUpperCase())}
                  maxLength={2}
                  className="h-9 rounded-lg bg-background border-border text-sm font-mono uppercase"
                  disabled={saving}
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/20 p-3">
                <div>
                  <Label
                    htmlFor="editActive"
                    className="text-xs font-medium text-foreground cursor-pointer"
                  >
                    Active for Regional Browsing
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Candidates can filter jobs and entrance exams by this region
                  </p>
                </div>
                <Switch
                  id="editActive"
                  checked={editActive}
                  onCheckedChange={setEditActive}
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
              className="h-9 rounded-lg text-xs font-medium"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveChanges}
              disabled={saving}
              className="h-9 rounded-lg text-xs font-medium"
            >
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── 6. Add State Dialog ──────────────────────────────────────────── */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="rounded-xl border-border bg-card max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <Plus className="h-4 w-4" />
              </div>
              <div>
                <DialogTitle className="text-base font-semibold">
                  Add New State
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Add a new State or Union Territory to regional job
                  directories.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label
                htmlFor="addName"
                className="text-xs font-medium text-muted-foreground"
              >
                State Name *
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
                        .replace(/(^-|-$)+/g, ""),
                    );
                  }
                }}
                placeholder="e.g., Puducherry"
                className="h-9 rounded-lg bg-background border-border text-sm"
                disabled={creating}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label
                  htmlFor="addCode"
                  className="text-xs font-medium text-muted-foreground"
                >
                  State Code *
                </Label>
                <Input
                  id="addCode"
                  value={addCode}
                  onChange={(e) => setAddCode(e.target.value.toUpperCase())}
                  placeholder="e.g., PY"
                  maxLength={2}
                  className="h-9 rounded-lg bg-background border-border text-sm font-mono uppercase"
                  disabled={creating}
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="addSlug"
                  className="text-xs font-medium text-muted-foreground"
                >
                  URL Slug
                </Label>
                <Input
                  id="addSlug"
                  value={addSlug}
                  onChange={(e) => setAddSlug(e.target.value)}
                  placeholder="e.g., puducherry"
                  className="h-9 rounded-lg bg-background border-border text-sm font-mono"
                  disabled={creating}
                />
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 mt-4">
            <Button
              variant="outline"
              onClick={() => setAddDialogOpen(false)}
              disabled={creating}
              className="h-9 rounded-lg text-xs font-medium"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddState}
              disabled={creating}
              className="h-9 rounded-lg text-xs font-medium"
            >
              {creating ? "Creating..." : "Create State"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── 7. Delete Confirmation Dialog ─────────────────────────────────── */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-md rounded-xl">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="h-9 w-9 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center">
                <Trash2 className="h-4 w-4" />
              </div>
              <DialogTitle className="text-base font-semibold">
                Delete State
              </DialogTitle>
            </div>
            <DialogDescription className="text-sm text-muted-foreground leading-relaxed">
              Are you sure you want to delete{" "}
              <span className="font-semibold text-foreground">
                "{selectedItem?.name}" ({selectedItem?.code})
              </span>
              ? This action will remove the regional tag from all associated job
              posts and candidate browse filters.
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
              onClick={handleDeleteState}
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

export default States;
