"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Inbox, Mail, MailCheck, MailWarning, Search, Trash2, Eye,
  Loader2, ChevronDown, ChevronUp, MessageSquare, X, Clock,
  User, Tag, FileText, RefreshCw, CheckCheck, CheckCircle2,
  Copy, ExternalLink, AlertTriangle, Sparkles, Briefcase,
  HelpCircle, Send, CheckSquare, Square,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  title: string | null;
  message: string;
  isRead: boolean;
  createdAt: string;
}

const SUBJECT_CONFIG: Record<
  string,
  { label: string; bg: string; text: string; border: string; icon: React.ElementType }
> = {
  general: {
    label: "General Query",
    bg: "bg-blue-500/10",
    text: "text-blue-500 dark:text-blue-400",
    border: "border-blue-500/20",
    icon: HelpCircle,
  },
  correction: {
    label: "Post Correction",
    bg: "bg-amber-500/10",
    text: "text-amber-500 dark:text-amber-400",
    border: "border-amber-500/20",
    icon: AlertTriangle,
  },
  feedback: {
    label: "Portal Feedback",
    bg: "bg-emerald-500/10",
    text: "text-emerald-500 dark:text-emerald-400",
    border: "border-emerald-500/20",
    icon: Sparkles,
  },
  business: {
    label: "Business Inquiry",
    bg: "bg-purple-500/10",
    text: "text-purple-500 dark:text-purple-400",
    border: "border-purple-500/20",
    icon: Briefcase,
  },
};

const formatDate = (dateStr: string) => {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "Unknown date";
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "Unknown date";
  }
};

const formatRelativeTime = (dateStr: string) => {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "";
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHours = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSec < 60) return "Just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
  } catch {
    return "";
  }
};

const ContactMessages = () => {
  const { data: session, isPending: sessionLoading } = authClient.useSession();
  const currentUser = session?.user;
  const router = useRouter();

  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "unread" | "read">("all");
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");

  // Selection state for batch actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchActionLoading, setBatchActionLoading] = useState(false);

  // Single active detail modal & inline expand
  const [viewingMessage, setViewingMessage] = useState<ContactMessage | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Confirm delete dialog state
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<"single" | "batch" | null>(null);
  const [singleDeleteCandidate, setSingleDeleteCandidate] = useState<string | null>(null);

  // Auth gate
  useEffect(() => {
    if (!sessionLoading && (!currentUser || (currentUser as any).role !== "admin")) {
      router.push("/");
    }
  }, [currentUser, sessionLoading, router]);

  // Fetch messages
  const fetchMessages = useCallback(async (isSilent = false) => {
    if (isSilent) setRefreshing(true);
    else setLoading(true);

    try {
      const res = await fetch("/api/contact-messages");
      if (res.ok) {
        const data = await res.json();
        setMessages(Array.isArray(data) ? data : []);
      } else {
        toast.error("Failed to load messages from server");
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Network error loading messages");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!sessionLoading && currentUser && (currentUser as any).role === "admin") {
      fetchMessages();
    } else if (!sessionLoading && !currentUser) {
      setLoading(false);
    }
  }, [currentUser, sessionLoading, fetchMessages]);

  // Telemetry computations
  const totalCount = messages.length;
  const unreadCount = useMemo(() => messages.filter((m) => !m.isRead).length, [messages]);
  const correctionCount = useMemo(() => messages.filter((m) => m.subject === "correction").length, [messages]);
  const feedbackCount = useMemo(() => messages.filter((m) => m.subject === "feedback" || m.subject === "business").length, [messages]);

  // Filtered & sorted messages
  const filteredMessages = useMemo(() => {
    return messages
      .filter((m) => {
        const term = search.toLowerCase().trim();
        const matchesSearch =
          !term ||
          m.name.toLowerCase().includes(term) ||
          m.email.toLowerCase().includes(term) ||
          m.message.toLowerCase().includes(term) ||
          (m.title && m.title.toLowerCase().includes(term)) ||
          m.subject.toLowerCase().includes(term);

        const matchesStatus =
          statusFilter === "all" ||
          (statusFilter === "unread" ? !m.isRead : m.isRead);

        const matchesSubject =
          subjectFilter === "all" || m.subject.toLowerCase() === subjectFilter.toLowerCase();

        return matchesSearch && matchesStatus && matchesSubject;
      })
      .sort((a, b) => {
        const timeA = new Date(a.createdAt).getTime();
        const timeB = new Date(b.createdAt).getTime();
        return sortOrder === "desc" ? timeB - timeA : timeA - timeB;
      });
  }, [messages, search, statusFilter, subjectFilter, sortOrder]);

  // Mark single as read
  const markAsRead = async (id: string, showToast = false) => {
    try {
      // Optimistic update
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, isRead: true } : m))
      );
      if (viewingMessage && viewingMessage.id === id) {
        setViewingMessage((prev) => (prev ? { ...prev, isRead: true } : null));
      }

      const res = await fetch("/api/contact-messages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      if (!res.ok) {
        throw new Error("Failed to update status on server");
      }

      if (showToast) {
        toast.success("Message marked as read");
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to mark message as read");
      // Revert if error
      fetchMessages(true);
    }
  };

  // Mark all unread as read
  const markAllAsRead = async () => {
    const unreadMessages = messages.filter((m) => !m.isRead);
    if (unreadMessages.length === 0) {
      toast.info("No unread messages");
      return;
    }

    setBatchActionLoading(true);
    // Optimistic
    setMessages((prev) => prev.map((m) => ({ ...m, isRead: true })));

    try {
      await Promise.all(
        unreadMessages.map((m) =>
          fetch("/api/contact-messages", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: m.id }),
          })
        )
      );
      toast.success(`Marked ${unreadMessages.length} messages as read`);
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to mark all messages as read");
      fetchMessages(true);
    } finally {
      setBatchActionLoading(false);
    }
  };

  // Mark selected as read
  const markSelectedAsRead = async () => {
    if (selectedIds.length === 0) return;
    setBatchActionLoading(true);

    const toUpdate = selectedIds.filter((id) => {
      const msg = messages.find((m) => m.id === id);
      return msg && !msg.isRead;
    });

    if (toUpdate.length === 0) {
      toast.info("Selected messages are already read");
      setBatchActionLoading(false);
      return;
    }

    // Optimistic
    setMessages((prev) =>
      prev.map((m) => (selectedIds.includes(m.id) ? { ...m, isRead: true } : m))
    );

    try {
      await Promise.all(
        toUpdate.map((id) =>
          fetch("/api/contact-messages", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id }),
          })
        )
      );
      toast.success(`Marked ${toUpdate.length} message(s) as read`);
      setSelectedIds([]);
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to update selected messages");
      fetchMessages(true);
    } finally {
      setBatchActionLoading(false);
    }
  };

  // Delete single message execution
  const executeDeleteSingle = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/contact-messages?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== id));
        setSelectedIds((prev) => prev.filter((item) => item !== id));
        if (viewingMessage?.id === id) {
          setViewingMessage(null);
        }
        toast.success("Message deleted successfully");
      } else {
        toast.error("Failed to delete message");
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Failed to delete message");
    } finally {
      setDeletingId(null);
      setConfirmDeleteTarget(null);
      setSingleDeleteCandidate(null);
    }
  };

  // Batch delete execution
  const executeBatchDelete = async () => {
    if (selectedIds.length === 0) return;
    setBatchActionLoading(true);

    const count = selectedIds.length;
    try {
      await Promise.all(
        selectedIds.map((id) =>
          fetch(`/api/contact-messages?id=${id}`, { method: "DELETE" })
        )
      );
      setMessages((prev) => prev.filter((m) => !selectedIds.includes(m.id)));
      if (viewingMessage && selectedIds.includes(viewingMessage.id)) {
        setViewingMessage(null);
      }
      setSelectedIds([]);
      toast.success(`Deleted ${count} messages`);
    } catch (err: any) {
      console.error(err);
      toast.error("Failed to delete some messages");
      fetchMessages(true);
    } finally {
      setBatchActionLoading(false);
      setConfirmDeleteTarget(null);
    }
  };

  // Inline accordion expand
  const toggleExpand = (id: string) => {
    const isOpening = expandedId !== id;
    setExpandedId(isOpening ? id : null);
    if (isOpening) {
      const msg = messages.find((m) => m.id === id);
      if (msg && !msg.isRead) markAsRead(id);
    }
  };

  // Modal open
  const openDetailModal = (msg: ContactMessage) => {
    setViewingMessage(msg);
    if (!msg.isRead) {
      markAsRead(msg.id);
    }
  };

  // Selection handlers
  const toggleSelect = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredMessages.length && filteredMessages.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredMessages.map((m) => m.id));
    }
  };

  // Copy helper
  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`Copied ${label} to clipboard!`);
  };

  // Loading state
  if (sessionLoading || loading || !currentUser || (currentUser as any).role !== "admin") {
    return (
      <div className="flex h-[55vh] items-center justify-center">
        <div className="flex items-center gap-3.5 px-6 py-4 rounded-3xl border border-blue-500/20 bg-card/80 backdrop-blur-xl shadow-xl">
          <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
          <p className="text-sm font-semibold text-foreground">
            Synchronizing Candidate Inbox...
          </p>
        </div>
      </div>
    );
  }

  const allFilteredSelected =
    filteredMessages.length > 0 && selectedIds.length === filteredMessages.length;

  return (
    <div className="space-y-7 pb-16">
      {/* ── Glassmorphic Command Hero Header ── */}
      <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-card via-card/95 to-muted/30 p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] backdrop-blur-xl">
        {/* Glow backlight */}
        <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-blue-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 -bottom-16 h-72 w-72 rounded-full bg-indigo-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/25 ring-1 ring-white/20">
              <MessageSquare className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                  Contact Inquiries & Feedback
                </h1>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 shadow-sm">
                  <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                  Live Sync
                </span>
              </div>
              <p className="text-sm font-medium text-muted-foreground mt-1 max-w-2xl">
                Real-time communications hub for applicant queries, candidate support, portal feedback, and post error corrections.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-center flex-wrap">
            {unreadCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={markAllAsRead}
                disabled={batchActionLoading}
                className="h-10 px-4 rounded-xl border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-blue-600 dark:text-blue-400 font-bold flex items-center gap-2 shadow-sm transition-all"
              >
                <CheckCheck className="h-4 w-4" />
                Mark All Read ({unreadCount})
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchMessages(true)}
              disabled={refreshing}
              className="h-10 px-4 rounded-xl border-border/70 bg-background/80 hover:bg-muted font-bold flex items-center gap-2 shadow-sm transition-all"
            >
              <RefreshCw className={`h-4 w-4 text-muted-foreground ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* ── 4 Executive Telemetry & KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Inquiries */}
        <Card className="rounded-2xl border border-border/60 bg-gradient-to-br from-card via-card/95 to-blue-500/5 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Total Inquiries
              </p>
              <h3 className="text-3xl font-extrabold text-foreground mt-1 tabular-nums">
                {totalCount}
              </h3>
              <p className="text-xs text-muted-foreground mt-1 font-medium">
                Lifetime submissions
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-500 shrink-0">
              <Inbox className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        {/* Action Needed / Unread */}
        <Card className="rounded-2xl border border-border/60 bg-gradient-to-br from-card via-card/95 to-amber-500/5 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Action Needed
              </p>
              <div className="flex items-center gap-2 mt-1">
                <h3 className="text-3xl font-extrabold text-foreground tabular-nums">
                  {unreadCount}
                </h3>
                {unreadCount > 0 && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-black bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                    Unread
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1 font-medium">
                {totalCount > 0
                  ? `${Math.round((unreadCount / totalCount) * 100)}% pending review`
                  : "Inbox completely clear"}
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shrink-0">
              <MailWarning className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        {/* Post Corrections */}
        <Card className="rounded-2xl border border-border/60 bg-gradient-to-br from-card via-card/95 to-rose-500/5 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Post Corrections
              </p>
              <h3 className="text-3xl font-extrabold text-foreground mt-1 tabular-nums">
                {correctionCount}
              </h3>
              <p className="text-xs text-muted-foreground mt-1 font-medium">
                Content reports & typos
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-500 shrink-0">
              <AlertTriangle className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        {/* Feedback & Business */}
        <Card className="rounded-2xl border border-border/60 bg-gradient-to-br from-card via-card/95 to-emerald-500/5 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Feedback & Partnerships
              </p>
              <h3 className="text-3xl font-extrabold text-foreground mt-1 tabular-nums">
                {feedbackCount}
              </h3>
              <p className="text-xs text-muted-foreground mt-1 font-medium">
                Suggestions & proposals
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 shrink-0">
              <Sparkles className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Advanced Control, Search & Filter Bar ── */}
      <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
        <CardContent className="p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
            {/* Search input */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search candidates by name, email, subject, or message keyword..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 pr-9 h-11 rounded-xl bg-background/80 border-input/80 text-sm focus-visible:ring-primary/20 shadow-sm"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-0.5 rounded-md"
                  title="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Read/Unread Filter Tabs */}
            <div className="flex gap-1 p-1 bg-muted/50 rounded-xl border border-border/60 shrink-0">
              {(["all", "unread", "read"] as const).map((status) => {
                const count =
                  status === "all"
                    ? totalCount
                    : status === "unread"
                    ? unreadCount
                    : totalCount - unreadCount;
                const isActive = statusFilter === status;

                return (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize transition-all duration-200 flex items-center gap-1.5 ${
                      isActive
                        ? "bg-card text-foreground shadow-sm border border-border/70"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span>{status}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                        isActive
                          ? "bg-primary/10 text-primary"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Secondary Controls: Subject Filter + Sort Order + Batch Checkbox */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-border/40 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-muted-foreground uppercase text-[10px] tracking-wider">
                Topic:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "all", label: "All Topics" },
                  { id: "general", label: "General" },
                  { id: "correction", label: "Correction" },
                  { id: "feedback", label: "Feedback" },
                  { id: "business", label: "Business" },
                ].map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSubjectFilter(s.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                      subjectFilter === s.id
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Sort Order */}
              <button
                onClick={() => setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))}
                className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground font-semibold px-2.5 py-1 rounded-lg bg-muted/40 hover:bg-muted/70 transition-colors"
                title="Toggle sort direction"
              >
                <Clock className="h-3.5 w-3.5" />
                <span>{sortOrder === "desc" ? "Newest First" : "Oldest First"}</span>
              </button>

              {/* Select All Checkbox */}
              {filteredMessages.length > 0 && (
                <button
                  onClick={toggleSelectAll}
                  className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground font-semibold px-2.5 py-1 rounded-lg bg-muted/40 hover:bg-muted/70 transition-colors"
                >
                  {allFilteredSelected ? (
                    <CheckSquare className="h-3.5 w-3.5 text-blue-500" />
                  ) : (
                    <Square className="h-3.5 w-3.5" />
                  )}
                  <span>Select All ({filteredMessages.length})</span>
                </button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Floating Batch Action Bar (When Items Selected) ── */}
      {selectedIds.length > 0 && (
        <div className="sticky top-20 z-30 flex items-center justify-between gap-3 p-3 sm:p-4 rounded-2xl border border-blue-500/30 bg-card/95 backdrop-blur-xl shadow-2xl animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 px-2.5 items-center justify-center rounded-xl bg-blue-500 text-white text-xs font-bold shadow-sm">
              {selectedIds.length}
            </span>
            <span className="text-xs sm:text-sm font-bold text-foreground">
              message{selectedIds.length > 1 ? "s" : ""} selected
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={markSelectedAsRead}
              disabled={batchActionLoading}
              className="h-9 px-3 rounded-xl border-border/80 font-bold text-xs flex items-center gap-1.5 bg-background hover:bg-muted"
            >
              {batchActionLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <MailCheck className="h-3.5 w-3.5 text-emerald-500" />
              )}
              Mark Read
            </Button>

            <Button
              variant="destructive"
              size="sm"
              onClick={() => setConfirmDeleteTarget("batch")}
              disabled={batchActionLoading}
              className="h-9 px-3 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Selected
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedIds([])}
              className="h-9 px-2.5 rounded-xl text-xs text-muted-foreground hover:text-foreground font-semibold"
            >
              Deselect
            </Button>
          </div>
        </div>
      )}

      {/* ── Messages List ── */}
      {filteredMessages.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-4 text-center text-muted-foreground gap-3.5 bg-card rounded-3xl border border-dashed border-border/70 shadow-sm">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-muted/50 border border-border/60">
            <Mail className="h-8 w-8 text-muted-foreground/60" />
          </div>
          <div>
            <p className="text-base font-bold text-foreground">No inquiries match your criteria</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm">
              {search || statusFilter !== "all" || subjectFilter !== "all"
                ? "Try adjusting your search terms or filters to see more results."
                : "No candidate messages have been submitted yet."}
            </p>
          </div>
          {(search || statusFilter !== "all" || subjectFilter !== "all") && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setSubjectFilter("all");
              }}
              className="mt-2 h-9 px-4 rounded-xl text-xs font-bold border-border/70"
            >
              Clear All Filters
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredMessages.map((msg) => {
            const isSelected = selectedIds.includes(msg.id);
            const isExpanded = expandedId === msg.id;
            const subjectCfg = SUBJECT_CONFIG[msg.subject] || {
              label: msg.subject,
              bg: "bg-muted",
              text: "text-muted-foreground",
              border: "border-border",
              icon: Tag,
            };
            const SubjectIcon = subjectCfg.icon;

            return (
              <div
                key={msg.id}
                className={`group rounded-2xl border transition-all duration-300 overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] ${
                  isSelected
                    ? "border-blue-500 ring-2 ring-blue-500/20 bg-blue-500/[0.03]"
                    : !msg.isRead
                    ? "border-blue-500/40 bg-gradient-to-r from-blue-500/[0.07] via-card to-card hover:border-blue-500/60"
                    : "border-border/60 bg-card hover:border-border"
                }`}
              >
                {/* Row Header */}
                <div
                  className="flex items-center gap-3.5 p-4 sm:p-5 cursor-pointer hover:bg-muted/20 transition-colors"
                  onClick={() => toggleExpand(msg.id)}
                >
                  {/* Select Checkbox */}
                  <div
                    onClick={(e) => toggleSelect(msg.id, e)}
                    className="shrink-0 p-1 rounded-lg hover:bg-muted transition-colors cursor-pointer text-muted-foreground"
                    title={isSelected ? "Deselect" : "Select"}
                  >
                    {isSelected ? (
                      <CheckSquare className="h-4 w-4 text-blue-500" />
                    ) : (
                      <Square className="h-4 w-4 text-muted-foreground/60 hover:text-foreground" />
                    )}
                  </div>

                  {/* Unread Glow Dot */}
                  <div className="shrink-0 flex items-center justify-center w-2.5">
                    {!msg.isRead ? (
                      <div className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.9)] animate-pulse" />
                    ) : (
                      <div className="w-2 h-2 rounded-full bg-muted-foreground/20" />
                    )}
                  </div>

                  {/* Avatar */}
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-sm font-extrabold shrink-0 shadow-sm ring-1 ring-white/20">
                    {msg.name ? msg.name.charAt(0).toUpperCase() : "?"}
                  </div>

                  {/* Message Info preview */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`font-extrabold text-sm tracking-tight ${
                          !msg.isRead ? "text-foreground" : "text-muted-foreground font-semibold"
                        }`}
                      >
                        {msg.name}
                      </span>

                      <span className="text-xs text-muted-foreground/80 font-medium hidden md:inline truncate max-w-[200px]">
                        {msg.email}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${subjectCfg.bg} ${subjectCfg.text} ${subjectCfg.border}`}
                      >
                        <SubjectIcon className="h-3 w-3" />
                        {subjectCfg.label}
                      </span>

                      {msg.title && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-muted text-muted-foreground border border-border/70 truncate max-w-[220px]">
                          <FileText className="h-2.5 w-2.5 shrink-0" />
                          <span className="truncate">{msg.title}</span>
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-muted-foreground line-clamp-1 mt-1 font-medium">
                      {msg.message}
                    </p>
                  </div>

                  {/* Timestamp & Actions */}
                  <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    <div className="text-right hidden sm:block">
                      <p className="text-xs font-bold text-foreground tabular-nums">
                        {formatRelativeTime(msg.createdAt)}
                      </p>
                      <p className="text-[10px] text-muted-foreground tabular-nums">
                        {new Date(msg.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </p>
                    </div>

                    {/* Quick View Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openDetailModal(msg);
                      }}
                      className="h-8 w-8 rounded-xl flex items-center justify-center text-muted-foreground hover:text-blue-500 hover:bg-blue-500/10 transition-colors"
                      title="Inspect full inquiry"
                    >
                      <Eye className="h-4 w-4" />
                    </button>

                    {/* Expand icon */}
                    <div className="p-1 rounded-lg text-muted-foreground">
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded Inline Detail Drawer */}
                {isExpanded && (
                  <div className="px-5 pb-5 pt-3 border-t border-border/50 space-y-4 bg-muted/15 animate-in fade-in-50 duration-200">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <div className="flex items-center gap-2 p-2.5 rounded-xl bg-background/80 border border-border/60">
                        <User className="h-4 w-4 text-blue-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Candidate</p>
                          <p className="font-bold text-foreground truncate">{msg.name}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 p-2.5 rounded-xl bg-background/80 border border-border/60">
                        <Mail className="h-4 w-4 text-blue-500 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Email</p>
                          <a
                            href={`mailto:${msg.email}`}
                            className="font-bold text-blue-500 hover:underline truncate block"
                          >
                            {msg.email}
                          </a>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(msg.email, "Email")}
                          className="p-1 text-muted-foreground hover:text-foreground rounded"
                          title="Copy email"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 p-2.5 rounded-xl bg-background/80 border border-border/60">
                        <Tag className="h-4 w-4 text-purple-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Subject Category</p>
                          <p className="font-bold text-foreground truncate">{subjectCfg.label}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 p-2.5 rounded-xl bg-background/80 border border-border/60">
                        <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[10px] text-muted-foreground uppercase font-bold">Submitted At</p>
                          <p className="font-bold text-foreground truncate">{formatDate(msg.createdAt)}</p>
                        </div>
                      </div>

                      {msg.title && (
                        <div className="flex items-center gap-2 p-2.5 rounded-xl bg-background/80 border border-border/60 sm:col-span-2 lg:col-span-4">
                          <FileText className="h-4 w-4 text-indigo-500 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] text-muted-foreground uppercase font-bold">Related Post Reference</p>
                            <p className="font-bold text-foreground italic truncate">{msg.title}</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Message Body */}
                    <div className="relative group/msg bg-background/90 rounded-2xl p-4 sm:p-5 text-sm text-foreground leading-relaxed whitespace-pre-wrap border border-border/70 shadow-inner">
                      <div className="absolute top-3 right-3 opacity-0 group-hover/msg:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(msg.message, "Message text")}
                          className="h-7 px-2 text-xs font-semibold flex items-center gap-1 rounded-lg bg-card/90 border border-border/60 shadow-sm"
                        >
                          <Copy className="h-3 w-3" />
                          Copy Text
                        </Button>
                      </div>
                      <p className="pr-12">{msg.message}</p>
                    </div>

                    {/* Actions Dock */}
                    <div className="flex items-center justify-between gap-3 pt-1 flex-wrap">
                      <div className="flex items-center gap-2">
                        <a
                          href={`mailto:${msg.email}?subject=${encodeURIComponent(
                            `Re: [SarkariResult Support] ${subjectCfg.label}${msg.title ? ` - ${msg.title}` : ""}`
                          )}&body=${encodeURIComponent(
                            `Hi ${msg.name},\n\nThank you for reaching out regarding: "${msg.message.slice(0, 80)}..."\n\n`
                          )}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-500 text-white hover:bg-blue-600 transition-all shadow-sm"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Reply via Email Client
                        </a>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openDetailModal(msg)}
                          className="h-8 rounded-xl text-xs font-bold flex items-center gap-1.5 border-border/70"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Full Modal View
                        </Button>
                      </div>

                      <div className="flex items-center gap-2">
                        {!msg.isRead && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => markAsRead(msg.id, true)}
                            className="h-8 rounded-xl text-xs font-bold flex items-center gap-1.5 border-border/70 hover:bg-muted"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-blue-500" />
                            Mark as Read
                          </Button>
                        )}

                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => {
                            setSingleDeleteCandidate(msg.id);
                            setConfirmDeleteTarget("single");
                          }}
                          disabled={deletingId === msg.id}
                          className="h-8 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
                        >
                          {deletingId === msg.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          Delete
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── View Detail Modal ── */}
      <Dialog open={!!viewingMessage} onOpenChange={(open) => !open && setViewingMessage(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-border/70 bg-card p-6 shadow-2xl">
          {viewingMessage && (
            <div className="space-y-6">
              <DialogHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-lg font-black shadow-md">
                      {viewingMessage.name ? viewingMessage.name.charAt(0).toUpperCase() : "?"}
                    </div>
                    <div>
                      <DialogTitle className="text-xl font-black text-foreground">
                        {viewingMessage.name}
                      </DialogTitle>
                      <DialogDescription className="text-xs font-medium text-muted-foreground mt-0.5">
                        Received {formatDate(viewingMessage.createdAt)}
                      </DialogDescription>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider border ${
                      (SUBJECT_CONFIG[viewingMessage.subject] || SUBJECT_CONFIG.general).bg
                    } ${
                      (SUBJECT_CONFIG[viewingMessage.subject] || SUBJECT_CONFIG.general).text
                    } ${
                      (SUBJECT_CONFIG[viewingMessage.subject] || SUBJECT_CONFIG.general).border
                    }`}
                  >
                    {SUBJECT_CONFIG[viewingMessage.subject]?.label || viewingMessage.subject}
                  </span>
                </div>
              </DialogHeader>

              {/* Meta Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-muted/30 border border-border/60">
                  <p className="text-[10px] text-muted-foreground uppercase font-bold">Email Address</p>
                  <div className="flex items-center justify-between gap-2 mt-1">
                    <a
                      href={`mailto:${viewingMessage.email}`}
                      className="font-bold text-blue-500 hover:underline truncate"
                    >
                      {viewingMessage.email}
                    </a>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(viewingMessage.email, "Email")}
                      className="p-1 text-muted-foreground hover:text-foreground rounded"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-3 rounded-2xl bg-muted/30 border border-border/60">
                  <p className="text-[10px] text-muted-foreground uppercase font-bold">Status</p>
                  <div className="flex items-center gap-2 mt-1">
                    {viewingMessage.isRead ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        <CheckCheck className="h-4 w-4" />
                        Marked as Read
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-500">
                        <MailWarning className="h-4 w-4" />
                        Unread Message
                      </span>
                    )}
                  </div>
                </div>

                {viewingMessage.title && (
                  <div className="p-3 rounded-2xl bg-muted/30 border border-border/60 sm:col-span-2">
                    <p className="text-[10px] text-muted-foreground uppercase font-bold">Associated Post</p>
                    <p className="font-bold text-foreground mt-1 italic">{viewingMessage.title}</p>
                  </div>
                )}
              </div>

              {/* Message Content */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Message Body
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(viewingMessage.message, "Message content")}
                    className="h-7 px-2 text-xs font-semibold flex items-center gap-1 text-muted-foreground hover:text-foreground"
                  >
                    <Copy className="h-3 w-3" />
                    Copy
                  </Button>
                </div>
                <div className="rounded-2xl bg-muted/20 border border-border/70 p-4 sm:p-5 text-sm text-foreground leading-relaxed whitespace-pre-wrap shadow-inner font-sans">
                  {viewingMessage.message}
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-border/60 flex-wrap">
                <a
                  href={`mailto:${viewingMessage.email}?subject=${encodeURIComponent(
                    `Re: [SarkariResult Support] ${SUBJECT_CONFIG[viewingMessage.subject]?.label || viewingMessage.subject}${
                      viewingMessage.title ? ` - ${viewingMessage.title}` : ""
                    }`
                  )}&body=${encodeURIComponent(
                    `Hi ${viewingMessage.name},\n\nThank you for contacting Sarkari Result regarding: "${viewingMessage.message.slice(
                      0,
                      100
                    )}..."\n\n`
                  )}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-blue-500 text-white hover:bg-blue-600 transition-all shadow-md shadow-blue-500/20"
                >
                  <Send className="h-3.5 w-3.5" />
                  Reply via Email Client
                </a>

                <div className="flex items-center gap-2">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      setSingleDeleteCandidate(viewingMessage.id);
                      setConfirmDeleteTarget("single");
                    }}
                    className="h-9 rounded-xl text-xs font-bold flex items-center gap-1.5"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setViewingMessage(null)}
                    className="h-9 rounded-xl text-xs font-bold border-border/70"
                  >
                    Close
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Confirmation Modal for Single / Batch Delete ── */}
      <Dialog
        open={confirmDeleteTarget !== null}
        onOpenChange={(open) => !open && setConfirmDeleteTarget(null)}
      >
        <DialogContent className="max-w-md rounded-3xl border border-border/70 bg-card p-6 shadow-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-black text-foreground">
                  {confirmDeleteTarget === "batch"
                    ? `Delete ${selectedIds.length} Messages?`
                    : "Delete Message?"}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  This action is permanent and cannot be undone.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <p className="text-sm text-muted-foreground leading-relaxed">
            {confirmDeleteTarget === "batch"
              ? `You are about to permanently remove ${selectedIds.length} selected message(s) from the server database and local archives.`
              : "Are you sure you want to permanently delete this contact submission?"}
          </p>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border/60">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmDeleteTarget(null)}
              disabled={batchActionLoading || !!deletingId}
              className="h-9 rounded-xl text-xs font-bold border-border/70"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                if (confirmDeleteTarget === "batch") {
                  executeBatchDelete();
                } else if (singleDeleteCandidate) {
                  executeDeleteSingle(singleDeleteCandidate);
                }
              }}
              disabled={batchActionLoading || !!deletingId}
              className="h-9 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              {batchActionLoading || deletingId ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              Confirm Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ContactMessages;
