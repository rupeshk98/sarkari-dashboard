"use client";

import { useState, useRef, useCallback } from "react";
import { toast } from "sonner";
import { Upload, X, Image as ImageIcon, FolderOpen, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MediaPickerModal } from "./MediaPickerModal";
import { uploadToImageKit } from "@/lib/imagekit-upload";
import { optimizeImageKitUrl } from "@/lib/imagekit";
import Image from "next/image";

interface ImageUploaderProps {
  value?: string;
  onChange: (url: string) => void;
  folder?: string;
  label?: string;
  accept?: string;
  className?: string;
}

export const ImageUploader = ({
  value,
  onChange,
  folder = "/sarkariresult",
  label = "Featured Image",
  accept = "image/*",
  className,
}: ImageUploaderProps) => {
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = useCallback(
    async (file: File) => {
      if (!file) return;

      // Validate file type
      if (!file.type.startsWith("image/")) {
        toast.error("Only image files are allowed");
        return;
      }

      // Validate file size (5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("File size must be less than 5MB");
        return;
      }

      setIsUploading(true);
      try {
        const data = await uploadToImageKit(file, folder);
        onChange(data.url);
        toast.success("Image uploaded successfully!");
      } catch (err: any) {
        toast.error(err.message || "Upload failed");
      } finally {
        setIsUploading(false);
      }
    },
    [folder, onChange]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleUpload(file);
    e.target.value = ""; // reset
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleUpload(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleRemove = () => {
    onChange("");
  };

  return (
    <div className={className}>
      {label && <Label className="text-sm font-medium mb-2 block">{label}</Label>}

      {value ? (
        /* Preview State */
        <div className="relative group rounded-xl overflow-hidden border border-border bg-muted/20">
          <div className="relative aspect-video w-full">
            <Image
              src={optimizeImageKitUrl(value, { width: 600, quality: "auto", format: "auto" })}
              alt="Featured image preview"
              fill
              unoptimized
              priority
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 400px"
            />
          </div>
          {/* Overlay on hover */}
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="h-8 text-xs font-medium gap-1.5 rounded-lg"
              onClick={() => setShowPicker(true)}
            >
              <FolderOpen className="h-3.5 w-3.5" />
              Change
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              className="h-8 text-xs font-medium gap-1.5 rounded-lg"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
            >
              {isUploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              Upload New
            </Button>
            <Button
              type="button"
              size="icon"
              variant="destructive"
              className="h-8 w-8 rounded-lg"
              onClick={handleRemove}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ) : (
        /* Empty / Upload State */
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={`
            relative border border-dashed rounded-xl p-6 text-center
            transition-colors duration-150 cursor-pointer group
            ${isDragging
              ? "border-primary bg-primary/5"
              : "border-border hover:border-primary/50 hover:bg-muted/30"
            }
          `}
          onClick={() => fileInputRef.current?.click()}
        >
          {isUploading ? (
            <div className="flex flex-col items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center">
                <Loader2 className="h-4.5 w-4.5 text-primary animate-spin" />
              </div>
              <p className="text-xs text-muted-foreground">Uploading...</p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2.5">
              <div className="h-10 w-10 rounded-lg bg-muted/60 flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                <ImageIcon className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
              <div>
                <p className="text-xs font-medium text-foreground">
                  {isDragging ? "Drop to upload" : "Upload image"}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Drag & drop or click to browse
                </p>
                <p className="text-[10px] text-muted-foreground/70 mt-0.5">
                  PNG, JPG, WebP up to 5MB
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Or pick from library */}
      {!value && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-full mt-2 h-8 text-xs font-medium gap-2 rounded-lg border-border"
          onClick={() => setShowPicker(true)}
        >
          <FolderOpen className="h-3.5 w-3.5" />
          Pick from Media Library
        </Button>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Media Picker Modal */}
      <MediaPickerModal
        open={showPicker}
        onClose={() => setShowPicker(false)}
        onSelect={(url: string) => {
          onChange(url);
          setShowPicker(false);
        }}
      />
    </div>
  );
};
