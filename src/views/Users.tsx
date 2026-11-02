"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import {
  Users, Search, ShieldAlert, UserCog, Loader2, Mail, Calendar,
  Sparkles, Plus, Pencil, Trash2, ShieldCheck, Copy,
  Check, RefreshCw, LayoutGrid, Table as TableIcon,
  Shield, UserCheck, Eye, EyeOff,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ConsoleUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string | null;
  createdAt: string;
}

const ROLE_CONFIG: Record<
  string,
  { label: string; bg: string; text: string; border: string; icon: React.ElementType }
> = {
  admin: {
    label: "Administrator",
    bg: "bg-orange-500/10",
    text: "text-orange-500 dark:text-orange-400",
    border: "border-orange-500/20",
    icon: ShieldAlert,
  },
  editor: {
    label: "Content Editor",
    bg: "bg-emerald-500/10",
    text: "text-emerald-500 dark:text-emerald-400",
    border: "border-emerald-500/20",
    icon: ShieldCheck,
  },
  author: {
    label: "Staff Author",
    bg: "bg-violet-500/10",
    text: "text-violet-500 dark:text-violet-400",
    border: "border-violet-500/20",
    icon: UserCheck,
  },
};

const formatDate = (dateVal: string | Date | undefined) => {
  if (!dateVal) return "Unknown date";
  try {
    const d = typeof dateVal === "string" ? new Date(dateVal) : dateVal;
    if (isNaN(d.getTime())) return "Unknown date";
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "Unknown date";
  }
};

const UsersPage = () => {
  const { data: session, isPending: sessionLoading } = authClient.useSession();
  const currentUser = session?.user;

  const [users, setUsers] = useState<ConsoleUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [unauthorized, setUnauthorized] = useState(false);

  // Add User States
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addPassword, setAddPassword] = useState("");
  const [showAddPassword, setShowAddPassword] = useState(false);
  const [addRole, setAddRole] = useState("author");
  const [addingUser, setAddingUser] = useState(false);

  // Edit Profile States (Self)
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [editProfileName, setEditProfileName] = useState("");
  const [editProfileEmail, setEditProfileEmail] = useState("");
  const [updatingProfile, setUpdatingProfile] = useState(false);

  // Edit User States (Admin directory)
  const [editUserOpen, setEditUserOpen] = useState(false);
  const [editingUserRecord, setEditingUserRecord] = useState<ConsoleUser | null>(null);
  const [editUserName, setEditUserName] = useState("");
  const [editUserEmail, setEditUserEmail] = useState("");
  const [editUserRole, setEditUserRole] = useState("author");
  const [editUserNewPassword, setEditUserNewPassword] = useState("");
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [updatingUser, setUpdatingUser] = useState(false);

  // Delete User Confirmation
  const [deleteCandidate, setDeleteCandidate] = useState<ConsoleUser | null>(null);
  const [deletingUser, setDeletingUser] = useState(false);

  // Copy helper
  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`Copied ${label} to clipboard!`);
  };

  // Fetch users directory
  const fetchUsers = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);

    try {
      const response = await fetch("/api/users");
      if (response.status === 403) {
        setUnauthorized(true);
        return;
      }
      if (!response.ok) {
        throw new Error("Failed to load console users");
      }
      const data = await response.json();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err: any) {
      toast.error(err.message || "An error occurred while loading users");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (sessionLoading) return;

    if (!currentUser || (currentUser as any).role !== "admin") {
      setUnauthorized(true);
      setLoading(false);
      return;
    }

    fetchUsers();
  }, [currentUser, sessionLoading, fetchUsers]);

  // Telemetry KPIs
  const totalCount = users.length;
  const adminCount = useMemo(() => users.filter((u) => u.role === "admin").length, [users]);
  const editorCount = useMemo(() => users.filter((u) => u.role === "editor").length, [users]);
  const authorCount = useMemo(() => users.filter((u) => u.role === "author").length, [users]);

  // Filtered users
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const term = search.toLowerCase().trim();
      const matchesSearch =
        !term ||
        u.name.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term);

      const matchesRole =
        roleFilter === "all" || (u.role || "author") === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  // Handle Add User
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addName || !addEmail || !addPassword || !addRole) {
      toast.error("Please fill in all fields");
      return;
    }
    if (addPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    setAddingUser(true);
    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: addName.trim(),
          email: addEmail.trim(),
          password: addPassword,
          role: addRole,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to create user");
      }

      if (data.success && data.user) {
        setUsers((prev) => [data.user, ...prev]);
        toast.success(`User "${data.user.name}" created successfully!`);
        setAddDialogOpen(false);
        setAddName("");
        setAddEmail("");
        setAddPassword("");
        setAddRole("author");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to create user");
    } finally {
      setAddingUser(false);
    }
  };

  // Handle Self Profile Update
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editProfileName || !editProfileEmail) {
      toast.error("Please fill in both name and email fields");
      return;
    }

    setUpdatingProfile(true);
    try {
      const response = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUser?.id,
          name: editProfileName.trim(),
          email: editProfileEmail.trim(),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update profile");
      }

      toast.success("Profile updated successfully! Refreshing session...");
      setEditProfileOpen(false);
      window.location.reload();
    } catch (err: any) {
      toast.error(err.message || "Failed to update profile");
    } finally {
      setUpdatingProfile(false);
    }
  };

  // Handle Admin Update Other User
  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUserRecord) return;
    if (!editUserName || !editUserEmail || !editUserRole) {
      toast.error("Please fill in all required fields");
      return;
    }

    setUpdatingUser(true);
    try {
      const payload: any = {
        userId: editingUserRecord.id,
        name: editUserName.trim(),
        email: editUserEmail.trim(),
        role: editUserRole,
      };

      if (editUserNewPassword.trim()) {
        if (editUserNewPassword.length < 8) {
          toast.error("New password must be at least 8 characters long");
          setUpdatingUser(false);
          return;
        }
        payload.newPassword = editUserNewPassword;
      }

      const response = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update user");
      }

      setUsers((prev) =>
        prev.map((u) =>
          u.id === editingUserRecord.id
            ? { ...u, name: data.name, email: data.email, role: data.role }
            : u
        )
      );
      toast.success(`Account "${data.name}" updated successfully!`);
      setEditUserOpen(false);
      setEditUserNewPassword("");
    } catch (err: any) {
      toast.error(err.message || "Failed to update user");
    } finally {
      setUpdatingUser(false);
    }
  };

  // Handle Delete User
  const executeDeleteUser = async () => {
    if (!deleteCandidate) return;
    if (deleteCandidate.id === currentUser?.id) {
      toast.error("You cannot delete your own active administrator account");
      return;
    }

    setDeletingUser(true);
    try {
      const response = await fetch(`/api/users?userId=${deleteCandidate.id}`, {
        method: "DELETE",
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to delete user");
      }

      setUsers((prev) => prev.filter((u) => u.id !== deleteCandidate.id));
      toast.success(`User "${deleteCandidate.name}" deleted successfully`);
      setDeleteCandidate(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete user");
    } finally {
      setDeletingUser(false);
    }
  };

  if (sessionLoading) {
    return (
      <div className="flex h-[55vh] items-center justify-center">
        <div className="flex items-center gap-3.5 px-6 py-4 rounded-3xl border border-indigo-500/20 bg-card/80 backdrop-blur-xl shadow-xl">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
          <p className="text-sm font-semibold text-foreground">
            Loading Console User Directory...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7 max-w-6xl mx-auto pb-16">
      {/* ── Glassmorphic Command Hero Header ── */}
      <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-card via-card/95 to-muted/30 p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] backdrop-blur-xl">
        {/* Glow backlight */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-20 h-72 w-72 rounded-full bg-violet-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/25 ring-1 ring-white/20">
              <Users className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                  Console Users & Access
                </h1>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 shadow-sm">
                  <Shield className="h-3.5 w-3.5" />
                  Role-Based Access Control
                </span>
              </div>
              <p className="text-sm font-medium text-muted-foreground mt-1 max-w-2xl">
                Manage administrative team credentials, assign permission tiers, and audit staff accounts across the portal.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-center flex-wrap">
            {!unauthorized && (
              <Button
                onClick={() => setAddDialogOpen(true)}
                className="h-10 px-5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-extrabold text-xs shadow-md shadow-primary/20 gap-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <Plus className="h-4 w-4" /> Add User
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchUsers(true)}
              disabled={refreshing}
              className="h-10 px-4 rounded-xl border-border/70 bg-background/80 hover:bg-muted font-bold flex items-center gap-2 shadow-sm transition-all"
            >
              <RefreshCw className={`h-4 w-4 text-muted-foreground ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* ── Active User Profile Card ── */}
      {currentUser && (
        <Card className="rounded-3xl border border-border/60 bg-gradient-to-br from-card via-card/95 to-indigo-500/[0.04] relative overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)]">
          <div className="absolute top-0 right-0 h-40 w-40 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

          <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
            <div>
              <div className="flex items-center gap-2 text-indigo-500 font-bold">
                <Sparkles className="h-4 w-4" />
                <span className="text-[11px] uppercase tracking-wider">Active Session</span>
              </div>
              <CardTitle className="text-xl font-black tracking-tight mt-1">
                Your Administrative Profile
              </CardTitle>
              <CardDescription className="text-xs">
                Credentials and privileges associated with this active browser session
              </CardDescription>
            </div>

            <Button
              variant="outline"
              size="sm"
              className="gap-2 h-9 px-4 rounded-xl border-border/70 hover:bg-muted font-bold text-xs shadow-sm"
              onClick={() => {
                setEditProfileName(currentUser.name || "");
                setEditProfileEmail(currentUser.email || "");
                setEditProfileOpen(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5" /> Edit Profile
            </Button>
          </CardHeader>

          <CardContent className="flex flex-col sm:flex-row items-center sm:items-start gap-5 pt-2">
            <div className="h-16 w-16 rounded-2xl flex items-center justify-center text-xl font-black text-white bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/25 shrink-0 ring-2 ring-white/20">
              {currentUser.name ? currentUser.name.slice(0, 2).toUpperCase() : "AD"}
            </div>

            <div className="space-y-2 text-center sm:text-left flex-1 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <h3 className="font-black text-foreground text-lg">
                  {currentUser.name}
                </h3>
                {(currentUser as any).role && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 text-[10px] px-2.5 py-0.5 rounded-full font-black border uppercase tracking-wider self-center sm:self-auto",
                      (currentUser as any).role === "admin" &&
                        "bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30",
                      (currentUser as any).role === "editor" &&
                        "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
                      (currentUser as any).role === "author" &&
                        "bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/30"
                    )}
                  >
                    <Shield className="h-3 w-3" />
                    {(currentUser as any).role}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-muted-foreground font-medium">
                <div className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-indigo-500" />
                  <span>{currentUser.email}</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(currentUser.email || "", "Email")}
                    className="p-1 hover:text-foreground text-muted-foreground/70"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Joined: {formatDate(currentUser.createdAt)}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── 4 Executive Telemetry & KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Accounts */}
        <Card className="rounded-2xl border border-border/60 bg-gradient-to-br from-card via-card/95 to-indigo-500/5 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Total Staff
              </p>
              <h3 className="text-3xl font-extrabold text-foreground mt-1 tabular-nums">
                {totalCount}
              </h3>
              <p className="text-xs text-muted-foreground mt-1 font-medium">
                Registered console accounts
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-500 shrink-0">
              <Users className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        {/* Administrators */}
        <Card className="rounded-2xl border border-border/60 bg-gradient-to-br from-card via-card/95 to-orange-500/5 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Administrators
              </p>
              <h3 className="text-3xl font-extrabold text-foreground mt-1 tabular-nums">
                {adminCount}
              </h3>
              <p className="text-xs text-orange-600 dark:text-orange-400 mt-1 font-semibold">
                Full root security clearance
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500 shrink-0">
              <ShieldAlert className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        {/* Content Editors */}
        <Card className="rounded-2xl border border-border/60 bg-gradient-to-br from-card via-card/95 to-emerald-500/5 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Content Editors
              </p>
              <h3 className="text-3xl font-extrabold text-foreground mt-1 tabular-nums">
                {editorCount}
              </h3>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 font-semibold">
                Publishing & review rights
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 shrink-0">
              <ShieldCheck className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        {/* Authors */}
        <Card className="rounded-2xl border border-border/60 bg-gradient-to-br from-card via-card/95 to-violet-500/5 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Staff Authors
              </p>
              <h3 className="text-3xl font-extrabold text-foreground mt-1 tabular-nums">
                {authorCount}
              </h3>
              <p className="text-xs text-violet-600 dark:text-violet-400 mt-1 font-semibold">
                Post drafting & submissions
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-500 shrink-0">
              <UserCheck className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Unauthorized Alert ── */}
      {unauthorized ? (
        <Card className="rounded-2xl border-destructive/30 bg-destructive/5 shadow-md">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2.5 text-destructive">
              <ShieldAlert className="h-5 w-5" />
              <CardTitle className="text-base font-bold">Access Restricted</CardTitle>
            </div>
            <CardDescription className="text-xs">
              You do not have administrative clearance to view or manage Console Users. Contact a root administrator to upgrade your access level.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        /* ── Users Directory Suite ── */
        <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
          <CardHeader className="pb-4 border-b border-border/40 bg-muted/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
                <UserCog className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base font-extrabold tracking-tight">
                  User Role Directory
                </CardTitle>
                <CardDescription className="text-xs">
                  Manage permissions, edit details, or safely revoke staff access
                </CardDescription>
              </div>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center gap-1 p-1 bg-muted/50 rounded-xl border border-border/60 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                  viewMode === "grid"
                    ? "bg-card text-foreground shadow-sm border border-border/70"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                title="Grid Card View"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                  viewMode === "table"
                    ? "bg-card text-foreground shadow-sm border border-border/70"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                title="Table List View"
              >
                <TableIcon className="h-4 w-4" />
              </button>
            </div>
          </CardHeader>

          <CardContent className="p-5 sm:p-6 space-y-5">
            {/* Search and Role Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search staff by name or email address..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 h-10 rounded-xl bg-background/80 border-input/80 text-sm shadow-sm"
                />
              </div>

              {/* Role Filter Pills */}
              <div className="flex gap-1 p-1 bg-muted/50 rounded-xl border border-border/60 shrink-0 overflow-x-auto">
                {[
                  { id: "all", label: "All Staff" },
                  { id: "admin", label: "Admins" },
                  { id: "editor", label: "Editors" },
                  { id: "author", label: "Authors" },
                ].map((r) => (
                  <button
                    key={r.id}
                    onClick={() => setRoleFilter(r.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold capitalize transition-all ${
                      roleFilter === r.id
                        ? "bg-card text-foreground shadow-sm border border-border/70"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {/* List / Grid Render */}
            {loading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-16 border border-dashed border-border/70 rounded-2xl bg-muted/10">
                <Users className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm font-bold text-foreground">No console users found</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Try adjusting your search query or role filter.
                </p>
              </div>
            ) : viewMode === "grid" ? (
              /* Grid View */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredUsers.map((u) => {
                  const roleCfg = ROLE_CONFIG[u.role || "author"] || ROLE_CONFIG.author;
                  const isSelf = u.id === currentUser?.id;

                  return (
                    <div
                      key={u.id}
                      className={cn(
                        "rounded-2xl border p-5 transition-all duration-300 flex flex-col justify-between gap-4 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] hover:border-border hover:shadow-md",
                        isSelf && "border-indigo-500/40 ring-2 ring-indigo-500/10"
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="h-11 w-11 rounded-2xl flex items-center justify-center text-sm font-black text-white bg-gradient-to-br from-indigo-500 to-violet-600 shadow-sm shrink-0 ring-1 ring-white/20">
                            {u.name ? u.name.slice(0, 2).toUpperCase() : "AD"}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <h4 className="font-extrabold text-foreground text-sm truncate">
                                {u.name}
                              </h4>
                              {isSelf && (
                                <span className="text-[9px] px-1.5 py-0.2 rounded-full font-black bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30">
                                  You
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground truncate font-medium mt-0.5">
                              {u.email}
                            </p>
                          </div>
                        </div>

                        <span
                          className={cn(
                            "inline-flex items-center gap-1 text-[10px] px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider shrink-0 border",
                            roleCfg.bg,
                            roleCfg.text,
                            roleCfg.border
                          )}
                        >
                          {roleCfg.label}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-border/50 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3 w-3" />
                          <span>Joined {formatDate(u.createdAt)}</span>
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditingUserRecord(u);
                              setEditUserName(u.name || "");
                              setEditUserEmail(u.email || "");
                              setEditUserRole(u.role || "author");
                              setEditUserNewPassword("");
                              setEditUserOpen(true);
                            }}
                            className="h-8 px-2.5 rounded-xl text-xs font-bold flex items-center gap-1"
                          >
                            <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                            Edit
                          </Button>

                          {!isSelf && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteCandidate(u)}
                              className="h-8 w-8 p-0 rounded-xl text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
                              title="Delete user account"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Table View */
              <div className="rounded-2xl border border-border/60 overflow-hidden bg-card shadow-inner">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-border/50 bg-muted/30 text-muted-foreground font-black text-[10px] uppercase tracking-wider">
                        <th className="py-3.5 px-4">Staff Member</th>
                        <th className="py-3.5 px-4">Email</th>
                        <th className="py-3.5 px-4">Joined Date</th>
                        <th className="py-3.5 px-4">Access Role</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/30">
                      {filteredUsers.map((u) => {
                        const roleCfg = ROLE_CONFIG[u.role || "author"] || ROLE_CONFIG.author;
                        const isSelf = u.id === currentUser?.id;

                        return (
                          <tr
                            key={u.id}
                            className="hover:bg-muted/20 transition-colors group"
                          >
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded-xl flex items-center justify-center text-xs font-bold text-white bg-gradient-to-br from-indigo-500 to-violet-600 shadow-sm shrink-0">
                                  {u.name ? u.name.slice(0, 2).toUpperCase() : "AD"}
                                </div>
                                <div className="font-extrabold text-foreground text-sm flex items-center gap-1.5">
                                  <span>{u.name}</span>
                                  {isSelf && (
                                    <span className="text-[9px] px-1.5 py-0.2 rounded-full font-black bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30">
                                      You
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-muted-foreground font-medium">
                              <div className="flex items-center gap-1.5">
                                <span>{u.email}</span>
                                <button
                                  type="button"
                                  onClick={() => copyToClipboard(u.email, "Email")}
                                  className="opacity-0 group-hover:opacity-100 p-0.5 text-muted-foreground hover:text-foreground transition-opacity"
                                >
                                  <Copy className="h-3 w-3" />
                                </button>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-muted-foreground font-mono">
                              {formatDate(u.createdAt)}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 text-[10px] px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider border",
                                  roleCfg.bg,
                                  roleCfg.text,
                                  roleCfg.border
                                )}
                              >
                                {roleCfg.label}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-1.5 justify-end">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setEditingUserRecord(u);
                                    setEditUserName(u.name || "");
                                    setEditUserEmail(u.email || "");
                                    setEditUserRole(u.role || "author");
                                    setEditUserNewPassword("");
                                    setEditUserOpen(true);
                                  }}
                                  className="h-8 px-2.5 rounded-xl text-xs font-bold"
                                >
                                  <Pencil className="h-3.5 w-3.5 mr-1" />
                                  Edit
                                </Button>

                                {!isSelf && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setDeleteCandidate(u)}
                                    className="h-8 w-8 p-0 rounded-xl text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10"
                                    title="Delete user account"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── Add User Dialog ── */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="max-w-md rounded-3xl border border-border/70 bg-card p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-foreground">
              Add New Console User
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Create an administrative user profile. The user can log in immediately.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddUser} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="addName" className="text-xs font-bold text-foreground">
                Full Name *
              </Label>
              <Input
                id="addName"
                value={addName}
                onChange={(e) => setAddName(e.target.value)}
                placeholder="e.g. John Doe"
                className="h-10 rounded-xl bg-background/80"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="addEmail" className="text-xs font-bold text-foreground">
                Email Address *
              </Label>
              <Input
                id="addEmail"
                type="email"
                value={addEmail}
                onChange={(e) => setAddEmail(e.target.value)}
                placeholder="e.g. admin@sarkariresult.com"
                className="h-10 rounded-xl bg-background/80"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="addPassword" className="text-xs font-bold text-foreground">
                Password *
              </Label>
              <div className="relative">
                <Input
                  id="addPassword"
                  type={showAddPassword ? "text" : "password"}
                  value={addPassword}
                  onChange={(e) => setAddPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="h-10 rounded-xl bg-background/80 pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowAddPassword(!showAddPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showAddPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="addRole" className="text-xs font-bold text-foreground">
                Assigned Role *
              </Label>
              <Select value={addRole} onValueChange={setAddRole}>
                <SelectTrigger id="addRole" className="h-10 rounded-xl bg-background/80">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl border-border/70 bg-card p-1 shadow-xl">
                  <SelectItem value="admin" className="text-xs font-bold text-orange-500 rounded-xl">
                    Admin (Full Root Privileges)
                  </SelectItem>
                  <SelectItem value="editor" className="text-xs font-bold text-emerald-500 rounded-xl">
                    Editor (Publish & Review Content)
                  </SelectItem>
                  <SelectItem value="author" className="text-xs font-bold text-violet-500 rounded-xl">
                    Author (Drafting Content)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="pt-4 border-t border-border/50 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddDialogOpen(false)}
                disabled={addingUser}
                className="h-10 rounded-xl border-border/70 font-bold text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={addingUser}
                className="h-10 px-5 rounded-xl bg-primary text-primary-foreground font-bold text-xs gap-2 shadow-md shadow-primary/20"
              >
                {addingUser ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Creating...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" /> Create User
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Edit Self Profile Dialog ── */}
      <Dialog open={editProfileOpen} onOpenChange={setEditProfileOpen}>
        <DialogContent className="max-w-md rounded-3xl border border-border/70 bg-card p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-foreground">
              Edit Your Profile Details
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Update your name and email. Your active session will refresh automatically.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdateProfile} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="profileName" className="text-xs font-bold text-foreground">
                Full Name *
              </Label>
              <Input
                id="profileName"
                value={editProfileName}
                onChange={(e) => setEditProfileName(e.target.value)}
                className="h-10 rounded-xl bg-background/80"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profileEmail" className="text-xs font-bold text-foreground">
                Email Address *
              </Label>
              <Input
                id="profileEmail"
                type="email"
                value={editProfileEmail}
                onChange={(e) => setEditProfileEmail(e.target.value)}
                className="h-10 rounded-xl bg-background/80"
                required
              />
            </div>

            <DialogFooter className="pt-4 border-t border-border/50 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditProfileOpen(false)}
                disabled={updatingProfile}
                className="h-10 rounded-xl border-border/70 font-bold text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={updatingProfile}
                className="h-10 px-5 rounded-xl bg-primary text-primary-foreground font-bold text-xs gap-2 shadow-md shadow-primary/20"
              >
                {updatingProfile ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" /> Save Changes
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Edit User Dialog (Admin Directory) ── */}
      <Dialog open={editUserOpen} onOpenChange={setEditUserOpen}>
        <DialogContent className="max-w-md rounded-3xl border border-border/70 bg-card p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-foreground">
              Edit Console User
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Modify account details, adjust security role, or set a new password.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleUpdateUser} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="editUserName" className="text-xs font-bold text-foreground">
                Full Name *
              </Label>
              <Input
                id="editUserName"
                value={editUserName}
                onChange={(e) => setEditUserName(e.target.value)}
                className="h-10 rounded-xl bg-background/80"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="editUserEmail" className="text-xs font-bold text-foreground">
                Email Address *
              </Label>
              <Input
                id="editUserEmail"
                type="email"
                value={editUserEmail}
                onChange={(e) => setEditUserEmail(e.target.value)}
                className="h-10 rounded-xl bg-background/80"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="editUserRole" className="text-xs font-bold text-foreground">
                Role Clearance *
              </Label>
              <Select
                value={editUserRole}
                onValueChange={setEditUserRole}
                disabled={editingUserRecord?.id === currentUser?.id}
              >
                <SelectTrigger id="editUserRole" className="h-10 rounded-xl bg-background/80">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent className="rounded-2xl border-border/70 bg-card p-1 shadow-xl">
                  <SelectItem value="admin" className="text-xs font-bold text-orange-500 rounded-xl">
                    Admin
                  </SelectItem>
                  <SelectItem value="editor" className="text-xs font-bold text-emerald-500 rounded-xl">
                    Editor
                  </SelectItem>
                  <SelectItem value="author" className="text-xs font-bold text-violet-500 rounded-xl">
                    Author
                  </SelectItem>
                </SelectContent>
              </Select>
              {editingUserRecord?.id === currentUser?.id && (
                <p className="text-[10px] text-muted-foreground mt-1">
                  You cannot modify your own administrator clearance from this console.
                </p>
              )}
            </div>

            <div className="space-y-1.5 pt-2 border-t border-border/40">
              <Label htmlFor="editNewPassword" className="text-xs font-bold text-foreground flex items-center justify-between">
                <span>Reset Password (Optional)</span>
                <span className="text-[10px] text-muted-foreground">Leave blank to keep current</span>
              </Label>
              <div className="relative">
                <Input
                  id="editNewPassword"
                  type={showEditPassword ? "text" : "password"}
                  value={editUserNewPassword}
                  onChange={(e) => setEditUserNewPassword(e.target.value)}
                  placeholder="Enter new 8+ character password"
                  className="h-10 rounded-xl bg-background/80 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowEditPassword(!showEditPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showEditPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <DialogFooter className="pt-4 border-t border-border/50 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditUserOpen(false)}
                disabled={updatingUser}
                className="h-10 rounded-xl border-border/70 font-bold text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={updatingUser}
                className="h-10 px-5 rounded-xl bg-primary text-primary-foreground font-bold text-xs gap-2 shadow-md shadow-primary/20"
              >
                {updatingUser ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" /> Save Changes
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation Dialog ── */}
      <Dialog
        open={deleteCandidate !== null}
        onOpenChange={(open) => !open && setDeleteCandidate(null)}
      >
        <DialogContent className="max-w-md rounded-3xl border border-border/70 bg-card p-6 shadow-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-black text-foreground">
                  Delete Staff Account?
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  This action is permanent and cannot be undone.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <p className="text-sm text-muted-foreground leading-relaxed">
            Are you sure you want to permanently delete the console account for{" "}
            <strong className="text-foreground">{deleteCandidate?.name}</strong> ({deleteCandidate?.email})? All active sessions will be terminated immediately.
          </p>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-border/60">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteCandidate(null)}
              disabled={deletingUser}
              className="h-9 rounded-xl text-xs font-bold border-border/70"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={executeDeleteUser}
              disabled={deletingUser}
              className="h-9 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              {deletingUser ? (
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

export default UsersPage;
