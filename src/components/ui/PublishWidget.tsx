"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Calendar as CalendarIcon, Eye, Key, ChevronUp, ChevronDown, Pin, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { getFrontendUrl } from "@/lib/utils";
import { toast } from "sonner";

interface PublishWidgetProps {
  isDraft: boolean;
  setIsDraft: (val: boolean) => void;
  visibility: string;
  setVisibility: (val: string) => void;
  publishedAt: Date;
  setPublishedAt: (val: Date) => void;
  onSaveDraft: () => void;
  onPublish: () => void;
  onPreview?: () => void;
  isSubmitting: boolean;
  previewUrl?: string;
  slug?: string;
  isEditMode?: boolean;
  onDelete?: () => void;
}

export const PublishWidget = ({
  isDraft,
  setIsDraft,
  visibility,
  setVisibility,
  publishedAt,
  setPublishedAt,
  onSaveDraft,
  onPublish,
  onPreview,
  isSubmitting,
  previewUrl,
  slug,
  isEditMode = false,
  onDelete,
}: PublishWidgetProps) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [editingStatus, setEditingStatus] = useState(false);
  const [editingVisibility, setEditingVisibility] = useState(false);
  const [editingDate, setEditingDate] = useState(false);

  const handlePreview = () => {
    if (onPreview) {
      onPreview();
      return;
    }

    const frontendUrl = getFrontendUrl();

    let activeSlug = slug;
    if (!activeSlug && typeof window !== "undefined") {
      const match = window.location.pathname.match(/\/([^\/]+)\/edit/);
      if (match && match[1] !== "create") {
        activeSlug = match[1];
      }
    }

    const targetUrl =
      previewUrl ||
      (activeSlug ? `${frontendUrl}/post/${activeSlug}?preview=true` : undefined);

    if (targetUrl) {
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    } else {
      toast.error("Please enter a title or URL slug before previewing.");
    }
  };

  return (
    <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-border/40 py-3 px-4 bg-muted/20">
        <CardTitle className="text-sm font-bold tracking-tight text-foreground">Publish</CardTitle>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground"
            onClick={() => setIsCollapsed(!isCollapsed)}
          >
            {isCollapsed ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground"
          >
            <Pin className="h-3.5 w-3.5 rotate-45" />
          </Button>
        </div>
      </CardHeader>

      {!isCollapsed && (
        <CardContent className="p-4 space-y-4">
          {/* Top action buttons */}
          <div className="flex justify-between items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onSaveDraft}
              disabled={isSubmitting}
              className="flex-1 rounded-xl h-8.5 font-bold text-xs border-border/70 hover:border-primary/50 hover:bg-primary/5 transition-all"
            >
              Save Draft
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handlePreview}
              className="flex-1 rounded-xl h-8.5 font-bold text-xs border-border/70 hover:border-primary/50 hover:bg-primary/5 transition-all"
            >
              Preview
            </Button>
          </div>

          {/* Status, Visibility, Publish Immediately */}
          <div className="space-y-3 pt-2 text-xs">
            {/* Status */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="flex items-center gap-2">
                  <Key className="h-4 w-4 text-muted-foreground/80" />
                  <span>
                    Status: <strong className="text-foreground">{isDraft ? "Draft" : "Published"}</strong>
                  </span>
                </span>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={() => setEditingStatus(!editingStatus)}
                  className="h-auto p-0 text-primary font-medium text-xs"
                >
                  {editingStatus ? "Cancel" : "Edit"}
                </Button>
              </div>
              {editingStatus && (
                <div className="flex gap-2 items-center pl-6">
                  <Select
                    value={isDraft ? "draft" : "publish"}
                    onValueChange={(val) => {
                      setIsDraft(val === "draft");
                      setEditingStatus(false);
                    }}
                  >
                    <SelectTrigger className="h-8 text-xs bg-background">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="publish">Published</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            {/* Visibility */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="flex items-center gap-2">
                  <Eye className="h-4 w-4 text-muted-foreground/80" />
                  <span>
                    Visibility:{" "}
                    <strong className="text-foreground capitalize">{visibility}</strong>
                  </span>
                </span>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={() => setEditingVisibility(!editingVisibility)}
                  className="h-auto p-0 text-primary font-medium text-xs"
                >
                  {editingVisibility ? "Cancel" : "Edit"}
                </Button>
              </div>
              {editingVisibility && (
                <div className="flex gap-2 items-center pl-6">
                  <Select
                    value={visibility}
                    onValueChange={(val) => {
                      setVisibility(val);
                      setEditingVisibility(false);
                    }}
                  >
                    <SelectTrigger className="h-8 text-xs bg-background">
                      <SelectValue placeholder="Visibility" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="public">Public</SelectItem>
                      <SelectItem value="private">Private</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            {/* Publish Date */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground/80" />
                  <span>
                    {publishedAt && publishedAt.getTime() > Date.now() + 60000 ? (
                      <>
                        Scheduled for:{" "}
                        <strong className="text-foreground">
                          {format(publishedAt, "MMM dd, yyyy 'at' HH:mm")}
                        </strong>
                      </>
                    ) : (
                      <>
                        Publish:{" "}
                        <strong className="text-foreground">
                          {publishedAt && Math.abs(publishedAt.getTime() - Date.now()) < 120000
                            ? "immediately"
                            : format(publishedAt, "MMM dd, yyyy 'at' HH:mm")}
                        </strong>
                      </>
                    )}
                  </span>
                </span>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={() => setEditingDate(!editingDate)}
                  className="h-auto p-0 text-primary font-medium text-xs"
                >
                  {editingDate ? "Cancel" : "Edit"}
                </Button>
              </div>
              {editingDate && (
                <div className="pl-6 pt-1 flex flex-col gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs justify-start font-normal w-full"
                      >
                        <CalendarIcon className="mr-2 h-3.5 w-3.5" />
                        {publishedAt ? format(publishedAt, "PPP") : <span>Pick a date</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={publishedAt}
                        onSelect={(date) => {
                          if (date) {
                            const newDate = new Date(publishedAt || new Date());
                            newDate.setFullYear(date.getFullYear());
                            newDate.setMonth(date.getMonth());
                            newDate.setDate(date.getDate());
                            setPublishedAt(newDate);
                          }
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <div className="flex gap-1 items-center">
                    <input
                      type="number"
                      min="0"
                      max="23"
                      placeholder="HH"
                      value={publishedAt ? publishedAt.getHours().toString().padStart(2, "0") : "00"}
                      onChange={(e) => {
                        const h = parseInt(e.target.value) || 0;
                        const newDate = new Date(publishedAt || new Date());
                        newDate.setHours(Math.min(23, Math.max(0, h)));
                        setPublishedAt(newDate);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          setEditingDate(false);
                        }
                      }}
                      className="w-12 border rounded px-1.5 py-0.5 text-center text-xs"
                    />
                    <span>:</span>
                    <input
                      type="number"
                      min="0"
                      max="59"
                      placeholder="MM"
                      value={publishedAt ? publishedAt.getMinutes().toString().padStart(2, "0") : "00"}
                      onChange={(e) => {
                        const m = parseInt(e.target.value) || 0;
                        const newDate = new Date(publishedAt || new Date());
                        newDate.setMinutes(Math.min(59, Math.max(0, m)));
                        setPublishedAt(newDate);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          setEditingDate(false);
                        }
                      }}
                      className="w-12 border rounded px-1.5 py-0.5 text-center text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-6 text-[10px] px-1.5 text-muted-foreground hover:text-foreground"
                      onClick={() => {
                        setPublishedAt(new Date());
                        setEditingDate(false);
                      }}
                    >
                      Publish Immediately
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      className="h-6 text-[10px] px-2 ml-auto"
                      onClick={() => setEditingDate(false)}
                    >
                      OK
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer action */}
          <div className="border-t border-border/40 pt-3 flex justify-between items-center bg-muted/20 -mx-4 -mb-4 p-4 rounded-b-2xl">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive/80 hover:text-destructive hover:bg-destructive/10 text-xs font-semibold rounded-xl h-8"
              onClick={() => {
                if (onDelete) {
                  onDelete();
                } else {
                  window.history.back();
                }
              }}
            >
              Move to Trash
            </Button>
            <Button
              type="button"
              onClick={onPublish}
              disabled={isSubmitting}
              className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs px-4 h-9 font-medium rounded-lg transition-colors"
            >
              {isSubmitting
                ? "Saving..."
                : publishedAt && publishedAt.getTime() > Date.now() + 60000
                ? "Schedule"
                : isEditMode
                ? "Update"
                : "Publish"}
            </Button>
          </div>
        </CardContent>
      )}
    </Card>
  );
};
