"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { uploadToImageKit } from "@/lib/imagekit-upload";
import { getImageKitThumbnail, getImageSizePresets } from "@/lib/imagekit";
import { toast } from "sonner";
import {
  Image as ImageIcon,
  Upload,
  Search,
  Trash2,
  Copy,
  Loader2,
  Grid3X3,
  LayoutList,
  RefreshCw,
  X,
  Check,
  Info,
  Expand,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Edit2,
  FileImage,
  SlidersHorizontal,
  Layers,
  TrendingUp,
  HardDrive,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn, formatNumber } from "@/lib/utils";
import Image from "next/image";

interface MediaFile {
  fileId: string;
  name: string;
  url: string;
  thumbnailUrl: string;
  size: number;
  fileType: string;
  width?: number;
  height?: number;
  createdAt: string;
  filePath?: string;
}

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
};

const formatDate = (iso: string): string => {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
};

const MediaPage = () => {
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [gridSize, setGridSize] = useState<"sm" | "md" | "lg">("md");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [isDragging, setIsDragging] = useState(false);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());
  const [detailFile, setDetailFile] = useState<MediaFile | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [lightboxFile, setLightboxFile] = useState<MediaFile | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const [editingName, setEditingName] = useState("");
  const [isEditingNameOpen, setIsEditingNameOpen] = useState(false);
  const [lightboxEditingName, setLightboxEditingName] = useState("");
  const [isLightboxEditingOpen, setIsLightboxEditingOpen] = useState(false);
  const [showLightboxPresets, setShowLightboxPresets] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchFiles = useCallback(async (q = "") => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({ path: "/sarkariresult", limit: "200" });
      if (q) params.append("search", q);
      const res = await fetch(`/api/media?${params}`);
      if (!res.ok) throw new Error("Failed to load media");
      const data = await res.json();
      setFiles(Array.isArray(data) ? data : []);
    } catch (err: any) {
      toast.error(err.message || "Failed to load media");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleRename = async (fileId: string, newName: string) => {
    if (!newName || !newName.trim()) {
      toast.error("Please enter a valid file name");
      return;
    }
    const targetFile = files.find((f) => f.fileId === fileId);
    const oldUrl = targetFile?.url || "";

    setIsRenaming(true);
    try {
      const res = await fetch("/api/media", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileId, name: newName.trim(), oldUrl }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to rename file");
      }
      const data = await res.json();
      toast.success("File renamed and database references updated!");

      setFiles((prev) =>
        prev.map((f) =>
          f.fileId === fileId
            ? { ...f, name: newName.trim(), url: data.file?.url || f.url, filePath: data.file?.filePath || f.filePath }
            : f
        )
      );

      if (detailFile && detailFile.fileId === fileId) {
        setDetailFile((prev) =>
          prev
            ? { ...prev, name: newName.trim(), url: data.file?.url || prev.url, filePath: data.file?.filePath || prev.filePath }
            : null
        );
      }
      setIsEditingNameOpen(false);
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Rename failed");
    } finally {
      setIsRenaming(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchFiles(search);
  };

  const handleUpload = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Only image files are allowed");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File size must be less than 5MB");
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);
    try {
      await uploadToImageKit(file, "/sarkariresult", (p) => {
        setUploadProgress(p);
      });
      toast.success("File uploaded successfully!");
      fetchFiles(search);
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDelete = async (fileIds: string[]) => {
    if (!confirm(`Are you sure you want to delete ${fileIds.length} file(s)?`)) return;

    setDeletingIds(new Set(fileIds));
    try {
      for (const id of fileIds) {
        const res = await fetch(`/api/media?fileId=${id}`, { method: "DELETE" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Delete failed");
      }
      toast.success(`${fileIds.length} file(s) deleted`);
      setFiles((prev) => prev.filter((f) => !fileIds.includes(f.fileId)));
      setSelected((prev) => {
        const next = new Set(prev);
        fileIds.forEach((id) => next.delete(id));
        return next;
      });
      if (detailFile && fileIds.includes(detailFile.fileId)) {
        setDetailFile(null);
      }
      if (lightboxFile && fileIds.includes(lightboxFile.fileId)) {
        setLightboxFile(null);
      }
    } catch (err: any) {
      toast.error(err.message || "Delete failed");
    } finally {
      setDeletingIds(new Set());
    }
  };

  const handleCopyUrl = (url: string, label?: string) => {
    navigator.clipboard.writeText(url);
    toast.success(label ? `${label} copied!` : "Image URL copied to clipboard!");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFiles = Array.from(e.dataTransfer.files);
    droppedFiles.forEach((file) => handleUpload(file));
  };

  const toggleSelect = (fileId: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(fileId)) next.delete(fileId);
      else next.add(fileId);
      return next;
    });
  };

  // Keyboard navigation for lightbox
  useEffect(() => {
    if (!lightboxFile) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isLightboxEditingOpen) return;
      if (e.key === "Escape") setLightboxFile(null);
      if (e.key === "ArrowLeft") {
        const idx = files.findIndex((f) => f.fileId === lightboxFile.fileId);
        if (idx > 0) setLightboxFile(files[idx - 1]);
      }
      if (e.key === "ArrowRight") {
        const idx = files.findIndex((f) => f.fileId === lightboxFile.fileId);
        if (idx < files.length - 1) setLightboxFile(files[idx + 1]);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [lightboxFile, files, isLightboxEditingOpen]);

  // Telemetry KPIs
  const kpiStats = useMemo(() => {
    const totalCount = files.length;
    const totalBytes = files.reduce((acc, curr) => acc + (curr.size || 0), 0);
    const totalSelected = selected.size;
    const totalHighRes = files.filter((f) => f.width && f.width >= 1200).length;
    return { totalCount, totalBytes, totalSelected, totalHighRes };
  }, [files, selected]);

  const gridClass =
    gridSize === "sm"
      ? "grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-7 xl:grid-cols-8 gap-2.5"
      : gridSize === "lg"
      ? "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
      : "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5";

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* ── 1. Hero Command Header ────────────────────────────────────────── */}
      <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ImageIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                  Media Library
                </h1>
                <Badge
                  variant="outline"
                  className="bg-muted/60 text-muted-foreground border-border/60 text-xs font-medium"
                >
                  ImageKit CDN
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
                Centralized cloud asset management with instant responsive thumbnail generation and database syncing
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fetchFiles(search)}
              disabled={isLoading}
              className="h-9 px-3 rounded-lg border-border hover:bg-muted text-xs font-medium gap-1.5"
              title="Reload media library"
            >
              <RefreshCw className={cn("h-3.5 w-3.5 text-muted-foreground", isLoading && "animate-spin")} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>

            <Button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="h-9 px-3.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5 text-xs font-medium"
            >
              {isUploading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Uploading {uploadProgress}%</span>
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Media</span>
                </>
              )}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                const selectedFiles = Array.from(e.target.files || []);
                selectedFiles.forEach((file) => handleUpload(file));
                e.target.value = "";
              }}
            />
          </div>
        </div>
      </div>

      {/* ── 2. Telemetry KPI Cards ────────────────────────────────────────── */}
      <div className="grid gap-3.5 grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {/* Total Assets */}
        <Card className="rounded-xl border border-border bg-card p-4 hover:border-primary/30 transition-colors">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-xs font-medium text-muted-foreground">
                Total Assets
              </span>
              <div className="text-2xl font-semibold text-foreground tabular-nums mt-1">
                {formatNumber(kpiStats.totalCount)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Images in cloud storage</p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
              <ImageIcon className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        {/* Cloud Storage */}
        <Card className="rounded-xl border border-border bg-card p-4 hover:border-primary/30 transition-colors">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-xs font-medium text-muted-foreground">
                Storage Used
              </span>
              <div className="text-2xl font-semibold text-blue-600 dark:text-blue-400 tabular-nums mt-1">
                {formatBytes(kpiStats.totalBytes)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">ImageKit CDN volume</p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-blue-500/10 text-blue-500 border border-blue-500/20 flex items-center justify-center shrink-0">
              <HardDrive className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        {/* High Res */}
        <Card className="rounded-xl border border-border bg-card p-4 hover:border-primary/30 transition-colors">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-xs font-medium text-muted-foreground">
                High-Res Images
              </span>
              <div className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
                {formatNumber(kpiStats.totalHighRes)}
              </div>
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-emerald-500" />
                HD assets (≥1200px)
              </p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center justify-center shrink-0">
              <FileImage className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        {/* Selected Batch */}
        <Card className="rounded-xl border border-border bg-card p-4 hover:border-primary/30 transition-colors">
          <CardContent className="p-0 flex items-center justify-between">
            <div>
              <span className="text-xs font-medium text-muted-foreground">
                Selected Assets
              </span>
              <div className="text-2xl font-semibold text-amber-500 tabular-nums mt-1">
                {formatNumber(kpiStats.totalSelected)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">Ready for bulk actions</p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center justify-center shrink-0">
              <Layers className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progress Bar */}
      {isUploading && (
        <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden shrink-0">
          <div
            className="bg-primary h-full transition-all duration-200"
            style={{ width: `${uploadProgress}%` }}
          />
        </div>
      )}

      {/* ── 3. Main Media Explorer ──────────────────────────────────────── */}
      <div className="flex flex-col h-[calc(100vh-21rem)] min-h-[580px] rounded-xl border border-border overflow-hidden bg-card">
        {/* Toolbar Header */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 p-3.5 border-b border-border bg-muted/20 shrink-0">
          <form onSubmit={handleSearch} className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search files by name..."
              className="pl-9 h-9 text-xs rounded-lg bg-background border-border"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  fetchFiles("");
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>

          {selected.size > 0 && (
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="h-8 text-xs px-2.5 rounded-lg font-medium">
                {selected.size} selected
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs gap-1.5 text-destructive hover:bg-destructive/10 rounded-lg"
                onClick={() => handleDelete(Array.from(selected))}
                disabled={deletingIds.size > 0}
              >
                {deletingIds.size > 0 ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                Delete Selected
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 text-xs rounded-lg font-medium"
                onClick={() => setSelected(new Set())}
              >
                Clear
              </Button>
            </div>
          )}

          <div className="ml-auto flex items-center gap-2">
            {/* Image Size Controls for Grid */}
            {viewMode === "grid" && (
              <div className="flex items-center gap-0.5 bg-muted/50 p-0.5 rounded-lg border border-border">
                <span className="text-xs font-medium text-muted-foreground px-1.5 hidden sm:inline">
                  Size:
                </span>
                <button
                  type="button"
                  onClick={() => setGridSize("sm")}
                  title="Small Thumbnails"
                  className={`px-2 py-0.5 rounded-md text-xs font-medium transition-colors ${
                    gridSize === "sm"
                      ? "bg-card text-foreground shadow-sm border border-border"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  S
                </button>
                <button
                  type="button"
                  onClick={() => setGridSize("md")}
                  title="Medium Size (Balanced)"
                  className={`px-2 py-0.5 rounded-md text-xs font-medium transition-colors ${
                    gridSize === "md"
                      ? "bg-card text-foreground shadow-sm border border-border"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  M
                </button>
                <button
                  type="button"
                  onClick={() => setGridSize("lg")}
                  title="Large Cards"
                  className={`px-2 py-0.5 rounded-md text-xs font-medium transition-colors ${
                    gridSize === "lg"
                      ? "bg-card text-foreground shadow-sm border border-border"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  L
                </button>
              </div>
            )}

            <div className="flex items-center p-0.5 rounded-lg bg-muted/50 border border-border">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                title="Grid View"
                className={`p-1 rounded-md transition-colors ${
                  viewMode === "grid"
                    ? "bg-card text-foreground shadow-sm border border-border"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Grid3X3 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                title="List View"
                className={`p-1 rounded-md transition-colors ${
                  viewMode === "list"
                    ? "bg-card text-foreground shadow-sm border border-border"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LayoutList className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* File area with drag & drop */}
        <div className="flex flex-1 overflow-hidden min-h-0">
          <div
            className="flex-1 overflow-y-auto relative p-3 sm:p-5"
            onDrop={handleDrop}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setIsDragging(false);
            }}
          >
            {/* Drag overlay */}
            {isDragging && (
              <div className="absolute inset-0 z-20 rounded-xl border-2 border-dashed border-primary bg-primary/5 flex flex-col items-center justify-center gap-2 pointer-events-none m-4">
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Upload className="h-5 w-5 text-primary" />
                </div>
                <p className="text-sm font-medium text-primary">Drop images here to upload</p>
              </div>
            )}

            {isLoading ? (
              <div className="flex flex-col items-center justify-center h-full gap-2.5 py-16">
                <Loader2 className="h-6 w-6 text-primary animate-spin" />
                <p className="text-xs font-medium text-muted-foreground">Loading media library...</p>
              </div>
            ) : files.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 py-16">
                <div className="h-12 w-12 rounded-xl bg-muted/50 flex items-center justify-center text-muted-foreground">
                  <ImageIcon className="h-6 w-6" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-semibold text-foreground">
                    {search ? "No files match your search" : "Your media library is empty"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 max-w-sm">
                    {search
                      ? "Try a different search term or clear the filter."
                      : "Upload images to get started. Drag & drop or click the upload button above."}
                  </p>
                </div>
                {!search && (
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 px-3.5 rounded-lg gap-1.5 text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload Image
                  </Button>
                )}
              </div>
            ) : viewMode === "grid" ? (
              <div className={gridClass}>
                {files.map((file) => {
                  const isSelected = selected.has(file.fileId);
                  const isDeleting = deletingIds.has(file.fileId);
                  const isCurrentDetail = detailFile?.fileId === file.fileId;
                  return (
                    <div
                      key={file.fileId}
                      className={`
                        relative group rounded-lg overflow-hidden border cursor-pointer flex flex-col
                        transition-colors duration-150 bg-card
                        ${
                          isSelected
                            ? "border-primary ring-2 ring-primary/20 shadow-xs"
                            : isCurrentDetail
                            ? "border-primary/60 shadow-xs"
                            : "border-border hover:border-primary/30"
                        }
                        ${isDeleting ? "opacity-40 pointer-events-none" : ""}
                      `}
                      onClick={() => {
                        setDetailFile(file);
                      }}
                    >
                      {/* Image Area */}
                      <div className="relative aspect-video w-full bg-muted/30 overflow-hidden flex items-center justify-center">
                        <Image
                          src={getImageKitThumbnail(file.url, gridSize === "lg" ? 800 : 500)}
                          alt={file.name}
                          fill
                          unoptimized
                          priority
                          className="object-cover"
                          sizes="(max-width: 768px) 50vw, 300px"
                        />

                        {/* File Size & Dimensions Badge */}
                        <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between pointer-events-none z-10 gap-1">
                          <span className="px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-medium text-white shadow-xs">
                            {formatBytes(file.size)}
                          </span>
                          {file.width && file.height && (
                            <span className="px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-mono text-white/90 shadow-xs truncate">
                              {file.width}×{file.height}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Card Title & Info for Medium & Large modes */}
                      {gridSize !== "sm" && (
                        <div className="p-2.5 border-t border-border bg-muted/10">
                          <p className="text-xs font-medium text-foreground truncate" title={file.name}>
                            {file.name}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate mt-0.5 flex items-center justify-between">
                            <span>{formatDate(file.createdAt)}</span>
                            <span className="text-primary font-medium">{formatBytes(file.size)}</span>
                          </p>
                        </div>
                      )}

                      {/* Checkbox */}
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSelect(file.fileId);
                        }}
                        className={`
                          absolute top-1.5 left-1.5 h-4.5 w-4.5 rounded border
                          flex items-center justify-center transition-colors z-10 cursor-pointer shadow-xs
                          ${isSelected ? "bg-primary border-primary" : "bg-black/50 border-white/70 opacity-0 group-hover:opacity-100"}
                        `}
                      >
                        {isSelected && <Check className="h-3 w-3 text-primary-foreground" />}
                      </div>

                      {/* Hover Overlay with Quick Actions */}
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity z-20 flex flex-col justify-between p-2 pointer-events-none">
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setLightboxFile(file);
                            }}
                            className="h-7 w-7 rounded-md bg-black/60 hover:bg-black/90 text-white flex items-center justify-center pointer-events-auto transition-colors"
                            title="View Full Size"
                          >
                            <Expand className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="flex gap-1.5 pointer-events-auto">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyUrl(file.url);
                            }}
                            className="flex-1 h-7 rounded-md text-xs font-medium text-white bg-white/20 hover:bg-white/30 backdrop-blur-xs flex items-center justify-center gap-1 transition-colors"
                          >
                            <Copy className="h-3 w-3" />
                            Copy URL
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete([file.fileId]);
                            }}
                            className="h-7 w-7 rounded-md bg-destructive/80 hover:bg-destructive text-white flex items-center justify-center shrink-0 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      {isDeleting && (
                        <div className="absolute inset-0 bg-black/60 z-30 flex items-center justify-center">
                          <Loader2 className="h-5 w-5 text-white animate-spin" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              /* List View */
              <div className="space-y-1.5">
                {files.map((file) => {
                  const isSelected = selected.has(file.fileId);
                  const isDeleting = deletingIds.has(file.fileId);
                  const isCurrentDetail = detailFile?.fileId === file.fileId;
                  return (
                    <div
                      key={file.fileId}
                      onClick={() => {
                        setDetailFile(file);
                      }}
                      className={`
                        flex items-center gap-3 p-2.5 rounded-lg cursor-pointer border
                        transition-colors duration-150
                        ${
                          isSelected
                            ? "border-primary bg-primary/5"
                            : isCurrentDetail
                            ? "border-primary/50 bg-muted/40"
                            : "border-border hover:bg-muted/40"
                        }
                        ${isDeleting ? "opacity-40 pointer-events-none" : ""}
                      `}
                    >
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSelect(file.fileId);
                        }}
                        className={`
                          h-4.5 w-4.5 rounded border flex items-center justify-center shrink-0 cursor-pointer
                          ${isSelected ? "bg-primary border-primary" : "border-border"}
                        `}
                      >
                        {isSelected && <Check className="h-3 w-3 text-primary-foreground" />}
                      </div>

                      <div className="relative h-11 w-14 rounded-md overflow-hidden bg-muted shrink-0 border border-border/40">
                        <Image
                          src={getImageKitThumbnail(file.url, 200)}
                          alt={file.name}
                          fill
                          className="object-cover"
                          sizes="64px"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">{file.name}</p>
                        <p className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5">
                          <span className="font-medium text-primary bg-primary/10 px-1.5 py-0.2 rounded text-[10.5px]">
                            {formatBytes(file.size)}
                          </span>
                          {file.width && file.height && (
                            <span className="font-mono text-[11px]">{file.width}×{file.height}px</span>
                          )}
                          <span>· {formatDate(file.createdAt)}</span>
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLightboxFile(file);
                        }}
                        className="h-7 w-7 rounded-md hover:bg-muted flex items-center justify-center shrink-0 text-muted-foreground hover:text-foreground"
                        title="Preview"
                      >
                        <Expand className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyUrl(file.url);
                        }}
                        className="h-7 px-2 rounded-md hover:bg-muted flex items-center gap-1.5 shrink-0 text-xs font-medium text-muted-foreground hover:text-foreground"
                        title="Copy URL"
                      >
                        <Copy className="h-3 w-3" />
                        <span>Copy</span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete([file.fileId]);
                        }}
                        disabled={isDeleting}
                        className="h-7 w-7 rounded-md hover:bg-destructive/10 flex items-center justify-center shrink-0 text-muted-foreground hover:text-destructive"
                        title="Delete"
                      >
                        {isDeleting ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* File Detail Sidebar */}
          {detailFile && (
            <div className="w-80 md:w-96 min-w-[300px] border-l border-border flex flex-col shrink-0 bg-muted/5 overflow-y-auto">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/20">
                <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-primary" />
                  File Details &amp; Sizes
                </p>
                <button
                  type="button"
                  onClick={() => setDetailFile(null)}
                  className="h-6 w-6 rounded hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="p-4 space-y-4 flex-1">
                {/* Preview Box */}
                <div
                  className="relative aspect-video w-full rounded-lg overflow-hidden bg-muted/30 border border-border cursor-zoom-in group shadow-xs"
                  onClick={() => setLightboxFile(detailFile)}
                  title="Click to view full size"
                >
                  <Image
                    src={getImageKitThumbnail(detailFile.url, 600)}
                    alt={detailFile.name}
                    fill
                    className="object-contain"
                    sizes="320px"
                  />
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30">
                    <div className="h-8 w-8 rounded-full bg-black/60 flex items-center justify-center text-white shadow-md">
                      <Expand className="h-4 w-4" />
                    </div>
                  </div>
                </div>

                {/* Basic Information */}
                <div className="space-y-2.5 bg-card p-3 rounded-lg border border-border">
                  {/* Name & Rename */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-medium text-muted-foreground">
                        File Name
                      </p>
                      {!isEditingNameOpen && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingName(detailFile.name);
                            setIsEditingNameOpen(true);
                          }}
                          className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
                        >
                          <Edit2 className="h-3 w-3" />
                          Rename
                        </button>
                      )}
                    </div>
                    {isEditingNameOpen ? (
                      <div className="space-y-2 pt-1">
                        <Input
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          className="h-8 text-xs bg-background border-border"
                          placeholder="New file name..."
                          disabled={isRenaming}
                          autoFocus
                        />
                        <div className="flex gap-2 justify-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs px-2"
                            onClick={() => setIsEditingNameOpen(false)}
                            disabled={isRenaming}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            className="h-7 text-xs px-3 bg-primary text-primary-foreground hover:bg-primary/90"
                            onClick={() => handleRename(detailFile.fileId, editingName)}
                            disabled={isRenaming}
                          >
                            {isRenaming ? <Loader2 className="h-3 w-3 animate-spin" /> : "Save"}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-foreground font-medium break-all leading-snug">{detailFile.name}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border/40 text-xs">
                    <div>
                      <p className="text-[11px] font-normal text-muted-foreground">
                        File Size
                      </p>
                      <p className="text-xs font-medium text-foreground">{formatBytes(detailFile.size)}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-normal text-muted-foreground">
                        Dimensions
                      </p>
                      <p className="text-xs font-mono font-medium text-foreground">
                        {detailFile.width && detailFile.height ? `${detailFile.width} × ${detailFile.height}px` : "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-normal text-muted-foreground">
                        Uploaded
                      </p>
                      <p className="text-xs text-foreground">{formatDate(detailFile.createdAt)}</p>
                    </div>
                    <div>
                      <p className="text-[11px] font-normal text-muted-foreground">
                        Format
                      </p>
                      <p className="text-xs text-foreground uppercase">{detailFile.fileType || "image"}</p>
                    </div>
                  </div>
                </div>

                {/* Image Sizes & Transforms Section */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
                      Image Size Presets
                    </p>
                    <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded font-normal">
                      ImageKit CDN
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {getImageSizePresets(detailFile.url).map((preset) => (
                      <div
                        key={preset.key}
                        className="p-2 rounded-lg bg-card border border-border hover:border-primary/30 transition-colors flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="text-xs font-medium text-foreground truncate">{preset.name}</p>
                            <span className="text-[9.5px] font-medium bg-primary/10 text-primary px-1.5 py-0.2 rounded shrink-0">
                              {preset.tag}
                            </span>
                          </div>
                          <p className="text-[11px] text-muted-foreground truncate mt-0.5">{preset.description}</p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopyUrl(preset.url, preset.name)}
                            className="h-7 px-2.5 rounded-md bg-muted hover:bg-primary hover:text-primary-foreground text-xs font-medium transition-colors flex items-center gap-1"
                            title={`Copy ${preset.name} URL`}
                          >
                            <Copy className="h-3 w-3" />
                            Copy
                          </button>
                          <a
                            href={preset.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-7 w-7 rounded-md bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors"
                            title="Open URL"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Lightbox Modal */}
      {lightboxFile && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxFile(null)}
        >
          {/* Close button */}
          <button
            type="button"
            onClick={() => setLightboxFile(null)}
            className="absolute top-4 right-4 z-20 h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <X className="h-4.5 w-4.5" />
          </button>

          {/* Prev */}
          {(() => {
            const idx = files.findIndex((f) => f.fileId === lightboxFile.fileId);
            return (
              <>
                {idx > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightboxFile(files[idx - 1]);
                    }}
                    className="absolute left-4 top-1/2 -translate-y-1/2 z-20 h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                )}
                {idx < files.length - 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightboxFile(files[idx + 1]);
                    }}
                    className="absolute right-4 top-1/2 -translate-y-1/2 z-20 h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                )}

                {/* Content Box */}
                <div
                  className="relative z-10 flex flex-col items-center gap-3 max-w-[95vw] max-h-[92vh] w-full"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div
                    className="relative flex items-center justify-center w-full"
                    style={{ maxHeight: "72vh" }}
                  >
                    <Image
                      src={lightboxFile.url}
                      alt={lightboxFile.name}
                      width={lightboxFile.width || 1200}
                      height={lightboxFile.height || 800}
                      className="object-contain rounded-xl shadow-2xl"
                      style={{ maxHeight: "72vh", maxWidth: "90vw", width: "auto", height: "auto" }}
                    />
                  </div>

                  {/* Caption & Actions Bar */}
                  <div className="flex flex-col gap-2 bg-card/95 border border-border backdrop-blur-md rounded-xl p-3 sm:px-4 sm:py-2.5 w-full max-w-4xl shadow-xl text-foreground">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                      {isLightboxEditingOpen ? (
                        <div className="flex items-center gap-2 flex-1">
                          <Input
                            value={lightboxEditingName}
                            onChange={(e) => setLightboxEditingName(e.target.value)}
                            className="h-8 text-xs bg-background border-border"
                            placeholder="Enter new file name..."
                            disabled={isRenaming}
                            autoFocus
                          />
                          <Button
                            type="button"
                            size="sm"
                            className="h-8 text-xs px-3 bg-primary text-primary-foreground font-medium"
                            onClick={async () => {
                              await handleRename(lightboxFile.fileId, lightboxEditingName);
                              setLightboxFile((prev) =>
                                prev ? { ...prev, name: lightboxEditingName.trim() } : null
                              );
                              setIsLightboxEditingOpen(false);
                            }}
                            disabled={isRenaming}
                          >
                            {isRenaming ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Save"}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 text-xs px-2"
                            onClick={() => setIsLightboxEditingOpen(false)}
                            disabled={isRenaming}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <div className="flex-1 min-w-0 flex flex-wrap items-center gap-2">
                          <div className="min-w-0 max-w-full">
                            <p className="text-xs sm:text-sm font-semibold text-foreground truncate" title={lightboxFile.name}>
                              {lightboxFile.name}
                            </p>
                            <p className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5">
                              <span className="text-primary font-medium">{formatBytes(lightboxFile.size)}</span>
                              {lightboxFile.width && ` · ${lightboxFile.width}×${lightboxFile.height}px`}
                              {` · ${idx + 1} of ${files.length}`}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setLightboxEditingName(lightboxFile.name);
                              setIsLightboxEditingOpen(true);
                            }}
                            className="px-2 py-0.5 rounded-md bg-muted hover:bg-primary hover:text-primary-foreground text-xs font-medium text-foreground flex items-center gap-1 transition-colors"
                            title="Rename image"
                          >
                            <Edit2 className="h-3 w-3 text-muted-foreground" />
                            Rename
                          </button>
                        </div>
                      )}

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setShowLightboxPresets(!showLightboxPresets)}
                          className="h-8 px-2.5 rounded-lg bg-muted hover:bg-muted/80 border border-border text-xs text-foreground font-medium flex items-center gap-1.5 transition-colors"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
                          {showLightboxPresets ? "Hide Sizes" : "Image Sizes"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyUrl(lightboxFile.url, "Original URL")}
                          className="h-8 px-2.5 rounded-lg bg-muted hover:bg-muted/80 text-xs text-foreground font-medium flex items-center gap-1.5 transition-colors"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copy URL
                        </button>
                        <a
                          href={lightboxFile.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-8 px-2.5 rounded-lg bg-muted hover:bg-muted/80 text-xs text-foreground font-medium flex items-center gap-1.5 transition-colors"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Open
                        </a>
                      </div>
                    </div>

                    {/* Expandable Image Sizes in Lightbox */}
                    {showLightboxPresets && (
                      <div className="pt-2 border-t border-border grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {getImageSizePresets(lightboxFile.url).map((preset) => (
                          <div
                            key={preset.key}
                            className="p-2 rounded-lg bg-background border border-border flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="text-[11px] font-medium text-foreground truncate">{preset.name}</p>
                              <span className="text-[10px] text-muted-foreground font-mono">{preset.tag}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopyUrl(preset.url, preset.name)}
                              className="h-6 px-2 rounded-md bg-muted hover:bg-primary hover:text-primary-foreground text-[10px] font-medium text-foreground transition-colors flex items-center gap-1 shrink-0"
                            >
                              <Copy className="h-2.5 w-2.5" />
                              Copy
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            );
          })()}
        </div>
      )}
    </div>
  );
};

export default MediaPage;
