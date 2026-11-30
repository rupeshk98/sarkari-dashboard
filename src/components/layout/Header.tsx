"use client";

import { useRouter } from "next/navigation";
import {
  Search,
  Sun,
  Moon,
  LayoutDashboard,
  Briefcase,
  FileCheck,
  Award,
  BookOpen,
  KeyRound,
  Menu,
  User,
  Settings,
  LogOut,
  ChevronRight,
  RotateCw,
  MessageSquare,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { toast } from "sonner";

export const Header = ({ toggleMobile }: { toggleMobile?: () => void }) => {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [isPurging, setIsPurging] = useState(false);
  const router = useRouter();

  const { data: session } = authClient.useSession();
  const user = session?.user;

  const handlePurgeCache = async (
    target: "backend" | "frontend" | "all" = "all",
  ) => {
    if (!user) {
      toast.error("You must be logged in as an admin to refresh cache.");
      return;
    }
    setIsPurging(true);
    try {
      const res = await fetch(`/api/purge-cache?target=${target}`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        toast.success(data.message || "Cache purged successfully!");
      } else {
        toast.error(data.message || "Failed to purge cache.");
      }
    } catch (err: any) {
      console.error("Purge cache failed:", err);
      toast.error("Could not send request to purge cache.");
    } finally {
      setIsPurging(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      router.push("/login");
      router.refresh();
    } catch (error) {
      console.error("Failed to sign out:", error);
    }
  };

  const [jobPostsState, setJobPostsState] = useState<any[]>([]);
  const [admitCardsState, setAdmitCardsState] = useState<any[]>([]);
  const [resultsState, setResultsState] = useState<any[]>([]);

  // Avoid hydration mismatch & listen for Ctrl+K shortcut
  useEffect(() => {
    setMounted(true);
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  useEffect(() => {
    const fetchSearchData = async () => {
      try {
        const [jobsRes, admitCardsRes, resultsRes] = await Promise.all([
          fetch("/api/jobs"),
          fetch("/api/admit-cards"),
          fetch("/api/results"),
        ]);
        if (jobsRes.ok) {
          const data = await jobsRes.json();
          setJobPostsState(data);
        }
        if (admitCardsRes.ok) {
          const data = await admitCardsRes.json();
          setAdmitCardsState(data);
        }
        if (resultsRes.ok) {
          const data = await resultsRes.json();
          setResultsState(data);
        }
      } catch (err) {
        console.error("Failed to fetch search data:", err);
      }
    };
    if (mounted) {
      fetchSearchData();
    }
  }, [mounted]);

  return (
    <header className="header-root px-3 sm:px-6">
      {/* ── Left: Search ─────────────────────────────── */}
      <div className="flex flex-1 items-center gap-1.5 sm:gap-2 min-w-0">
        {/* Hamburger Menu (Mobile Only) */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={toggleMobile}
          className="md:hidden h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
          title="Toggle navigation menu"
        >
          <Menu className="h-5 w-5" />
        </Button>

        {/* Mobile Search Button */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setOpen(true)}
          className="sm:hidden h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
          title="Search resources"
        >
          <Search className="h-4 w-4" />
        </Button>

        <div
          onClick={() => setOpen(true)}
          className="group relative max-w-[360px] w-full hidden sm:block cursor-pointer"
        >
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors group-hover:text-foreground pointer-events-none" />
          <input
            placeholder="Search resources…"
            readOnly
            className="h-9 w-full rounded-lg border border-border bg-muted/40 pl-9 pr-14 text-sm
                       placeholder:text-muted-foreground font-normal cursor-pointer
                       hover:bg-muted/60 transition-colors"
          />
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
            <kbd className="hidden lg:inline-flex h-5 select-none items-center rounded border border-border bg-background px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
              Ctrl K
            </kbd>
          </div>
        </div>
      </div>

      {/* ── Right: Actions ───────────────────────────── */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0">
        {/* Purge Cache Dropdown Menu (Only when logged in as admin) */}
        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                disabled={isPurging}
                className="hidden sm:flex h-9 gap-1.5 text-xs font-medium rounded-lg px-2.5 border-border hover:bg-muted text-foreground transition-colors cursor-pointer"
                title="Refresh cache options"
              >
                <RotateCw
                  className={cn("h-3.5 w-3.5 text-muted-foreground", isPurging && "animate-spin")}
                />
                {isPurging ? "Refreshing…" : "Clear cache ▾"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-52 rounded-xl border border-border bg-popover shadow-lg p-1"
            >
              <DropdownMenuItem
                onClick={() => handlePurgeCache("backend")}
                className="flex items-center gap-2 cursor-pointer py-1.5 px-2 rounded-lg text-xs font-medium text-foreground hover:bg-muted"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                Clear backend cache
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handlePurgeCache("frontend")}
                className="flex items-center gap-2 cursor-pointer py-1.5 px-2 rounded-lg text-xs font-medium text-foreground hover:bg-muted"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Clear frontend cache
              </DropdownMenuItem>
              <div className="my-1 h-px bg-border" />
              <DropdownMenuItem
                onClick={() => handlePurgeCache("all")}
                className="flex items-center gap-2 cursor-pointer py-1.5 px-2 rounded-lg text-xs font-medium text-foreground hover:bg-muted"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Clear all cache
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* Contact Messages & Instant Indexing Icon Buttons */}
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0 cursor-pointer"
            onClick={() => router.push("/contact-messages")}
            title="Contact messages"
          >
            <MessageSquare className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0 cursor-pointer"
            onClick={() => router.push("/instant-indexing")}
            title="Instant indexing"
          >
            <Zap className="h-4 w-4" />
          </Button>
        </div>

        {/* Divider */}
        <div className="mx-1 h-4 w-px bg-border hidden sm:block" />

        {/* Theme Toggle */}
        {mounted && (
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="h-9 w-9 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            title={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
            <span className="sr-only">
              {theme === "dark" ? "Light mode" : "Dark mode"}
            </span>
          </button>
        )}

        {/* User Profile Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="h-8 w-8 rounded-full flex items-center justify-center bg-primary/10 text-primary hover:bg-primary/15 transition-colors font-medium text-xs shrink-0 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              aria-label="User profile"
              title="User profile"
            >
              {user?.image ? (
                <Image
                  src={user.image}
                  alt={user.name || "User"}
                  className="h-full w-full object-cover rounded-full"
                  width={32}
                  height={32}
                  priority
                />
              ) : user?.name ? (
                <span>{user.name.slice(0, 2).toUpperCase()}</span>
              ) : (
                <User className="h-4 w-4" />
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            sideOffset={8}
            className="w-[220px] rounded-xl border border-border bg-popover shadow-lg p-1 overflow-hidden"
          >
            {/* User Identity Header */}
            <div className="flex items-center gap-2.5 px-2 py-2 mb-1">
              <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-medium text-xs shrink-0">
                {user?.image ? (
                  <Image
                    src={user.image}
                    alt={user.name || "User"}
                    className="h-full w-full rounded-lg object-cover"
                    width={32}
                    height={32}
                  />
                ) : (
                  <span>
                    {user?.name ? user.name.slice(0, 2).toUpperCase() : "AD"}
                  </span>
                )}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-medium text-foreground truncate">
                  {user?.name || "Admin User"}
                </span>
                <span className="text-[10px] text-muted-foreground truncate">
                  {(user as any)?.role || "admin@example.com"}
                </span>
              </div>
            </div>

            <div className="my-1 h-px bg-border" />

            {/* Profile Link */}
            <DropdownMenuItem
              onClick={() => router.push("/users")}
              className="flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer text-xs text-foreground hover:bg-muted transition-colors"
            >
              <User className="h-4 w-4 text-muted-foreground shrink-0" />
              <span>Profile</span>
            </DropdownMenuItem>

            {/* Settings Link */}
            <DropdownMenuItem
              onClick={() => router.push("/settings")}
              className="flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer text-xs text-foreground hover:bg-muted transition-colors"
            >
              <Settings className="h-4 w-4 text-muted-foreground shrink-0" />
              <span>Settings</span>
            </DropdownMenuItem>

            {/* Theme Mode Toggle with Text */}
            {mounted && (
              <DropdownMenuItem
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="flex items-center justify-between px-2 py-1.5 rounded-lg cursor-pointer text-xs text-foreground hover:bg-muted transition-colors"
              >
                <div className="flex items-center gap-2">
                  {theme === "dark" ? (
                    <Sun className="h-4 w-4 text-muted-foreground shrink-0" />
                  ) : (
                    <Moon className="h-4 w-4 text-muted-foreground shrink-0" />
                  )}
                  <span>
                    {theme === "dark"
                      ? "Light mode"
                      : "Dark mode"}
                  </span>
                </div>
                <span className="text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.5 rounded">
                  {theme === "dark" ? "Dark" : "Light"}
                </span>
              </DropdownMenuItem>
            )}

            {/* Clear Cache (Mobile Friendly) */}
            {user && (
              <DropdownMenuItem
                onClick={() => handlePurgeCache("all")}
                disabled={isPurging}
                className="sm:hidden flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer text-xs text-foreground hover:bg-muted transition-colors"
              >
                <RotateCw
                  className={cn(
                    "h-4 w-4 text-muted-foreground shrink-0",
                    isPurging && "animate-spin",
                  )}
                />
                <span>
                  {isPurging ? "Purging cache…" : "Clear cache"}
                </span>
              </DropdownMenuItem>
            )}

            <div className="my-1 h-px bg-border" />

            {/* Log out */}
            <DropdownMenuItem
              onClick={handleLogout}
              className="flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer text-xs text-red-500 hover:text-red-600 hover:bg-red-500/10 dark:hover:bg-red-500/15 transition-colors"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Log out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Type a command or search query…" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Pages">
            <CommandItem
              onSelect={() => {
                setOpen(false);
                router.push("/");
              }}
            >
              <LayoutDashboard className="mr-2 h-4 w-4" />
              <span>Dashboard</span>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setOpen(false);
                router.push("/jobs");
              }}
            >
              <Briefcase className="mr-2 h-4 w-4" />
              <span>Job Posts</span>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setOpen(false);
                router.push("/admit-cards");
              }}
            >
              <FileCheck className="mr-2 h-4 w-4" />
              <span>Admit Cards</span>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setOpen(false);
                router.push("/results");
              }}
            >
              <Award className="mr-2 h-4 w-4" />
              <span>Results</span>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setOpen(false);
                router.push("/syllabus");
              }}
            >
              <BookOpen className="mr-2 h-4 w-4" />
              <span>Syllabus</span>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setOpen(false);
                router.push("/answer-keys");
              }}
            >
              <KeyRound className="mr-2 h-4 w-4" />
              <span>Answer Keys</span>
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading="Theme Preferences">
            <CommandItem
              onSelect={() => {
                setTheme("light");
                setOpen(false);
              }}
            >
              <Sun className="mr-2 h-4 w-4 text-muted-foreground" />
              <span>Switch to light mode</span>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setTheme("dark");
                setOpen(false);
              }}
            >
              <Moon className="mr-2 h-4 w-4 text-muted-foreground" />
              <span>Switch to dark mode</span>
            </CommandItem>
          </CommandGroup>
          <CommandGroup heading="Job Posts">
            {jobPostsState.slice(0, 5).map((job) => (
              <CommandItem
                key={job.id}
                onSelect={() => {
                  setOpen(false);
                  router.push(`/jobs?search=${encodeURIComponent(job.title)}`);
                }}
              >
                <Briefcase className="mr-2 h-4 w-4" />
                <span>{job.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Admit Cards">
            {admitCardsState.slice(0, 5).map((card) => (
              <CommandItem
                key={card.id}
                onSelect={() => {
                  setOpen(false);
                  router.push(
                    `/admit-cards?search=${encodeURIComponent(card.title)}`,
                  );
                }}
              >
                <FileCheck className="mr-2 h-4 w-4" />
                <span>{card.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Results">
            {resultsState.slice(0, 5).map((result) => (
              <CommandItem
                key={result.id}
                onSelect={() => {
                  setOpen(false);
                  router.push(
                    `/results?search=${encodeURIComponent(result.title)}`,
                  );
                }}
              >
                <Award className="mr-2 h-4 w-4" />
                <span>{result.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </header>
  );
};
