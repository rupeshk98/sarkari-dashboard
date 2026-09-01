"use client";

import { useState, useEffect } from "react";
import {
  Users,
  Search,
  ShieldAlert,
  UserCog,
  Loader2,
  Mail,
  Calendar,
  Sparkles,
  Plus,
  Pencil,
  User
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { cn } from "@/lib/utils";

interface ConsoleUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: string | null;
  createdAt: string;
}

const UsersPage = () => {
  const { data: session, isPending: sessionLoading } = authClient.useSession();
  const currentUser = session?.user;

  const [users, setUsers] = useState<ConsoleUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [savingUserId, setSavingUserId] = useState<string | null>(null);
  const [unauthorized, setUnauthorized] = useState(false);

  // Add User States
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addPassword, setAddPassword] = useState("");
  const [addRole, setAddRole] = useState("author");
  const [addingUser, setAddingUser] = useState(false);

  // Edit Profile States (Self)
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [editProfileName, setEditProfileName] = useState("");
  const [editProfileEmail, setEditProfileEmail] = useState("");
  const [updatingProfile, setUpdatingProfile] = useState(false);

  // Edit User States (Admin directory)
  const [editUserOpen, setEditUserOpen] = useState(false);
  const [editingUserRecord, setEditingUser] = useState<ConsoleUser | null>(null);
  const [editUserName, setEditUserName] = useState("");
  const [editUserEmail, setEditUserEmail] = useState("");
  const [editUserRole, setEditUserRole] = useState("author");
  const [updatingUser, setUpdatingUser] = useState(false);

  useEffect(() => {
    if (sessionLoading) return;

    if (!currentUser || (currentUser as any).role !== "admin") {
      setUnauthorized(true);
      setLoading(false);
      return;
    }

    const fetchUsers = async () => {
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
        setUsers(data);
      } catch (err: any) {
        toast.error(err.message || "An error occurred while loading users");
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [currentUser, sessionLoading]);

  const handleRoleChange = async (userId: string, newRole: string) => {
    // Prevent changing your own role to something else to avoid lockouts
    if (userId === currentUser?.id) {
      toast.error("You cannot change your own administrative role.");
      return;
    }

    setSavingUserId(userId);
    try {
      const response = await fetch("/api/users", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ userId, role: newRole }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to update role");
      }

      const updated = await response.json();
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: updated.role } : u))
      );
      toast.success(`Role updated successfully to ${newRole}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to update role");
    } finally {
      setSavingUserId(null);
    }
  };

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
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: addName,
          email: addEmail,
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
        toast.success("User created successfully!");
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
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: currentUser?.id,
          name: editProfileName,
          email: editProfileEmail,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to update profile");
      }

      toast.success("Profile updated successfully! Refreshing...");
      setEditProfileOpen(false);

      // Refresh page to load new session details
      window.location.reload();
    } catch (err: any) {
      toast.error(err.message || "Failed to update profile");
    } finally {
      setUpdatingProfile(false);
    }
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUserRecord) return;
    if (!editUserName || !editUserEmail || !editUserRole) {
      toast.error("Please fill in all fields");
      return;
    }

    setUpdatingUser(true);
    try {
      const response = await fetch("/api/users", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: editingUserRecord.id,
          name: editUserName,
          email: editUserEmail,
          role: editUserRole,
        }),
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
      toast.success("User updated successfully!");
      setEditUserOpen(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to update user");
    } finally {
      setUpdatingUser(false);
    }
  };

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  if (sessionLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Users className="h-6 w-6 text-indigo-500" /> Console Users
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage administrative staff accounts and permission levels
          </p>
        </div>
        {!unauthorized && (
          <Button onClick={() => setAddDialogOpen(true)} className="h-9 gap-2">
            <Plus className="h-4 w-4" /> Add User
          </Button>
        )}
      </div>

      {/* ── Active User Profile Card ──────────────────── */}
      {currentUser && (
        <Card className="border-border/60 bg-gradient-to-br from-card to-muted/20 relative overflow-hidden">
          <div className="absolute top-0 right-0 h-24 w-24 bg-primary/5 rounded-full blur-2xl" />
          <CardHeader className="pb-3 flex flex-row items-center justify-between space-y-0">
            <div>
              <div className="flex items-center gap-2 text-primary">
                <Sparkles className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">Your Active Profile</span>
              </div>
              <CardTitle className="text-lg">Profile Overview</CardTitle>
              <CardDescription>Details of the currently logged-in administrator account</CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="gap-2 h-9 border-border/60"
              onClick={() => {
                setEditProfileName(currentUser.name || "");
                setEditProfileEmail(currentUser.email || "");
                setEditProfileOpen(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5" /> Edit Profile
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
            <div className="h-16 w-16 rounded-2xl flex items-center justify-center text-xl font-bold text-white logo-gradient shadow-lg shadow-primary/20 shrink-0">
              {currentUser.name ? currentUser.name.slice(0, 2).toUpperCase() : "AD"}
            </div>
            <div className="space-y-2 text-center sm:text-left flex-1">
              <div>
                <h3 className="font-bold text-foreground text-base flex items-center justify-center sm:justify-start gap-2">
                  {currentUser.name}
                  {((currentUser as any).role) && (
                    <span className={cn(
                      "text-[9px] px-2 py-0.5 rounded-full font-bold border uppercase tracking-wider shrink-0",
                      (currentUser as any).role === "admin" && "bg-orange-500/10 text-orange-500 border-orange-500/20",
                      (currentUser as any).role === "editor" && "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
                      (currentUser as any).role === "author" && "bg-violet-500/10 text-violet-500 border-violet-500/20",
                    )}>
                      {(currentUser as any).role}
                    </span>
                  )}
                </h3>
                <p className="text-xs text-muted-foreground flex items-center justify-center sm:justify-start gap-1 mt-0.5">
                  <Mail className="h-3 w-3" /> {currentUser.email}
                </p>
              </div>
              <div className="text-[10px] text-muted-foreground flex items-center justify-center sm:justify-start gap-1 pt-1">
                <Calendar className="h-3.5 w-3.5" />
                Joined: {new Date(currentUser.createdAt).toLocaleDateString(undefined, { dateStyle: "long" })}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Console Users Management Card ─────────────── */}
      {unauthorized ? (
        <Card className="border-destructive/30 bg-destructive/5">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2 text-destructive">
              <ShieldAlert className="h-5 w-5" />
              <CardTitle className="text-base font-semibold">Access Restricted</CardTitle>
            </div>
            <CardDescription>
              You do not have permission to view or manage Console Users. Only system administrators can adjust roles and edit member permissions.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <UserCog className="h-4 w-4 text-indigo-500" />
              <CardTitle className="text-base font-semibold">User Role Directory</CardTitle>
            </div>
            <CardDescription>Adjust roles to change permissions. Changes are applied instantly.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Search Bar */}
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 h-9 border-border/60"
              />
            </div>

            {/* Users list */}
            {loading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="rounded-xl border border-border/60 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="border-b bg-muted/30 text-muted-foreground font-semibold text-xs uppercase tracking-wider">
                        <th className="p-3">User</th>
                        <th className="p-3">Email</th>
                        <th className="p-3">Joined</th>
                        <th className="p-3 text-right">Role</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map((user) => (
                        <tr key={user.id} className="border-b last:border-0 hover:bg-muted/10 transition-colors">
                          <td className="p-3">
                            <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-lg flex items-center justify-center text-xs font-bold text-white bg-indigo-500/10 border border-indigo-500/10 shadow-inner">
                                <span className="text-[10px] text-indigo-500 font-bold">
                                  {user.name ? user.name.slice(0, 2).toUpperCase() : "AD"}
                                </span>
                              </div>
                              <div className="font-semibold text-foreground">{user.name}</div>
                            </div>
                          </td>
                          <td className="p-3 text-muted-foreground">{user.email}</td>
                          <td className="p-3 text-muted-foreground text-xs">
                            {new Date(user.createdAt).toLocaleDateString(undefined, { dateStyle: "medium" })}
                          </td>
                          <td className="p-3 text-right">
                            <div className="inline-flex items-center gap-1.5 justify-end">
                              <span className={cn(
                                "text-[9px] px-2 py-0.5 rounded-full font-bold border uppercase tracking-wider shrink-0",
                                (user.role || "author") === "admin" && "bg-orange-500/10 text-orange-500 border-orange-500/20",
                                (user.role || "author") === "editor" && "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
                                (user.role || "author") === "author" && "bg-violet-500/10 text-violet-500 border-violet-500/20",
                              )}>
                                {user.role || "author"}
                              </span>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 hover:bg-muted text-muted-foreground hover:text-foreground rounded-lg"
                                onClick={() => {
                                  setEditingUser(user);
                                  setEditUserName(user.name || "");
                                  setEditUserEmail(user.email || "");
                                  setEditUserRole(user.role || "author");
                                  setEditUserOpen(true);
                                }}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {filteredUsers.length === 0 && (
                        <tr>
                          <td colSpan={4} className="p-6 text-center text-muted-foreground">
                            No console users found
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add User Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="max-w-md bg-card border-border/80">
          <DialogHeader>
            <DialogTitle>Add New Console User</DialogTitle>
            <DialogDescription>
              Create a new administrative user profile. The user can log in immediately.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddUser}>
            <div className="space-y-4 py-2">
              <div className="space-y-1">
                <Label htmlFor="addName" className="text-xs font-bold text-foreground/80">Full Name *</Label>
                <Input
                  id="addName"
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="border-border/60"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="addEmail" className="text-xs font-bold text-foreground/80">Email Address *</Label>
                <Input
                  id="addEmail"
                  type="email"
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  placeholder="e.g. user@sarkaricareerhub.com"
                  className="border-border/60"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="addPassword" className="text-xs font-bold text-foreground/80">Password *</Label>
                <Input
                  id="addPassword"
                  type="password"
                  value={addPassword}
                  onChange={(e) => setAddPassword(e.target.value)}
                  placeholder="••••••••"
                  className="border-border/60"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="addRole" className="text-xs font-bold text-foreground/80">User Role *</Label>
                <Select value={addRole} onValueChange={setAddRole}>
                  <SelectTrigger id="addRole" className="border-border/60">
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin" className="text-xs font-bold text-orange-500">Admin</SelectItem>
                    <SelectItem value="editor" className="text-xs font-bold text-emerald-500">Editor</SelectItem>
                    <SelectItem value="author" className="text-xs font-bold text-violet-500">Author</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter className="mt-6 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddDialogOpen(false)}
                disabled={addingUser}
                className="border-border/60"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={addingUser} className="gap-2">
                {addingUser && <Loader2 className="h-4 w-4 animate-spin" />}
                Create User
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Self Profile Dialog */}
      <Dialog open={editProfileOpen} onOpenChange={setEditProfileOpen}>
        <DialogContent className="max-w-md bg-card border-border/80">
          <DialogHeader>
            <DialogTitle>Edit Profile Details</DialogTitle>
            <DialogDescription>
              Update your personal name and email. Your active session will update instantly.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateProfile}>
            <div className="space-y-4 py-2">
              <div className="space-y-1">
                <Label htmlFor="profileName" className="text-xs font-bold text-foreground/80">Full Name *</Label>
                <div className="relative">
                  <Input
                    id="profileName"
                    value={editProfileName}
                    onChange={(e) => setEditProfileName(e.target.value)}
                    className="border-border/60"
                    required
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="profileEmail" className="text-xs font-bold text-foreground/80">Email Address *</Label>
                <div className="relative">
                  <Input
                    id="profileEmail"
                    type="email"
                    value={editProfileEmail}
                    onChange={(e) => setEditProfileEmail(e.target.value)}
                    className="border-border/60"
                    required
                  />
                </div>
              </div>
            </div>
            <DialogFooter className="mt-6 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditProfileOpen(false)}
                disabled={updatingProfile}
                className="border-border/60"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={updatingProfile} className="gap-2">
                {updatingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Console User Dialog (Admin Only) */}
      <Dialog open={editUserOpen} onOpenChange={setEditUserOpen}>
        <DialogContent className="max-w-md bg-card border-border/80">
          <DialogHeader>
            <DialogTitle>Edit Console User</DialogTitle>
            <DialogDescription>
              Modify name, email, or role permissions for this user account.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateUser}>
            <div className="space-y-4 py-2">
              <div className="space-y-1">
                <Label htmlFor="editUserName" className="text-xs font-bold text-foreground/80">Full Name *</Label>
                <Input
                  id="editUserName"
                  value={editUserName}
                  onChange={(e) => setEditUserName(e.target.value)}
                  className="border-border/60"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="editUserEmail" className="text-xs font-bold text-foreground/80">Email Address *</Label>
                <Input
                  id="editUserEmail"
                  type="email"
                  value={editUserEmail}
                  onChange={(e) => setEditUserEmail(e.target.value)}
                  className="border-border/60"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="editUserRole" className="text-xs font-bold text-foreground/80">User Role *</Label>
                <Select
                  value={editUserRole}
                  onValueChange={setEditUserRole}
                  disabled={editingUserRecord?.id === currentUser?.id}
                >
                  <SelectTrigger id="editUserRole" className="border-border/60">
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin" className="text-xs font-bold text-orange-500">Admin</SelectItem>
                    <SelectItem value="editor" className="text-xs font-bold text-emerald-500">Editor</SelectItem>
                    <SelectItem value="author" className="text-xs font-bold text-violet-500">Author</SelectItem>
                  </SelectContent>
                </Select>
                {editingUserRecord?.id === currentUser?.id && (
                  <p className="text-[10px] text-muted-foreground mt-1">
                    You cannot change your own administrative role from this directory.
                  </p>
                )}
              </div>
            </div>
            <DialogFooter className="mt-6 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditUserOpen(false)}
                disabled={updatingUser}
                className="border-border/60"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={updatingUser} className="gap-2">
                {updatingUser && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default UsersPage;
