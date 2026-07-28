"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { uploadToImageKit } from "@/lib/imagekit-upload";
import { toast } from "sonner";
import { Image as ImageIcon, Upload, Search, Trash2, Copy, Loader2, Grid3X3, LayoutList, RefreshCw, X, Check, Info, Expand, ChevronLeft, ChevronRight, ExternalLink, Edit2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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

function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function MediaPage() {
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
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

      const newUrl = data.file?.url || oldUrl;
      const newPath = data.file?.filePath || targetFile?.filePath;
      const trimmedName = newName.trim();

      setFiles((prev) =>
        prev.map((f) => (f.fileId === fileId ? { ...f, name: trimmedName, url: newUrl, filePath: newPath } : f))
      );
      if (detailFile && detailFile.fileId === fileId) {
        setDetailFile((prev) => (prev ? { ...prev, name: trimmedName, url: newUrl, filePath: newPath } : null));
      }
      setIsEditingNameOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to rename file");
    } finally {
      setIsRenaming(false);
    }
  };

  const isMountedRef = useRef(false);

  useEffect(() => {
    if (!isMountedRef.current) {
      isMountedRef.current = true;
      fetchFiles();
      return;
    }
    const timer = setTimeout(() => fetchFiles(search), 400);
    return () => clearTimeout(timer);
  }, [search, fetchFiles]);

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    const validFiles = Array.from(fileList).filter((f) => {
      if (!f.type.startsWith("image/")) {
        toast.error(`${f.name}: Only images are allowed`);
        return false;
      }
      if (f.size > 5 * 1024 * 1024) {
        toast.error(`${f.name}: File too large (max 5MB)`);
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    setIsUploading(true);
    setUploadProgress(0);

    let uploaded = 0;
    const total = validFiles.length;

    for (let i = 0; i < total; i++) {
      const file = validFiles[i];
      try {
        await uploadToImageKit(file, "/sarkariresult", (p) => {
          const currentTotalProgress = Math.round(((i + p / 100) / total) * 100);
          setUploadProgress(currentTotalProgress);
        });
        uploaded++;
      } catch (err: any) {
        toast.error(`${file.name}: ${err.message || "Upload failed"}`);
      }
    }

    if (uploaded > 0) {
      toast.success(`${uploaded} file${uploaded > 1 ? "s" : ""} uploaded!`);
      fetchFiles(search);
    }
    setIsUploading(false);
    setUploadProgress(0);
  };

  const handleDelete = async (fileIds: string[]) => {
    setDeletingIds(new Set(fileIds));
    let deleted = 0;
    for (const fileId of fileIds) {
      try {
        const res = await fetch(`/api/media?fileId=${fileId}`, { method: "DELETE" });
        if (!res.ok) {
          const d = await res.json();
          throw new Error(d.error || "Delete failed");
        }
        deleted++;
      } catch (err: any) {
        toast.error(err.message || "Delete failed");
      }
    }
    if (deleted > 0) {
      toast.success(`${deleted} file${deleted > 1 ? "s" : ""} deleted`);
      setFiles((prev) => prev.filter((f) => !fileIds.includes(f.fileId)));
      setSelected(new Set());
      if (detailFile && fileIds.includes(detailFile.fileId)) setDetailFile(null);
    }
    setDeletingIds(new Set());
  };

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    toast.success("URL copied to clipboard!");
  };

  const toggleSelect = (fileId: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(fileId)) next.delete(fileId);
      else next.add(fileId);
      return next;
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleUploadFiles(e.dataTransfer.files);
  };

  // Lightbox keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!lightboxFile) return;
      if (e.key === "Escape") { setLightboxFile(null); return; }
      const idx = files.findIndex(f => f.fileId === lightboxFile.fileId);
      if (e.key === "ArrowRight" && idx < files.length - 1) setLightboxFile(files[idx + 1]);
      if (e.key === "ArrowLeft" && idx > 0) setLightboxFile(files[idx - 1]);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxFile, files]);

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] -m-6">
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept="image/*"
        multiple
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleUploadFiles(e.target.files);
            e.target.value = "";
          }
        }}
      />
      {/* Page Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-border/60 shrink-0 bg-background/95 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-primary to-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/25">
            <ImageIcon className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">Media Library</h1>
            <p className="text-xs text-muted-foreground">
              Powered by ImageKit · {files.length} files
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs gap-1.5"
            onClick={() => fetchFiles(search)}
            disabled={isLoading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-8 text-xs gap-1.5 bg-gradient-to-r from-primary to-orange-500 hover:from-primary/95 hover:to-orange-500/95 text-white border-0 shadow-md shadow-orange-500/10 hover:shadow-lg"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
          >
            {isUploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            {isUploading ? `Uploading ${uploadProgress}%` : "Upload Images"}
          </Button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-3 px-6 py-3 border-b border-border/40 bg-muted/20 shrink-0">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            id="media-search"
            placeholder="Search files..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-sm bg-background"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2 top-1/2 -translate-y-1/2"
            >
              <X className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          )}
        </div>

        {selected.size > 0 && (
          <div className="flex items-center gap-2 ml-2">
            <Badge variant="secondary" className="h-7 text-xs px-2.5">
              {selected.size} selected
            </Badge>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1.5 text-red-500 hover:text-red-600 hover:border-red-300"
              onClick={() => handleDelete(Array.from(selected))}
              disabled={deletingIds.size > 0}
            >
              {deletingIds.size > 0 ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Trash2 className="h-3 w-3" />
              )}
              Delete Selected
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => setSelected(new Set())}
            >
              Clear
            </Button>
          </div>
        )}

        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-muted-foreground hidden sm:block">
            {files.length} files
          </span>
          <div className="flex items-center border rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={`p-1.5 transition-colors ${viewMode === "grid" ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`p-1.5 transition-colors ${viewMode === "list" ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden min-h-0">
        {/* File area with drag & drop */}
        <div
          className="flex-1 overflow-y-auto relative"
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) setIsDragging(false);
          }}
        >
          {/* Drag overlay */}
          {isDragging && (
            <div className="absolute inset-0 z-20 rounded-xl border-2 border-dashed border-primary bg-primary/5 flex flex-col items-center justify-center gap-3 pointer-events-none m-4">
              <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                <Upload className="h-7 w-7 text-primary" />
              </div>
              <p className="text-sm font-bold text-primary">Drop images here to upload</p>
            </div>
          )}

          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-full gap-3">
              <Loader2 className="h-8 w-8 text-muted-foreground animate-spin" />
              <p className="text-sm text-muted-foreground">Loading media...</p>
            </div>
          ) : files.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4">
              <div className="h-20 w-20 rounded-3xl bg-gradient-to-br from-primary/10 to-orange-500/10 flex items-center justify-center">
                <ImageIcon className="h-10 w-10 text-primary/60" />
              </div>
              <div className="text-center">
                <p className="text-base font-bold text-foreground">
                  {search ? "No files match your search" : "Your media library is empty"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {search
                    ? "Try a different search term"
                    : "Upload images to get started. Drag & drop or click the button above."}
                </p>
              </div>
              {!search && (
                <Button
                  type="button"
                  size="sm"
                  className="gap-2 bg-gradient-to-r from-primary to-orange-500 hover:from-primary/95 hover:to-orange-500/95 text-white border-0"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-4 w-4" />
                  Upload Your First Image
                </Button>
              )}
            </div>
          ) : viewMode === "grid" ? (
            <div className="p-4 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2">
              {files.map((file) => {
                const isSelected = selected.has(file.fileId);
                const isDeleting = deletingIds.has(file.fileId);
                return (
                  <div
                    key={file.fileId}
                    className={`
                      relative group rounded-xl overflow-hidden border-2 cursor-pointer
                      transition-all duration-150
                      ${isSelected
                        ? "border-primary shadow-lg shadow-primary/20"
                        : "border-transparent hover:border-border"
                      }
                      ${isDeleting ? "opacity-40 pointer-events-none" : ""}
                    `}
                    onClick={() => {
                      setDetailFile(file);
                      setLightboxFile(file);
                    }}
                  >
                    <div className="relative aspect-square bg-muted/50">
                      <Image
                        src={file.thumbnailUrl || file.url}
                        alt={file.name}
                        fill
                        unoptimized
                        priority
                        className="object-cover"
                        sizes="150px"
                      />
                    </div>

                    {/* Checkbox */}
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSelect(file.fileId);
                      }}
                      className={`
                        absolute top-1.5 left-1.5 h-5 w-5 rounded-md border-2 border-white/80
                        flex items-center justify-center transition-all z-10 cursor-pointer
                        ${isSelected ? "bg-primary border-primary" : "bg-black/30 opacity-0 group-hover:opacity-100"}
                      `}
                    >
                      {isSelected && <Check className="h-3 w-3 text-white" />}
                    </div>

                    {/* Hover overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="absolute top-1 right-1">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); setLightboxFile(file); }}
                          className="h-6 w-6 rounded bg-black/40 hover:bg-black/60 flex items-center justify-center"
                          title="View Full Size"
                        >
                          <Expand className="h-3 w-3 text-white" />
                        </button>
                      </div>
                      <div className="absolute bottom-1 left-1 right-1 flex gap-1">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleCopyUrl(file.url); }}
                          className="flex-1 h-6 rounded text-[10px] font-medium text-white bg-white/20 hover:bg-white/30 flex items-center justify-center gap-1"
                        >
                          <Copy className="h-3 w-3" />
                          Copy
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleDelete([file.fileId]); }}
                          className="h-6 w-6 rounded bg-red-500/80 hover:bg-red-600 flex items-center justify-center shrink-0"
                        >
                          <Trash2 className="h-3 w-3 text-white" />
                        </button>
                      </div>
                    </div>

                    {isDeleting && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Loader2 className="h-5 w-5 text-white animate-spin" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            /* List View */
            <div className="p-4 space-y-1">
              {files.map((file) => {
                const isSelected = selected.has(file.fileId);
                const isDeleting = deletingIds.has(file.fileId);
                return (
                  <div
                    key={file.fileId}
                    onClick={() => {
                      setDetailFile(file);
                      setLightboxFile(file);
                    }}
                    className={`
                      flex items-center gap-3 p-2.5 rounded-xl cursor-pointer border
                      transition-all duration-150
                      ${isSelected ? "border-primary bg-primary/5" : "border-transparent hover:bg-muted/50"}
                      ${isDeleting ? "opacity-40 pointer-events-none" : ""}
                    `}
                  >
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSelect(file.fileId);
                      }}
                      className={`
                        h-5 w-5 rounded border-2 flex items-center justify-center shrink-0 cursor-pointer
                        ${isSelected ? "bg-primary border-primary" : "border-border"}
                      `}
                    >
                      {isSelected && <Check className="h-3 w-3 text-white" />}
                    </div>
                    <div className="relative h-10 w-10 rounded-lg overflow-hidden bg-muted shrink-0">
                      <Image
                        src={file.thumbnailUrl || file.url}
                        alt={file.name}
                        fill
                        className="object-cover"
                        sizes="40px"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatBytes(file.size)}
                        {file.width && ` · ${file.width}×${file.height}px`}
                        {" · "}
                        {formatDate(file.createdAt)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleCopyUrl(file.url); }}
                      className="h-7 w-7 rounded-lg hover:bg-muted flex items-center justify-center shrink-0"
                      title="Copy URL"
                    >
                      <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleDelete([file.fileId]); }}
                      disabled={isDeleting}
                      className="h-7 w-7 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center justify-center shrink-0"
                      title="Delete"
                    >
                      {isDeleting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5 text-red-500" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Detail Panel */}
        {detailFile && (
          <div className="w-64 border-l border-border/60 flex flex-col shrink-0 bg-muted/10">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border/40">
              <p className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 text-muted-foreground" />
                File Details
              </p>
              <button
                type="button"
                onClick={() => { setDetailFile(null); setSelected(new Set()); }}
                className="h-6 w-6 rounded hover:bg-muted flex items-center justify-center"
              >
                <X className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {/* Preview — click to open lightbox */}
              <div
                className="relative aspect-video w-full rounded-xl overflow-hidden bg-muted border border-border/40 cursor-zoom-in group"
                onClick={() => setLightboxFile(detailFile)}
                title="Click to view full size"
              >
                <Image
                  src={detailFile.url}
                  alt={detailFile.name}
                  fill
                  className="object-contain"
                  sizes="256px"
                />
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
                  <div className="h-8 w-8 rounded-full bg-black/50 flex items-center justify-center">
                    <Expand className="h-4 w-4 text-white" />
                  </div>
                </div>
              </div>

              {/* Details */}
              <div className="space-y-3">
                {/* Name & Rename */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      File Name
                    </p>
                    {!isEditingNameOpen && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingName(detailFile.name);
                          setIsEditingNameOpen(true);
                        }}
                        className="text-[11px] font-semibold text-brand hover:underline flex items-center gap-1"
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
                        className="h-8 text-xs bg-background"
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
                          className="h-7 text-xs px-3 bg-brand text-white hover:bg-brand/90"
                          onClick={() => handleRename(detailFile.fileId, editingName)}
                          disabled={isRenaming}
                        >
                          {isRenaming ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            "Save"
                          )}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-foreground font-medium break-all">{detailFile.name}</p>
                  )}
                </div>

                {[
                  { label: "Size", value: formatBytes(detailFile.size) },
                  detailFile.width && detailFile.height
                    ? { label: "Dimensions", value: `${detailFile.width} × ${detailFile.height}px` }
                    : null,
                  { label: "Uploaded", value: formatDate(detailFile.createdAt) },
                  { label: "Type", value: detailFile.fileType || "image" },
                ]
                  .filter(Boolean)
                  .map((item) => (
                    <div key={item!.label} className="space-y-0.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        {item!.label}
                      </p>
                      <p className="text-xs text-foreground break-all">{item!.value}</p>
                    </div>
                  ))}

                {/* URL with copy */}
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Image URL
                  </p>
                  <div className="flex gap-1 items-start">
                    <p className="text-[10px] text-muted-foreground break-all flex-1 leading-relaxed">
                      {detailFile.url}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(detailFile.url)}
                      className="shrink-0 mt-0.5 h-5 w-5 rounded hover:bg-muted flex items-center justify-center"
                    >
                      <Copy className="h-3 w-3 text-muted-foreground hover:text-foreground" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="space-y-2 pt-2 border-t border-border/40">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full h-8 text-xs gap-1.5"
                  onClick={() => setLightboxFile(detailFile)}
                >
                  <Expand className="h-3.5 w-3.5" />
                  View Full Size
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full h-8 text-xs gap-1.5"
                  onClick={() => handleCopyUrl(detailFile.url)}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy URL
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full h-8 text-xs gap-1.5 text-red-500 hover:text-red-600 hover:border-red-300"
                  onClick={() => handleDelete([detailFile.fileId])}
                  disabled={deletingIds.has(detailFile.fileId)}
                >
                  {deletingIds.has(detailFile.fileId) ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  Delete File
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) handleUploadFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Lightbox */}
      {lightboxFile && (() => {
        const idx = files.findIndex(f => f.fileId === lightboxFile.fileId);
        return (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center"
            onClick={() => setLightboxFile(null)}
          >
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/90 backdrop-blur-md" />

            {/* Close */}
            <button
              type="button"
              onClick={() => setLightboxFile(null)}
              className="absolute top-4 right-4 z-10 h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            >
              <X className="h-5 w-5 text-white" />
            </button>

            {/* Prev */}
            {idx > 0 && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setLightboxFile(files[idx - 1]); }}
                className="absolute left-4 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="h-5 w-5 text-white" />
              </button>
            )}

            {/* Next */}
            {idx < files.length - 1 && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setLightboxFile(files[idx + 1]); }}
                className="absolute right-4 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <ChevronRight className="h-5 w-5 text-white" />
              </button>
            )}

            {/* Image */}
            <div
              className="relative z-10 flex flex-col items-center gap-4 px-16 max-w-[90vw] max-h-[90vh]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="relative flex items-center justify-center" style={{ maxWidth: "85vw", maxHeight: "80vh" }}>
                <Image
                  src={lightboxFile.url}
                  alt={lightboxFile.name}
                  width={lightboxFile.width || 1200}
                  height={lightboxFile.height || 800}
                  className="object-contain rounded-xl shadow-2xl"
                  style={{ maxWidth: "85vw", maxHeight: "80vh", width: "auto", height: "auto" }}
                />
              </div>

              {/* Caption bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-black/80 border border-white/10 backdrop-blur-md rounded-xl p-3 sm:px-4 sm:py-2.5 w-full">
                {isLightboxEditingOpen ? (
                  <div className="flex items-center gap-2 flex-1">
                    <Input
                      value={lightboxEditingName}
                      onChange={(e) => setLightboxEditingName(e.target.value)}
                      className="h-8 text-xs bg-white/10 border-white/20 text-white placeholder:text-white/40"
                      placeholder="Enter new file name..."
                      disabled={isRenaming}
                      autoFocus
                    />
                    <Button
                      type="button"
                      size="sm"
                      className="h-8 text-xs px-3 bg-brand text-white hover:bg-brand/90 shrink-0 font-medium"
                      onClick={async () => {
                        await handleRename(lightboxFile.fileId, lightboxEditingName);
                        setLightboxFile((prev) => (prev ? { ...prev, name: lightboxEditingName.trim() } : null));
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
                      className="h-8 text-xs px-2 text-white/70 hover:text-white hover:bg-white/10 shrink-0"
                      onClick={() => setIsLightboxEditingOpen(false)}
                      disabled={isRenaming}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <div className="flex-1 min-w-0 flex flex-wrap items-center gap-2">
                    <div className="min-w-0 max-w-full">
                      <p className="text-sm font-semibold text-white truncate" title={lightboxFile.name}>
                        {lightboxFile.name}
                      </p>
                      <p className="text-[11px] text-white/60">
                        {formatBytes(lightboxFile.size)}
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
                      className="px-2.5 py-1 rounded-md bg-white/15 hover:bg-brand hover:text-white text-xs font-semibold text-white flex items-center gap-1.5 shrink-0 transition-colors ml-1"
                      title="Rename image"
                    >
                      <Edit2 className="h-3.5 w-3.5 text-amber-400" />
                      Rename
                    </button>
                  </div>
                )}
                
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyUrl(lightboxFile.url)}
                    className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-white font-medium flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy URL
                  </button>
                  <a
                    href={lightboxFile.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-white font-medium flex items-center gap-1.5 shrink-0 transition-colors"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open
                  </a>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
