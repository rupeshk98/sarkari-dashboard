"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Mail, Search, Trash2, Eye, EyeOff, Loader2, ChevronDown, ChevronUp,
  MessageSquare, X, Clock, User, Tag, FileText, RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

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

const SUBJECT_LABELS: Record<string, string> = {
  general: "General Query",
  correction: "Post Correction",
  feedback: "Portal Feedback",
  business: "Business Inquiry",
};

const SUBJECT_COLORS: Record<string, string> = {
  general: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  correction: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  feedback: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  business: "bg-purple-500/10 text-purple-400 border-purple-500/20",
};

export default function ContactMessages() {
  const { data: session, isPending: sessionLoading } = authClient.useSession();
  const currentUser = session?.user;
  const router = useRouter();

  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionLoading && (!currentUser || (currentUser as any).role !== "admin")) {
      router.push("/");
    }
  }, [currentUser, sessionLoading, router]);

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/contact-messages");
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!sessionLoading && currentUser && (currentUser as any).role === "admin") {
      fetchMessages();
    } else if (!sessionLoading && !currentUser) {
      setLoading(false);
    }
  }, [currentUser, sessionLoading, fetchMessages]);

  const markAsRead = async (id: string) => {
    try {
      await fetch("/api/contact-messages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, isRead: true } : m))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const deleteMessage = async (id: string) => {
    if (!confirm("Delete this message? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      await fetch(`/api/contact-messages?id=${id}`, { method: "DELETE" });
      setMessages((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      console.error(err);
    } finally {
      setDeletingId(null);
    }
  };

  const toggleExpand = (id: string) => {
    const isOpening = expandedId !== id;
    setExpandedId(isOpening ? id : null);
    if (isOpening) {
      const msg = messages.find((m) => m.id === id);
      if (msg && !msg.isRead) markAsRead(id);
    }
  };

  const filtered = messages.filter((m) => {
    const matchSearch =
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.email.toLowerCase().includes(search.toLowerCase()) ||
      m.message.toLowerCase().includes(search.toLowerCase());
    const matchFilter =
      filter === "all" || (filter === "unread" ? !m.isRead : m.isRead);
    return matchSearch && matchFilter;
  });

  const unreadCount = messages.filter((m) => !m.isRead).length;

  if (sessionLoading || loading || !currentUser || (currentUser as any).role !== "admin") {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <MessageSquare className="h-7 w-7 text-blue-500" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Contact Messages
            </h1>
            <p className="text-sm text-muted-foreground">
              {messages.length} total · {unreadCount > 0 ? (
                <span className="text-amber-500 font-semibold">{unreadCount} unread</span>
              ) : (
                <span className="text-emerald-500">All read</span>
              )}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchMessages}
          className="flex items-center gap-2 self-start"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, email or message..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex gap-2">
          {(["all", "unread", "read"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold capitalize transition-colors border ${
                filter === f
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Messages List */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-3">
          <Mail className="h-12 w-12 opacity-30" />
          <p className="text-base font-medium">No messages found</p>
          <p className="text-sm">
            {search ? "Try adjusting your search" : "Contact form submissions will appear here"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-xl border transition-all duration-200 overflow-hidden ${
                !msg.isRead
                  ? "border-blue-500/30 bg-blue-500/5"
                  : "border-border bg-card"
              }`}
            >
              {/* Row Header */}
              <div
                className="flex items-center gap-3 px-5 py-4 cursor-pointer hover:bg-muted/30 transition-colors"
                onClick={() => toggleExpand(msg.id)}
              >
                {/* Unread dot */}
                <div className="shrink-0">
                  {!msg.isRead ? (
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-[0_0_6px_rgba(59,130,246,0.6)]" />
                  ) : (
                    <div className="w-2.5 h-2.5 rounded-full bg-muted-foreground/20" />
                  )}
                </div>

                {/* Avatar */}
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white text-sm font-bold shrink-0">
                  {msg.name.charAt(0).toUpperCase()}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`font-semibold text-sm ${!msg.isRead ? "text-foreground" : "text-muted-foreground"}`}>
                      {msg.name}
                    </span>
                    <span className="text-xs text-muted-foreground hidden sm:block">{msg.email}</span>
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                        SUBJECT_COLORS[msg.subject] || "bg-muted text-muted-foreground border-border"
                      }`}
                    >
                      {SUBJECT_LABELS[msg.subject] || msg.subject}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">
                    {msg.message}
                  </p>
                </div>

                {/* Date + Expand */}
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-muted-foreground hidden md:block">
                    {new Date(msg.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit", month: "short", year: "numeric",
                    })}
                  </span>
                  {expandedId === msg.id ? (
                    <ChevronUp className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
              </div>

              {/* Expanded Detail */}
              {expandedId === msg.id && (
                <div className="px-5 pb-5 pt-1 border-t border-border space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <User className="h-3.5 w-3.5" />
                      <span className="font-medium text-foreground">{msg.name}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="h-3.5 w-3.5" />
                      <a
                        href={`mailto:${msg.email}`}
                        className="font-medium text-blue-500 hover:underline"
                      >
                        {msg.email}
                      </a>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Tag className="h-3.5 w-3.5" />
                      <span>{SUBJECT_LABELS[msg.subject] || msg.subject}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />
                      <span>
                        {new Date(msg.createdAt).toLocaleString("en-IN", {
                          day: "2-digit", month: "short", year: "numeric",
                          hour: "2-digit", minute: "2-digit",
                        })}
                      </span>
                    </div>
                    {msg.title && (
                      <div className="flex items-center gap-2 text-muted-foreground sm:col-span-2">
                        <FileText className="h-3.5 w-3.5" />
                        <span className="italic">{msg.title}</span>
                      </div>
                    )}
                  </div>

                  <div className="bg-muted/40 rounded-xl p-4 text-sm text-foreground leading-relaxed whitespace-pre-wrap border border-border">
                    {msg.message}
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <a
                      href={`mailto:${msg.email}?subject=Re: ${encodeURIComponent(msg.subject)}`}
                      className="flex items-center gap-1.5 text-xs font-semibold text-blue-500 hover:underline"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Reply via Email
                    </a>
                    <div className="flex items-center gap-2">
                      {!msg.isRead && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => markAsRead(msg.id)}
                          className="text-xs flex items-center gap-1.5"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Mark as Read
                        </Button>
                      )}
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => deleteMessage(msg.id)}
                        disabled={deletingId === msg.id}
                        className="text-xs flex items-center gap-1.5"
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
          ))}
        </div>
      )}
    </div>
  );
}
