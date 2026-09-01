"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Sun, Moon, Plus, LayoutDashboard, Briefcase, FileCheck, Award, BookOpen, KeyRound, Menu, User, Settings, LogOut, ChevronRight, RotateCw, MessageSquare, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CommandDialog, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from "@/components/ui/command";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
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

  const handlePurgeCache = async (target: "backend" | "frontend" | "all" = "all") => {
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
    <header className="header-root px-4 sm:px-6">
      {/* ── Left: Search ─────────────────────────────── */}
      <div className="flex flex-1 items-center gap-2">
        {/* Hamburger Menu (Mobile Only) */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={toggleMobile}
          className="md:hidden h-10 w-10 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all border border-transparent shrink-0"
          title="Toggle Navigation Menu"
        >
          <Menu className="h-5 w-5" />
        </Button>

        {/* Mobile Search Button */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setOpen(true)}
          className="sm:hidden h-10 w-10 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all border border-transparent shrink-0"
          title="Search resources"
        >
          <Search className="h-5 w-5" />
        </Button>

        <div
          onClick={() => setOpen(true)}
          className="group relative max-w-[420px] w-full hidden sm:block cursor-pointer"
        >
          <Search className="absolute left-3 top-1/2 h-[15px] w-[15px] -translate-y-1/2 text-muted-foreground/45 transition-colors group-hover:text-primary/60" />
          <input
            placeholder="Search resources..."
            readOnly
            className="h-10 w-full rounded-xl border border-border/40 bg-muted/20 pl-10 pr-12 text-sm
                       placeholder:text-muted-foreground/45 font-medium cursor-pointer
                       focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary/45
                       focus:bg-background/90 transition-all duration-300 shadow-inner"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 pointer-events-none">
            <kbd className="hidden lg:inline-flex h-5 select-none items-center gap-1 rounded border border-border/60 bg-muted/60 px-1.5 font-mono text-[10px] font-black text-muted-foreground/80 opacity-100 uppercase">
              Ctrl K
            </kbd>
          </div>
        </div>
      </div>

      {/* ── Right: Actions ───────────────────────────── */}
      <div className="flex items-center gap-2">
        {/* Purge Cache Dropdown Menu (Only when logged in as admin) */}
        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                disabled={isPurging}
                className="hidden sm:flex h-9 gap-1.5 text-[11px] font-bold uppercase tracking-wider rounded-xl px-3 border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 active:scale-95 transition-all shadow-sm cursor-pointer"
                title="Refresh Cache Options"
              >
                <RotateCw className={`h-3.5 w-3.5 ${isPurging ? "animate-spin text-amber-500" : ""}`} />
                {isPurging ? "Refreshing..." : "Clear Cache ▾"}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 rounded-xl p-1.5 border-border/60 bg-background/95 backdrop-blur-md shadow-xl">
              <DropdownMenuItem onClick={() => handlePurgeCache("backend")} className="flex items-center gap-2 cursor-pointer py-2 px-2.5 rounded-lg text-xs font-semibold text-foreground hover:bg-muted">
                <span className="h-2 w-2 rounded-full bg-blue-500" />
                Clear Backend Cache
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handlePurgeCache("frontend")} className="flex items-center gap-2 cursor-pointer py-2 px-2.5 rounded-lg text-xs font-semibold text-foreground hover:bg-muted">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Clear Frontend Cache
              </DropdownMenuItem>
              <div className="my-1 h-px bg-border/40" />
              <DropdownMenuItem onClick={() => handlePurgeCache("all")} className="flex items-center gap-2 cursor-pointer py-2 px-2.5 rounded-lg text-xs font-bold text-amber-600 dark:text-amber-400 hover:bg-amber-500/10">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                Clear All Cache (Both)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* Contact Messages & Instant Indexing Icon Buttons */}
        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="ghost"
            className="h-10 w-10 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all border border-transparent hover:border-border/40 shrink-0 cursor-pointer"
            onClick={() => router.push("/contact-messages")}
            title="Contact Messages"
          >
            <MessageSquare className="h-5 w-5 text-emerald-500 dark:text-emerald-400" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-10 w-10 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all border border-transparent hover:border-border/40 shrink-0 cursor-pointer"
            onClick={() => router.push("/instant-indexing")}
            title="Instant Indexing"
          >
            <Zap className="h-5 w-5 text-amber-500 dark:text-amber-400" />
          </Button>
        </div>


        {/* Divider */}
        <div className="mx-2 h-5 w-px bg-border/40 hidden sm:block" />

        {/* Theme Toggle */}
        {mounted && (
          <button
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="header-icon-btn h-10 w-10 rounded-xl hover:bg-muted/60 transition-all border border-transparent hover:border-border/40"
            title={theme === "dark" ? "Light Mode" : "Dark Mode"}
          >
            {theme === "dark" ? (
              <Sun className="h-5 w-5 text-amber-500" />
            ) : (
              <Moon className="h-5 w-5 text-indigo-500" />
            )}
          </button>
        )}

        {/* User Profile Dropdown (ChatGPT Style) */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="h-9 w-9 rounded-full flex items-center justify-center bg-primary/10 text-primary hover:bg-primary/20 transition-all font-bold text-xs shadow-sm ring-1 ring-primary/20 shrink-0 overflow-hidden"
              aria-label="User Profile"
              title="User Profile"
            >
              {user?.image ? (
                <Image src={user.image}
                  alt={user.name || "User"}
                  className="h-full w-full object-cover rounded-full"
                  width={180}
                  height={50}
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
            className="w-[230px] rounded-2xl border-border/40 bg-background/95 backdrop-blur-md shadow-2xl p-1.5 overflow-hidden"
          >
            {/* Top User Card Row (Clickable to /users) */}
            <DropdownMenuItem
              onClick={() => router.push("/users")}
              className="flex items-center justify-between p-2 rounded-xl cursor-pointer focus:bg-muted/60 transition-all group"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0 border border-primary/20">
                  {user?.image ? (
                    <Image src={user.image}
                      alt={user.name || "User"}
                      className="h-full w-full rounded-full object-cover"
                    />
                  ) : (
                    <span>{user?.name ? user.name.slice(0, 2).toUpperCase() : "AD"}</span>
                  )}
                </div>
                <div className="flex flex-col text-left min-w-0">
                  <span className="text-xs font-bold text-foreground truncate group-hover:text-primary transition-colors">
                    {user?.name || "Admin User"}
                  </span>
                  <span className="text-[10px] text-muted-foreground truncate">
                    {(user as any)?.role ? (user as any).role : "super.admin@example.com"}
                  </span>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors shrink-0 ml-1" />
            </DropdownMenuItem>

            <div className="my-1 h-px bg-border/30" />

            {/* Profile Link */}
            <DropdownMenuItem
              onClick={() => router.push("/users")}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl cursor-pointer focus:bg-muted/60 font-semibold text-xs text-foreground transition-all"
            >
              <User className="h-4 w-4 text-muted-foreground" />
              <span>Profile</span>
            </DropdownMenuItem>

            {/* Settings Link */}
            <DropdownMenuItem
              onClick={() => router.push("/settings")}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl cursor-pointer focus:bg-muted/60 font-semibold text-xs text-foreground transition-all"
            >
              <Settings className="h-4 w-4 text-muted-foreground" />
              <span>Settings</span>
            </DropdownMenuItem>

            <div className="my-1 h-px bg-border/30" />

            {/* Log out */}
            <DropdownMenuItem
              onClick={handleLogout}
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl cursor-pointer focus:bg-red-500/10 text-red-500 hover:text-red-600 font-semibold text-xs transition-all"
            >
              <LogOut className="h-4 w-4" />
              <span>Log out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Type a command or search query..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Pages">
            <CommandItem onSelect={() => { setOpen(false); router.push("/"); }}>
              <LayoutDashboard className="mr-2 h-4 w-4" />
              <span>Dashboard</span>
            </CommandItem>
            <CommandItem onSelect={() => { setOpen(false); router.push("/jobs"); }}>
              <Briefcase className="mr-2 h-4 w-4" />
              <span>Job Posts</span>
            </CommandItem>
            <CommandItem onSelect={() => { setOpen(false); router.push("/admit-cards"); }}>
              <FileCheck className="mr-2 h-4 w-4" />
              <span>Admit Cards</span>
            </CommandItem>
            <CommandItem onSelect={() => { setOpen(false); router.push("/results"); }}>
              <Award className="mr-2 h-4 w-4" />
              <span>Results</span>
            </CommandItem>
            <CommandItem onSelect={() => { setOpen(false); router.push("/syllabus"); }}>
              <BookOpen className="mr-2 h-4 w-4" />
              <span>Syllabus</span>
            </CommandItem>
            <CommandItem onSelect={() => { setOpen(false); router.push("/answer-keys"); }}>
              <KeyRound className="mr-2 h-4 w-4" />
              <span>Answer Keys</span>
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
                  router.push(`/admit-cards?search=${encodeURIComponent(card.title)}`);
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
                  router.push(`/results?search=${encodeURIComponent(result.title)}`);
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
}
