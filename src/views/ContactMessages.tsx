"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import {
  Inbox,
  Mail,
  MailCheck,
  MailWarning,
  Search,
  Trash2,
  Eye,
  Loader2,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  X,
  Clock,
  User,
  Tag,
  FileText,
  RefreshCw,
  CheckCheck,
  CheckCircle2,
  Copy,
  ExternalLink,
  AlertTriangle,
  Briefcase,
  HelpCircle,
  Send,
  CheckSquare,
  Square,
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
import { cn } from "@/lib/utils";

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
  {
    label: string;
    bg: string;
    text: string;
    border: string;
    icon: React.ElementType;
  }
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
    icon: MessageSquare,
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
  const [statusFilter, setStatusFilter] = useState<"all" | "unread" | "read">(
    "all",
  );
  const [subjectFilter, setSubjectFilter] = useState<string>("all");
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");

  // Selection state for batch actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchActionLoading, setBatchActionLoading] = useState(false);

  // Single active detail modal & inline expand
  const [viewingMessage, setViewingMessage] = useState<ContactMessage | null>(
    null,
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Confirm delete dialog state
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<
    "single" | "batch" | null
  >(null);
  const [singleDeleteCandidate, setSingleDeleteCandidate] = useState<
    string | null
  >(null);

  // Auth gate
  useEffect(() => {
    if (
      !sessionLoading &&
      (!currentUser || (currentUser as any).role !== "admin")
    ) {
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
    if (
      !sessionLoading &&
      currentUser &&
      (currentUser as any).role === "admin"
    ) {
      fetchMessages();
    } else if (!sessionLoading && !currentUser) {
      setLoading(false);
    }
  }, [currentUser, sessionLoading, fetchMessages]);

  // Telemetry computations
  const totalCount = messages.length;
  const unreadCount = useMemo(
    () => messages.filter((m) => !m.isRead).length,
    [messages],
  );
  const correctionCount = useMemo(
    () => messages.filter((m) => m.subject === "correction").length,
    [messages],
  );
  const feedbackCount = useMemo(
    () =>
      messages.filter(
        (m) => m.subject === "feedback" || m.subject === "business",
      ).length,
    [messages],
  );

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
          subjectFilter === "all" ||
          m.subject.toLowerCase() === subjectFilter.toLowerCase();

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
        prev.map((m) => (m.id === id ? { ...m, isRead: true } : m)),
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
          }),
        ),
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
      prev.map((m) =>
        selectedIds.includes(m.id) ? { ...m, isRead: true } : m,
      ),
    );

    try {
      await Promise.all(
        toUpdate.map((id) =>
          fetch("/api/contact-messages", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id }),
          }),
        ),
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
      const res = await fetch(`/api/contact-messages?id=${id}`, {
        method: "DELETE",
      });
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
          fetch(`/api/contact-messages?id=${id}`, { method: "DELETE" }),
        ),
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
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectAll = () => {
    if (
      selectedIds.length === filteredMessages.length &&
      filteredMessages.length > 0
    ) {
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
  if (
    sessionLoading ||
    loading ||
    !currentUser ||
    (currentUser as any).role !== "admin"
  ) {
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
    filteredMessages.length > 0 &&
    selectedIds.length === filteredMessages.length;

  return (
    <div className="space-y-6 pb-12">
      {/* ── 1. Hero Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <MessageSquare className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
                Contact Messages
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-normal bg-muted/50 text-muted-foreground border border-border">
                Inbox
              </span>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Candidate support inquiries, feedback, and post correction reports
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={markAllAsRead}
              disabled={batchActionLoading}
              className="h-9 px-3 rounded-lg border-border hover:bg-muted text-xs font-medium gap-1.5"
            >
              <CheckCheck className="h-3.5 w-3.5 text-primary" />
              Mark All Read ({unreadCount})
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchMessages(true)}
            disabled={refreshing}
            className="h-9 px-3 rounded-lg border-border hover:bg-muted text-xs font-medium gap-1.5"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", refreshing && "animate-spin")}
            />
            Refresh
          </Button>
        </div>
      </div>

      {/* ── 2. Telemetry KPI Cards ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Inquiries */}
        <div className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Total Inquiries
            </span>
            <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Inbox className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-semibold tracking-tight tabular-nums mt-1 text-foreground">
            {totalCount}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            Lifetime candidate submissions
          </p>
        </div>

        {/* Action Needed / Unread */}
        <div className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Action Needed
            </span>
            <div className="h-9 w-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <MailWarning className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-semibold tracking-tight text-amber-600 dark:text-amber-400 tabular-nums mt-1">
            {unreadCount}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            {totalCount > 0
              ? `${Math.round((unreadCount / totalCount) * 100)}% pending review`
              : "Inbox clear"}
          </p>
        </div>

        {/* Post Corrections */}
        <div className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Post Corrections
            </span>
            <div className="h-9 w-9 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-semibold tracking-tight text-foreground tabular-nums mt-1">
            {correctionCount}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            Content reports & errata
          </p>
        </div>

        {/* Feedback & Business */}
        <div className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Feedback & Inquiries
            </span>
            <div className="h-9 w-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="text-2xl font-semibold tracking-tight text-foreground tabular-nums mt-1">
            {feedbackCount}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            Suggestions & proposals
          </p>
        </div>
      </div>

      {/* ── 3. Filters & Search Hub ───────────────────────────────────────── */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-3.5">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search by name, email, subject, or keyword..."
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

          {/* Read/Unread Tabs */}
          <div className="flex gap-1 p-0.5 bg-muted rounded-lg border border-border shrink-0">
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
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={cn(
                    "px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors flex items-center gap-1.5",
                    isActive
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span>{status}</span>
                  <span
                    className={cn(
                      "text-[10px] px-1.5 py-0.2 rounded-full",
                      isActive
                        ? "bg-primary/10 text-primary font-medium"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Secondary Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/40 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-medium text-muted-foreground">
              Topic:
            </span>
            <div className="flex flex-wrap gap-1">
              {[
                { id: "all", label: "All Topics" },
                { id: "general", label: "General" },
                { id: "correction", label: "Correction" },
                { id: "feedback", label: "Feedback" },
                { id: "business", label: "Business" },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSubjectFilter(s.id)}
                  className={cn(
                    "px-2.5 py-1 rounded-md text-xs font-medium transition-colors",
                    subjectFilter === s.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))
              }
              className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground font-medium px-2 py-1 rounded-md transition-colors"
              title="Toggle sort direction"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>
                {sortOrder === "desc" ? "Newest First" : "Oldest First"}
              </span>
            </button>

            {filteredMessages.length > 0 && (
              <button
                type="button"
                onClick={toggleSelectAll}
                className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground font-medium px-2 py-1 rounded-md transition-colors"
              >
                {allFilteredSelected ? (
                  <CheckSquare className="h-3.5 w-3.5 text-primary" />
                ) : (
                  <Square className="h-3.5 w-3.5" />
                )}
                <span>Select All ({filteredMessages.length})</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Floating Batch Action Bar ── */}
      {selectedIds.length > 0 && (
        <div className="sticky top-20 z-30 flex items-center justify-between gap-3 p-3 rounded-xl border border-primary/30 bg-card shadow-lg animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex items-center gap-2">
            <span className="flex h-6 px-2 items-center justify-center rounded-md bg-primary text-primary-foreground text-xs font-medium">
              {selectedIds.length}
            </span>
            <span className="text-xs font-medium text-foreground">
              selected
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={markSelectedAsRead}
              disabled={batchActionLoading}
              className="h-8 px-2.5 rounded-lg text-xs font-medium gap-1"
            >
              {batchActionLoading ? (
                <Loader2 className="h-3 w-3 animate-spin" />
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
              className="h-8 px-2.5 rounded-lg text-xs font-medium gap-1"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Selected
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedIds([])}
              className="h-8 px-2 rounded-lg text-xs text-muted-foreground hover:text-foreground"
            >
              Deselect
            </Button>
          </div>
        </div>
      )}

      {/* ── Messages List ── */}
      {filteredMessages.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center text-muted-foreground gap-3 bg-card rounded-xl border border-border">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <Mail className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">
              No inquiries match your criteria
            </p>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm">
              {search || statusFilter !== "all" || subjectFilter !== "all"
                ? "Try adjusting your search terms or filters."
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
              className="mt-1 h-8 px-3 rounded-lg text-xs font-medium"
            >
              Clear All Filters
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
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
                className={cn(
                  "rounded-xl border transition-colors overflow-hidden",
                  isSelected
                    ? "border-primary bg-primary/5"
                    : !msg.isRead
                      ? "border-primary/30 bg-card hover:border-primary/50"
                      : "border-border bg-card hover:border-border/80",
                )}
              >
                {/* Row Header */}
                <div
                  className="flex items-center gap-3 p-3.5 sm:p-4 cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => toggleExpand(msg.id)}
                >
                  {/* Select Checkbox */}
                  <div
                    onClick={(e) => toggleSelect(msg.id, e)}
                    className="shrink-0 p-0.5 rounded hover:bg-muted transition-colors cursor-pointer text-muted-foreground"
                    title={isSelected ? "Deselect" : "Select"}
                  >
                    {isSelected ? (
                      <CheckSquare className="h-4 w-4 text-primary" />
                    ) : (
                      <Square className="h-4 w-4 text-muted-foreground/60 hover:text-foreground" />
                    )}
                  </div>

                  {/* Unread indicator */}
                  <div className="shrink-0 flex items-center justify-center w-2">
                    {!msg.isRead ? (
                      <div className="w-2 h-2 rounded-full bg-primary" />
                    ) : (
                      <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground/30" />
                    )}
                  </div>

                  {/* Avatar */}
                  <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold shrink-0">
                    {msg.name ? msg.name.charAt(0).toUpperCase() : "?"}
                  </div>

                  {/* Message Info preview */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={cn(
                          "text-sm tracking-tight",
                          !msg.isRead
                            ? "font-semibold text-foreground"
                            : "font-normal text-muted-foreground",
                        )}
                      >
                        {msg.name}
                      </span>

                      <span className="text-xs text-muted-foreground hidden md:inline truncate max-w-[200px]">
                        {msg.email}
                      </span>

                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium border",
                          subjectCfg.bg,
                          subjectCfg.text,
                          subjectCfg.border,
                        )}
                      >
                        <SubjectIcon className="h-3 w-3" />
                        {subjectCfg.label}
                      </span>

                      {msg.title && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-muted text-muted-foreground border border-border truncate max-w-[220px]">
                          <FileText className="h-2.5 w-2.5 shrink-0" />
                          <span className="truncate">{msg.title}</span>
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                      {msg.message}
                    </p>
                  </div>

                  {/* Timestamp & Actions */}
                  <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    <div className="text-right hidden sm:block">
                      <p className="text-xs font-medium text-foreground tabular-nums">
                        {formatRelativeTime(msg.createdAt)}
                      </p>
                      <p className="text-[10px] text-muted-foreground tabular-nums">
                        {new Date(msg.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openDetailModal(msg);
                      }}
                      className="h-7 w-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                      title="Inspect full inquiry"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>

                    <div className="p-0.5 text-muted-foreground">
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded Inline Detail Drawer */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-3 border-t border-border/50 space-y-3 bg-muted/20">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                      <div className="flex items-center gap-2 p-2 rounded-lg bg-background border border-border">
                        <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[10px] text-muted-foreground uppercase font-medium">
                            Candidate
                          </p>
                          <p className="font-medium text-foreground truncate">
                            {msg.name}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 p-2 rounded-lg bg-background border border-border">
                        <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] text-muted-foreground uppercase font-medium">
                            Email
                          </p>
                          <a
                            href={`mailto:${msg.email}`}
                            className="font-medium text-primary hover:underline truncate block"
                          >
                            {msg.email}
                          </a>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(msg.email, "Email")}
                          className="p-1 text-muted-foreground hover:text-foreground"
                          title="Copy email"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 p-2 rounded-lg bg-background border border-border">
                        <Tag className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[10px] text-muted-foreground uppercase font-medium">
                            Topic
                          </p>
                          <p className="font-medium text-foreground truncate">
                            {subjectCfg.label}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 p-2 rounded-lg bg-background border border-border">
                        <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[10px] text-muted-foreground uppercase font-medium">
                            Submitted
                          </p>
                          <p className="font-medium text-foreground truncate">
                            {formatDate(msg.createdAt)}
                          </p>
                        </div>
                      </div>

                      {msg.title && (
                        <div className="flex items-center gap-2 p-2 rounded-lg bg-background border border-border sm:col-span-2 lg:col-span-4">
                          <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] text-muted-foreground uppercase font-medium">
                              Related Reference
                            </p>
                            <p className="font-medium text-foreground truncate">
                              {msg.title}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Message Body */}
                    <div className="relative group/msg bg-background rounded-lg p-3.5 text-xs text-foreground leading-relaxed whitespace-pre-wrap border border-border">
                      <div className="absolute top-2 right-2 opacity-0 group-hover/msg:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            copyToClipboard(msg.message, "Message text")
                          }
                          className="h-6 px-1.5 text-xs flex items-center gap-1 text-muted-foreground hover:text-foreground"
                        >
                          <Copy className="h-3 w-3" />
                          Copy
                        </Button>
                      </div>
                      <p className="pr-10">{msg.message}</p>
                    </div>

                    {/* Actions Dock */}
                    <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                      <div className="flex items-center gap-2">
                        <a
                          href={`mailto:${msg.email}?subject=${encodeURIComponent(
                            `Re: [SarkariResult Support] ${subjectCfg.label}${msg.title ? ` - ${msg.title}` : ""}`,
                          )}&body=${encodeURIComponent(
                            `Hi ${msg.name},\n\nThank you for reaching out regarding: "${msg.message.slice(0, 80)}..."\n\n`,
                          )}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                        >
                          <Send className="h-3 w-3" />
                          Reply via Email
                        </a>

                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openDetailModal(msg)}
                          className="h-8 rounded-lg text-xs font-medium gap-1"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Modal View
                        </Button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {!msg.isRead && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => markAsRead(msg.id, true)}
                            className="h-8 rounded-lg text-xs font-medium gap-1"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                            Mark Read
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
                          className="h-8 rounded-lg text-xs font-medium gap-1"
                        >
                          {deletingId === msg.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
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
      <Dialog
        open={!!viewingMessage}
        onOpenChange={(open) => !open && setViewingMessage(null)}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-border bg-card p-6">
          {viewingMessage && (
            <div className="space-y-5">
              <DialogHeader>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center text-sm font-semibold">
                      {viewingMessage.name
                        ? viewingMessage.name.charAt(0).toUpperCase()
                        : "?"}
                    </div>
                    <div>
                      <DialogTitle className="text-base font-semibold text-foreground">
                        {viewingMessage.name}
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                        Received {formatDate(viewingMessage.createdAt)}
                      </DialogDescription>
                    </div>
                  </div>

                  <span
                    className={cn(
                      "inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-medium border",
                      (
                        SUBJECT_CONFIG[viewingMessage.subject] ||
                        SUBJECT_CONFIG.general
                      ).bg,
                      (
                        SUBJECT_CONFIG[viewingMessage.subject] ||
                        SUBJECT_CONFIG.general
                      ).text,
                      (
                        SUBJECT_CONFIG[viewingMessage.subject] ||
                        SUBJECT_CONFIG.general
                      ).border,
                    )}
                  >
                    {SUBJECT_CONFIG[viewingMessage.subject]?.label ||
                      viewingMessage.subject}
                  </span>
                </div>
              </DialogHeader>

              {/* Meta Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg bg-muted/30 border border-border">
                  <p className="text-[10px] text-muted-foreground uppercase font-medium">
                    Email Address
                  </p>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <a
                      href={`mailto:${viewingMessage.email}`}
                      className="font-medium text-primary hover:underline truncate"
                    >
                      {viewingMessage.email}
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(viewingMessage.email, "Email")
                      }
                      className="p-1 text-muted-foreground hover:text-foreground"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-muted/30 border border-border">
                  <p className="text-[10px] text-muted-foreground uppercase font-medium">
                    Status
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    {viewingMessage.isRead ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        <CheckCheck className="h-3.5 w-3.5" />
                        Read
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-500">
                        <MailWarning className="h-3.5 w-3.5" />
                        Unread
                      </span>
                    )}
                  </div>
                </div>

                {viewingMessage.title && (
                  <div className="p-2.5 rounded-lg bg-muted/30 border border-border sm:col-span-2">
                    <p className="text-[10px] text-muted-foreground uppercase font-medium">
                      Associated Reference
                    </p>
                    <p className="font-medium text-foreground mt-0.5 truncate">
                      {viewingMessage.title}
                    </p>
                  </div>
                )}
              </div>

              {/* Message Content */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Message Body
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      copyToClipboard(viewingMessage.message, "Message content")
                    }
                    className="h-6 px-1.5 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <Copy className="h-3 w-3 mr-1" />
                    Copy
                  </Button>
                </div>
                <div className="rounded-lg bg-muted/20 border border-border p-3.5 text-xs text-foreground leading-relaxed whitespace-pre-wrap">
                  {viewingMessage.message}
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-between gap-3 pt-3 border-t border-border flex-wrap">
                <a
                  href={`mailto:${viewingMessage.email}?subject=${encodeURIComponent(
                    `Re: [SarkariResult Support] ${SUBJECT_CONFIG[viewingMessage.subject]?.label || viewingMessage.subject}${
                      viewingMessage.title ? ` - ${viewingMessage.title}` : ""
                    }`,
                  )}&body=${encodeURIComponent(
                    `Hi ${viewingMessage.name},\n\nThank you for contacting Sarkari Result regarding: "${viewingMessage.message.slice(
                      0,
                      100,
                    )}..."\n\n`,
                  )}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  <Send className="h-3 w-3" />
                  Reply via Email
                </a>

                <div className="flex items-center gap-2">
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      setSingleDeleteCandidate(viewingMessage.id);
                      setConfirmDeleteTarget("single");
                    }}
                    className="h-8 rounded-lg text-xs font-medium gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setViewingMessage(null)}
                    className="h-8 rounded-lg text-xs font-medium"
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
        <DialogContent className="max-w-md rounded-xl border border-border bg-card p-6">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div>
                <DialogTitle className="text-base font-semibold text-foreground">
                  {confirmDeleteTarget === "batch"
                    ? `Delete ${selectedIds.length} Messages?`
                    : "Delete Message?"}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  This action cannot be undone.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <p className="text-xs text-muted-foreground leading-relaxed">
            {confirmDeleteTarget === "batch"
              ? `You are about to permanently delete ${selectedIds.length} selected message(s).`
              : "Are you sure you want to permanently delete this contact submission?"}
          </p>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmDeleteTarget(null)}
              disabled={batchActionLoading || !!deletingId}
              className="h-8 rounded-lg text-xs font-medium"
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
              className="h-8 rounded-lg text-xs font-medium gap-1"
            >
              {batchActionLoading || deletingId ? (
                <Loader2 className="h-3 w-3 animate-spin" />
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
