"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Eye, Calendar, ExternalLink, Pencil, Copy, Check, Globe, FileText, MapPin, User, Clock, Briefcase, FileCheck, Info, Sparkles, Link2, Award, BookOpen, GraduationCap, Building2, Landmark, Ticket } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { cn, formatNumber } from "@/lib/utils";

export interface ViewDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: any;
  type:
  | "job"
  | "blog"
  | "result"
  | "admit-card"
  | "syllabus"
  | "answer-key"
  | "admission"
  | "university-update"
  | "scholarship"
  | "yojana";
  editPath?: string;
  isOwnerOrStaff?: boolean;
}

const typeIcons: Record<string, React.ElementType> = {
  job: Briefcase,
  blog: FileText,
  result: Award,
  "admit-card": Ticket,
  syllabus: BookOpen,
  "answer-key": FileCheck,
  admission: GraduationCap,
  "university-update": Building2,
  scholarship: Landmark,
  yojana: Sparkles,
};

const typeLabels: Record<string, string> = {
  job: "Job Post",
  blog: "Blog Post",
  result: "Result",
  "admit-card": "Admit Card",
  syllabus: "Syllabus",
  "answer-key": "Answer Key",
  admission: "Admission",
  "university-update": "University Update",
  scholarship: "Scholarship",
  yojana: "Sarkari Yojana",
};

export const ViewDetailsModal = ({
  open,
  onOpenChange,
  item,
  type,
  editPath,
  isOwnerOrStaff = true,
}: ViewDetailsModalProps) => {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  if (!item) return null;

  const TypeIcon = typeIcons[type] || FileText;

  const handleCopyLink = () => {
    const url = typeof window !== "undefined" ? `${window.location.origin}/${type === 'job' ? 'jobs' : type === 'blog' ? 'blogs' : type === 'result' ? 'results' : type === 'admit-card' ? 'admit-cards' : type === 'syllabus' ? 'syllabus' : type === 'answer-key' ? 'answer-keys' : type === 'admission' ? 'admissions' : type === 'university-update' ? 'university-updates' : type === 'scholarship' ? 'scholarships' : 'yojanas'}/${item.slug}` : item.slug;
    navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success("Link copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const parseCustomLinks = () => {
    if (!item.customLinks) return [];
    try {
      return typeof item.customLinks === "string" ? JSON.parse(item.customLinks) : item.customLinks;
    } catch (e) {
      return [];
    }
  };

  const customLinksList = parseCustomLinks();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] sm:max-w-6xl max-h-[90vh] overflow-y-auto p-0 gap-0 border-border/80 shadow-2xl rounded-xl">
        {/* Visually hidden DialogTitle for accessibility (required by Radix UI) */}
        <DialogHeader className="sr-only">
          <DialogTitle>{item.title || typeLabels[type]}</DialogTitle>
        </DialogHeader>

        {/* Banner / Header */}
        <div className="relative bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white p-6 rounded-t-xl border-b border-white/10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/10 text-white backdrop-blur-sm border border-white/15">
                  <TypeIcon className="h-3.5 w-3.5 text-indigo-400" />
                  {typeLabels[type]}
                </span>

                {item.category && (
                  <Badge variant="secondary" className="bg-indigo-500/20 text-indigo-200 border-indigo-500/30 text-xs">
                    {item.category}
                  </Badge>
                )}

                {item.state && (
                  <Badge variant="outline" className="text-slate-300 border-slate-700 text-xs">
                    <MapPin className="h-3 w-3 mr-1" />
                    {item.state}
                  </Badge>
                )}

                {item.isDraft ? (
                  <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 text-xs">Draft</Badge>
                ) : (
                  <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-xs">Published</Badge>
                )}

                {item.visibility && (
                  <Badge variant="outline" className="text-slate-400 border-slate-700 text-xs uppercase">
                    {item.visibility}
                  </Badge>
                )}
              </div>

              <h2 className="text-xl md:text-2xl font-bold tracking-tight text-white leading-snug">
                {item.title}
              </h2>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex items-center gap-2 shrink-0 self-start md:self-center">
              <Button
                variant="secondary"
                size="sm"
                className="h-8 text-xs gap-1.5 bg-white/10 hover:bg-white/20 text-white border border-white/10"
                onClick={handleCopyLink}
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy Link"}
              </Button>

              {editPath && (
                <Button
                  size="sm"
                  className={cn("h-8 text-xs gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white shadow-md", !isOwnerOrStaff && "opacity-50 cursor-not-allowed")}
                  onClick={() => {
                    if (!isOwnerOrStaff) {
                      toast.error("Authors can only edit or delete their own created posts.");
                      return;
                    }
                    onOpenChange(false);
                    router.push(editPath);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit Post
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Main Body with Tabs */}
        <div className="p-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 bg-muted/60 p-1 rounded-lg">
              <TabsTrigger value="overview" className="text-xs md:text-sm font-medium">Overview & Info</TabsTrigger>
              <TabsTrigger value="description" className="text-xs md:text-sm font-medium">Full Content</TabsTrigger>
              <TabsTrigger value="seo" className="text-xs md:text-sm font-medium">SEO & Metadata</TabsTrigger>
            </TabsList>

            {/* Tab 1: Overview */}
            <TabsContent value="overview" className="space-y-6 mt-0">
              {/* Quick Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5 text-sky-500" /> Views
                  </p>
                  <p className="text-lg font-bold text-foreground mt-1">
                    {formatNumber(item.views || 0)}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5 text-emerald-500" /> Created
                  </p>
                  <p className="text-sm font-semibold text-foreground mt-1">
                    {item.createdAt ? new Date(item.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "N/A"}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-amber-500" /> Updated
                  </p>
                  <p className="text-sm font-semibold text-foreground mt-1">
                    {item.updatedAt ? new Date(item.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "N/A"}
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800">
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <User className="h-3.5 w-3.5 text-purple-500" /> Author ID
                  </p>
                  <p className="text-xs font-mono font-medium text-foreground mt-1 truncate" title={item.authorId || "System Admin"}>
                    {item.authorId ? item.authorId.slice(0, 12) + "..." : "System Admin"}
                  </p>
                </div>
              </div>

              {/* Dynamic Specific Metadata Fields */}
              <div className="rounded-xl border border-border/70 p-4 bg-card space-y-3 shadow-sm">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Info className="h-3.5 w-3.5 text-primary" /> Key Details & Specifications
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                  {item.totalPosts !== undefined && item.totalPosts !== null && (
                    <div>
                      <span className="text-muted-foreground block">Total Posts:</span>
                      <span className="font-semibold text-foreground text-sm">{item.totalPosts || "N/A"}</span>
                    </div>
                  )}

                  {item.ageLimit && (
                    <div>
                      <span className="text-muted-foreground block">Age Limit:</span>
                      <span className="font-medium text-foreground">{item.ageLimit}</span>
                    </div>
                  )}

                  {item.salary && (
                    <div>
                      <span className="text-muted-foreground block">Salary / Pay Scale:</span>
                      <span className="font-medium text-foreground">{item.salary}</span>
                    </div>
                  )}

                  {item.qualification && (
                    <div>
                      <span className="text-muted-foreground block">Qualification:</span>
                      <span className="font-medium text-foreground">{item.qualification}</span>
                    </div>
                  )}

                  {item.applicationFee && (
                    <div>
                      <span className="text-muted-foreground block">Application Fee:</span>
                      <span className="font-medium text-foreground">{item.applicationFee}</span>
                    </div>
                  )}

                  {item.selectionProcess && (
                    <div>
                      <span className="text-muted-foreground block">Selection Process:</span>
                      <span className="font-medium text-foreground">{item.selectionProcess}</span>
                    </div>
                  )}

                  {item.examDate && (
                    <div>
                      <span className="text-muted-foreground block">Exam Date:</span>
                      <span className="font-medium text-foreground">{item.examDate}</span>
                    </div>
                  )}

                  {item.resultDate && (
                    <div>
                      <span className="text-muted-foreground block">Result Date:</span>
                      <span className="font-medium text-foreground">{item.resultDate}</span>
                    </div>
                  )}

                  {item.cutOffMarks && (
                    <div>
                      <span className="text-muted-foreground block">Cut Off Marks:</span>
                      <span className="font-medium text-foreground">{item.cutOffMarks}</span>
                    </div>
                  )}

                  {item.lastDate && (
                    <div>
                      <span className="text-muted-foreground block">Last Date to Apply:</span>
                      <span className="font-medium text-destructive">{item.lastDate}</span>
                    </div>
                  )}

                  {item.university && (
                    <div>
                      <span className="text-muted-foreground block">University:</span>
                      <span className="font-medium text-foreground">{item.university}</span>
                    </div>
                  )}

                  {item.provider && (
                    <div>
                      <span className="text-muted-foreground block">Scholarship Provider:</span>
                      <span className="font-medium text-foreground">{item.provider}</span>
                    </div>
                  )}

                  {item.authority && (
                    <div>
                      <span className="text-muted-foreground block">Issuing Authority:</span>
                      <span className="font-medium text-foreground">{item.authority}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Links & Downloads */}
              <div className="rounded-xl border border-border/70 p-4 bg-card space-y-3 shadow-sm">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Link2 className="h-3.5 w-3.5 text-primary" /> Important Links & Downloads
                </h4>

                <div className="flex flex-wrap gap-2">
                  {item.officialWebsite && (
                    <Button variant="outline" size="sm" asChild className="h-8 text-xs gap-1.5">
                      <Link href={item.officialWebsite} target="_blank" rel="noopener noreferrer">
                        <Globe className="h-3.5 w-3.5 text-blue-500" /> Official Website <ExternalLink className="h-3 w-3" />
                      </Link>
                    </Button>
                  )}

                  {(item.applyLink || item.link) && (
                    <Button variant="outline" size="sm" asChild className="h-8 text-xs gap-1.5 bg-emerald-500/10 border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400">
                      <Link href={typeof item.applyLink === 'string' ? item.applyLink : typeof item.link === 'string' ? item.link : '#'} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-3.5 w-3.5" /> Apply Online
                      </Link>
                    </Button>
                  )}

                  {(item.notificationPdf || item.notificationLink) && (
                    <Button variant="outline" size="sm" asChild className="h-8 text-xs gap-1.5 bg-rose-500/10 border-rose-500/30 text-rose-600 hover:bg-rose-500/20 dark:text-rose-400">
                      <Link href={item.notificationPdf || item.notificationLink} target="_blank" rel="noopener noreferrer">
                        <FileText className="h-3.5 w-3.5" /> Notification PDF
                      </Link>
                    </Button>
                  )}

                  {item.telegramLink && (
                    <Button variant="outline" size="sm" asChild className="h-8 text-xs gap-1.5 bg-sky-500/10 border-sky-500/30 text-sky-600 hover:bg-sky-500/20 dark:text-sky-400">
                      <Link href={item.telegramLink} target="_blank" rel="noopener noreferrer">
                        Telegram Channel
                      </Link>
                    </Button>
                  )}

                  {item.whatsappLink && (
                    <Button variant="outline" size="sm" asChild className="h-8 text-xs gap-1.5 bg-green-500/10 border-green-500/30 text-green-600 hover:bg-green-500/20 dark:text-green-400">
                      <Link href={item.whatsappLink} target="_blank" rel="noopener noreferrer">
                        WhatsApp Group
                      </Link>
                    </Button>
                  )}

                  {customLinksList.map((link: any, idx: number) => (
                    <Button key={idx} variant="outline" size="sm" asChild className="h-8 text-xs gap-1.5">
                      <Link href={link.url || '#'} target="_blank" rel="noopener noreferrer">
                        <Link2 className="h-3.5 w-3.5 text-slate-500" /> {link.label || `Custom Link ${idx + 1}`}
                      </Link>
                    </Button>
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* Tab 2: Full Content / Description */}
            <TabsContent value="description" className="space-y-4 mt-0">
              <div className="rounded-xl border border-border/80 p-5 bg-card min-h-[300px] max-h-[500px] overflow-y-auto">
                {item.description ? (
                  <div
                    className="prose prose-sm max-w-none text-foreground dark:prose-invert prose-headings:font-bold prose-a:text-indigo-500 hover:prose-a:underline prose-table:border prose-td:border prose-th:border prose-th:bg-muted/50 p-1"
                    dangerouslySetInnerHTML={{ __html: item.description }}
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground space-y-2">
                    <FileText className="h-10 w-10 text-muted-foreground/40" />
                    <p className="text-sm font-medium">No main content description drafted.</p>
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Tab 3: SEO & Metadata */}
            <TabsContent value="seo" className="space-y-4 mt-0">
              <div className="rounded-xl border border-border/70 p-4 bg-card space-y-4 shadow-sm text-xs">
                <div>
                  <span className="text-muted-foreground font-semibold block mb-1">SEO Title</span>
                  <p className="font-medium text-foreground bg-muted/50 p-2.5 rounded-lg border border-border/50">
                    {item.metaTitle || item.title || "Not specified"}
                  </p>
                </div>

                <div>
                  <span className="text-muted-foreground font-semibold block mb-1">Meta Description</span>
                  <p className="text-foreground bg-muted/50 p-2.5 rounded-lg border border-border/50 leading-relaxed">
                    {item.metaDescription || "Not specified"}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <span className="text-muted-foreground font-semibold block mb-1">Focus Keyword</span>
                    {item.focusKeyword ? (
                      <Badge variant="secondary" className="bg-purple-500/10 text-purple-600 border-purple-500/20 text-xs">
                        {item.focusKeyword}
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground italic">None</span>
                    )}
                  </div>

                  <div>
                    <span className="text-muted-foreground font-semibold block mb-1">Secondary Keywords</span>
                    {item.secondaryKeywords ? (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {item.secondaryKeywords.split(",").map((kw: string, i: number) => (
                          <Badge key={`${i}-${kw}`} variant="outline" className="text-[11px]">
                            {kw.trim()}
                          </Badge>
                        ))}
                      </div>
                    ) : (
                      <span className="text-muted-foreground italic">None</span>
                    )}
                  </div>
                </div>

                {item.tags && (
                  <div>
                    <span className="text-muted-foreground font-semibold block mb-1">Tags</span>
                    <div className="flex flex-wrap gap-1">
                      {item.tags.split(",").map((tag: string, i: number) => (
                        <Badge key={`${i}-${tag}`} variant="secondary" className="text-[11px] bg-slate-100 dark:bg-slate-800">
                          #{tag.trim()}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
};
