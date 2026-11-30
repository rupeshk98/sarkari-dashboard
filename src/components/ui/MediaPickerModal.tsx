"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { toast } from "sonner";
import { X, Search, Upload, Loader2, Image as ImageIcon, Check, Copy, Trash2, RefreshCw, Grid3X3, LayoutList, Expand, ChevronLeft, ChevronRight, ExternalLink, Edit2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { uploadToImageKit } from "@/lib/imagekit-upload";
import { getImageKitThumbnail, getImageSizePresets } from "@/lib/imagekit";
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

interface MediaPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
}

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
};

export const MediaPickerModal = ({ open, onClose, onSelect }: MediaPickerModalProps) => {
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [isDragging, setIsDragging] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [lightboxFile, setLightboxFile] = useState<MediaFile | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const [lightboxEditingName, setLightboxEditingName] = useState("");
  const [isLightboxEditingOpen, setIsLightboxEditingOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  const fetchFiles = useCallback(async (q = "") => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({ path: "/sarkariresult", limit: "100" });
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
      setIsLightboxEditingOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to rename file");
    } finally {
      setIsRenaming(false);
    }
  };

  const isMountedRef = useRef(false);

  useEffect(() => {
    if (open) {
      fetchFiles();
      setSelected(null);
      isMountedRef.current = true;
    } else {
      isMountedRef.current = false;
    }
  }, [open, fetchFiles]);

  // Debounced search
  useEffect(() => {
    if (!open) return;
    if (!isMountedRef.current) {
      isMountedRef.current = true;
      return;
    }
    const timer = setTimeout(() => fetchFiles(search), 400);
    return () => clearTimeout(timer);
  }, [search, open, fetchFiles]);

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
    try {
      await uploadToImageKit(file, "/sarkariresult");
      toast.success("File uploaded!");
      fetchFiles(search);
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (fileId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeletingId(fileId);
    try {
      const res = await fetch(`/api/media?fileId=${fileId}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      toast.success("File deleted");
      setFiles((prev) => prev.filter((f) => f.fileId !== fileId));
      if (selected === fileId) setSelected(null);
    } catch (err: any) {
      toast.error(err.message || "Delete failed");
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopyUrl = (url: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(url);
    toast.success("URL copied!");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleUpload(file);
  };

  const selectedFile = files.find((f) => f.fileId === selected);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-5xl max-h-[90vh] flex flex-col rounded-xl bg-card border border-border shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <ImageIcon className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-semibold text-foreground">Media Library</h2>
              <p className="text-xs text-muted-foreground">{files.length} files</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 px-2.5 text-xs font-medium gap-1.5 rounded-lg border-border"
              onClick={() => fetchFiles(search)}
              disabled={isLoading}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8 px-3 text-xs font-medium gap-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
            >
              {isUploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              {isUploading ? "Uploading..." : "Upload New"}
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-8 w-8 rounded-lg hover:bg-muted"
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-3 px-5 py-2.5 border-b border-border shrink-0 bg-muted/20">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search files..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-xs bg-background border-border rounded-lg"
            />
          </div>
          <div className="flex items-center p-0.5 rounded-lg bg-muted/50 border border-border">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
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

        {/* Content */}
        <div className="flex flex-1 overflow-hidden min-h-0">
          {/* File Grid / List */}
          <div
            ref={dropZoneRef}
            className="flex-1 overflow-y-auto p-4"
            onDrop={handleDrop}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
          >
            {isDragging && (
              <div className="absolute inset-4 rounded-xl border-2 border-dashed border-primary bg-primary/5 flex items-center justify-center z-10 pointer-events-none">
                <p className="text-sm font-medium text-primary">Drop to upload</p>
              </div>
            )}

            {isLoading ? (
              <div className="flex items-center justify-center h-40">
                <Loader2 className="h-6 w-6 text-muted-foreground animate-spin" />
              </div>
            ) : files.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-40 gap-2.5">
                <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                  <ImageIcon className="h-5 w-5 text-muted-foreground" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-foreground">No files found</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {search ? "Try a different search term" : "Upload your first image"}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs gap-1.5 rounded-lg border-border"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload Image
                </Button>
              </div>
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2">
                {files.map((file) => (
                  <div
                    key={file.fileId}
                    onClick={() => setSelected(selected === file.fileId ? null : file.fileId)}
                    onDoubleClick={(e) => { e.stopPropagation(); setLightboxFile(file); }}
                    className={`
                      relative group rounded-lg overflow-hidden border cursor-pointer
                      transition-colors duration-150
                      ${selected === file.fileId
                        ? "border-primary ring-2 ring-primary/20 shadow-xs"
                        : "border-border hover:border-primary/40"
                      }
                    `}
                  >
                    <div className="relative aspect-square bg-muted/30">
                      <Image
                        src={getImageKitThumbnail(file.url, 300)}
                        alt={file.name}
                        fill
                        unoptimized
                        priority
                        className="object-cover"
                        sizes="120px"
                      />
                      <div className="absolute bottom-1 left-1 right-1 flex items-center justify-between pointer-events-none z-10">
                        <span className="px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-medium text-white shadow-xs">
                          {formatBytes(file.size)}
                        </span>
                      </div>
                    </div>

                    {/* Selected indicator */}
                    {selected === file.fileId && (
                      <div className="absolute top-1 right-1 h-4.5 w-4.5 rounded-full bg-primary flex items-center justify-center">
                        <Check className="h-3 w-3 text-primary-foreground" />
                      </div>
                    )}

                    {/* Hover actions */}
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-1">
                      <button
                        type="button"
                        onClick={(e) => handleCopyUrl(file.url, e)}
                        className="h-6 w-6 rounded bg-white/20 hover:bg-white/30 flex items-center justify-center text-white"
                        title="Copy URL"
                      >
                        <Copy className="h-3 w-3 text-white" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setLightboxFile(file); }}
                        className="h-6 w-6 rounded bg-white/20 hover:bg-white/30 flex items-center justify-center text-white"
                        title="View Full Size"
                      >
                        <Expand className="h-3 w-3 text-white" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDelete(file.fileId, e)}
                        disabled={deletingId === file.fileId}
                        className="h-6 w-6 rounded bg-destructive/80 hover:bg-destructive flex items-center justify-center text-white"
                        title="Delete"
                      >
                        {deletingId === file.fileId ? (
                          <Loader2 className="h-3 w-3 text-white animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3 text-white" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* List View */
              <div className="space-y-1">
                {files.map((file) => (
                  <div
                    key={file.fileId}
                    onClick={() => setSelected(selected === file.fileId ? null : file.fileId)}
                    onDoubleClick={(e) => { e.stopPropagation(); setLightboxFile(file); }}
                    className={`
                      flex items-center gap-3 p-2 rounded-lg cursor-pointer border
                      transition-colors duration-150
                      ${selected === file.fileId
                        ? "border-primary bg-primary/5"
                        : "border-border hover:bg-muted/40"
                      }
                    `}
                  >
                    <div className="relative h-10 w-10 rounded overflow-hidden bg-muted shrink-0 border border-border/40">
                      <Image
                        src={getImageKitThumbnail(file.url, 100)}
                        alt={file.name}
                        fill
                        className="object-cover"
                        sizes="40px"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">{file.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatBytes(file.size)}
                        {file.width && file.height && ` · ${file.width}×${file.height}`}
                      </p>
                    </div>
                    {selected === file.fileId && (
                      <Check className="h-4 w-4 text-primary shrink-0" />
                    )}
                    <button
                      type="button"
                      onClick={(e) => handleCopyUrl(file.url, e)}
                      className="h-6 w-6 rounded hover:bg-muted flex items-center justify-center shrink-0 text-muted-foreground hover:text-foreground"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(file.fileId, e)}
                      disabled={deletingId === file.fileId}
                      className="h-6 w-6 rounded hover:bg-destructive/10 flex items-center justify-center shrink-0 text-muted-foreground hover:text-destructive"
                    >
                      {deletingId === file.fileId ? (
                        <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
                      ) : (
                        <Trash2 className="h-3 w-3 text-destructive" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Panel — selected file details */}
          {selectedFile && (
            <div className="w-72 border-l border-border flex flex-col shrink-0 overflow-y-auto bg-muted/5">
              <div className="p-3 border-b border-border bg-muted/20">
                <p className="text-xs font-semibold text-foreground">File Details &amp; Sizes</p>
              </div>
              <div className="p-3 space-y-3 flex-1">
                <div className="relative aspect-video w-full rounded-lg overflow-hidden bg-muted/30 border border-border">
                  <Image
                    src={getImageKitThumbnail(selectedFile.url, 450)}
                    alt={selectedFile.name}
                    fill
                    className="object-cover"
                    sizes="224px"
                  />
                </div>
                <div className="space-y-1 bg-card p-2.5 rounded-lg border border-border">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Name</p>
                    <p className="text-xs font-medium text-foreground break-all">{selectedFile.name}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-border/40 mt-1 text-xs">
                    <div>
                      <p className="text-[11px] font-normal text-muted-foreground">Size</p>
                      <p className="text-xs font-medium text-foreground">{formatBytes(selectedFile.size)}</p>
                    </div>
                    {selectedFile.width && selectedFile.height && (
                      <div>
                        <p className="text-[11px] font-normal text-muted-foreground">Dimensions</p>
                        <p className="text-xs font-mono font-medium text-foreground">{selectedFile.width}×{selectedFile.height}px</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Size Presets for insertion & copying */}
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Sizes &amp; Transforms</span>
                    <span className="text-[10px] text-muted-foreground font-normal">CDN Auto</span>
                  </p>
                  <div className="space-y-1">
                    {getImageSizePresets(selectedFile.url).slice(0, 4).map((preset) => (
                      <div
                        key={preset.key}
                        className="p-1.5 rounded-md bg-card border border-border hover:border-primary/30 flex items-center justify-between gap-1 text-[11px]"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-foreground truncate text-[11px]">{preset.name}</p>
                          <span className="text-[10px] text-muted-foreground font-mono">{preset.tag}</span>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 px-2 text-[10px] font-medium hover:bg-primary hover:text-primary-foreground rounded"
                          onClick={() => {
                            onSelect(preset.url);
                          }}
                        >
                          Use
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-border bg-muted/20 shrink-0">
          <p className="text-xs text-muted-foreground">
            {selected ? "1 file selected" : "Click a file to select it"}
          </p>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" className="h-8 px-3 text-xs rounded-lg border-border" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8 px-3 text-xs gap-1.5 bg-primary text-primary-foreground font-medium rounded-lg"
              disabled={!selected}
              onClick={() => {
                if (selectedFile) onSelect(selectedFile.url);
              }}
            >
              <Check className="h-3.5 w-3.5" />
              Use Selected
            </Button>
          </div>
        </div>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleUpload(file);
          e.target.value = "";
        }}
      />

      {/* Lightbox */}
      {lightboxFile && (() => {
        const idx = files.findIndex(f => f.fileId === lightboxFile.fileId);
        return (
          <div
            className="fixed inset-0 z-[110] flex items-center justify-center"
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
                      className="h-8 text-xs px-3 bg-primary text-primary-foreground hover:bg-primary/90 shrink-0 font-medium"
                      onClick={async () => {
                        await handleRename(lightboxFile.fileId, lightboxEditingName);
                        setLightboxFile((prev) => (prev ? { ...prev, name: lightboxEditingName.trim() } : null));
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
                      className="px-2.5 py-1 rounded-md bg-white/15 hover:bg-primary hover:text-primary-foreground text-xs font-semibold text-white flex items-center gap-1.5 shrink-0 transition-colors ml-1"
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
                    onClick={(e) => {
                      e.stopPropagation();
                      navigator.clipboard.writeText(lightboxFile.url);
                      toast.success("URL copied!");
                    }}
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
};
