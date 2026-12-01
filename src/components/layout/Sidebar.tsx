"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import NextImage from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BarChart3,
  Briefcase,
  FileCheck,
  Award,
  BookOpen,
  KeyRound,
  FolderTree,
  Map,
  Settings,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  UserCog,
  FileText,
  Building2,
  Medal,
  School,
  Scroll,
  Tag,
  Image as ImageIcon,
  Zap,
  MessageSquare,
  X,
  Sun,
  Moon,
  LogOut,
} from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { optimizeImageKitUrl } from "@/lib/imagekit";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";
import Image from "next/image";

interface SidebarProps {
  isCollapsed: boolean;
  toggleCollapse: () => void;
  isMobileOpen?: boolean;
  closeMobile?: () => void;
}

interface MenuItem {
  icon: any;
  label: string;
  path: string;
}

interface MenuGroup {
  title?: string;
  items: MenuItem[];
}

const menuGroups: MenuGroup[] = [
  {
    title: "Recruitment",
    items: [
      { icon: LayoutDashboard, label: "Dashboard", path: "/" },
      { icon: BarChart3, label: "Analytics", path: "/analytics" },
      { icon: Briefcase, label: "Job Posts", path: "/jobs" },
      { icon: FileCheck, label: "Admit Cards", path: "/admit-cards" },
      { icon: Award, label: "Results", path: "/results" },
      { icon: BookOpen, label: "Syllabus", path: "/syllabus" },
      { icon: KeyRound, label: "Answer Keys", path: "/answer-keys" },
    ],
  },
  {
    title: "Portals & schemes",
    items: [
      { icon: GraduationCap, label: "Admissions", path: "/admissions" },
      { icon: Building2, label: "University Updates", path: "/university-updates" },
      { icon: Medal, label: "Scholarships", path: "/scholarships" },
      { icon: Scroll, label: "Sarkari Yojanas", path: "/yojanas" },
    ],
  },
  {
    title: "Master data",
    items: [
      { icon: FolderTree, label: "Categories", path: "/categories" },
      { icon: Map, label: "States", path: "/states" },
      { icon: School, label: "Educations", path: "/educations" },
      { icon: Tag, label: "Designations", path: "/designations" },
    ],
  },
  {
    title: "System & tools",
    items: [
      { icon: FileText, label: "Blogs", path: "/blogs" },
      { icon: ImageIcon, label: "Media Library", path: "/media" },
      { icon: MessageSquare, label: "Contact Messages", path: "/contact-messages" },
      { icon: Zap, label: "Instant Indexing", path: "/instant-indexing" },
    ],
  },
];

export const Sidebar = ({
  isCollapsed,
  toggleCollapse,
  isMobileOpen,
  closeMobile,
}: SidebarProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const user = session?.user;

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLogout = async () => {
    try {
      await authClient.signOut();
      router.push("/login");
      router.refresh();
    } catch (error) {
      console.error("Failed to sign out:", error);
    }
  };

  return (
    <aside
      className={cn(
        "sidebar-root fixed left-0 top-0 z-50 flex h-screen flex-col transition-[width,transform] duration-300 ease-in-out md:translate-x-0",
        isCollapsed ? "w-[72px]" : "w-[220px]",
        isMobileOpen
          ? "translate-x-0 w-[260px] max-w-[85vw]"
          : "-translate-x-full",
      )}
    >
      {/* ── Logo ─────────────────────────────────────── */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b px-4 sidebar-border",
          isCollapsed && !isMobileOpen ? "justify-center" : "justify-between",
        )}
      >
        <Link
          href="/"
          onClick={() => {
            if (closeMobile) closeMobile();
          }}
          className="flex items-center gap-2.5 overflow-hidden min-w-0"
        >
          <div className="h-8 w-8 shrink-0 flex items-center justify-center">
            <NextImage
              src={optimizeImageKitUrl(
                "https://ik.imagekit.io/ju7t0vyvd/sarkariresult/logo.webp?updatedAt=1785274075146",
                { width: 80, height: 80, format: "auto", quality: "auto" },
              )}
              alt="Logo"
              width={32}
              height={32}
              priority
              className="w-full h-full object-contain"
            />
          </div>
          {(!isCollapsed || isMobileOpen) && (
            <div className="flex flex-col leading-tight min-w-0">
              <span className="text-sm font-semibold sidebar-text truncate">
                SCH Admin
              </span>
              <span className="text-[10px] sidebar-text-muted truncate">
                Career Hub
              </span>
            </div>
          )}
        </Link>

        {isMobileOpen && (
          <button
            onClick={closeMobile}
            className="sidebar-icon-btn md:hidden flex items-center justify-center h-8 w-8 rounded-lg"
            title="Close navigation menu"
            type="button"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        {!isCollapsed && !isMobileOpen && (
          <button
            onClick={toggleCollapse}
            className="sidebar-icon-btn hidden md:flex"
            title="Collapse sidebar"
            type="button"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* ── Fixed Expand Button (Collapsed Mode) ────── */}
      {isCollapsed && !isMobileOpen && (
        <div className="shrink-0 flex items-center justify-center py-2 border-b sidebar-border">
          <button
            onClick={toggleCollapse}
            className="sidebar-icon-btn"
            title="Expand sidebar"
            type="button"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ── Navigation ───────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto py-2 px-2">
        {menuGroups.map((group, groupIdx) => {
          const visibleItems = group.items.filter((item) => {
            const userRole = (user as any)?.role;
            if (
              !sessionPending &&
              (item.path === "/subscribers" ||
                item.path === "/users" ||
                item.path === "/contact-messages") &&
              userRole !== "admin"
            ) {
              return false;
            }
            if (
              !sessionPending &&
              item.path === "/settings" &&
              userRole === "author"
            ) {
              return false;
            }
            return true;
          });

          if (visibleItems.length === 0) return null;

          return (
            <div key={group.title || groupIdx} className={groupIdx > 0 ? "mt-3" : ""}>
              {/* Group header in expanded mode */}
              {group.title && (!isCollapsed || isMobileOpen) && (
                <div className="px-3 pt-2 pb-1 text-[11px] font-medium sidebar-text-muted select-none">
                  {group.title}
                </div>
              )}
              {/* Subtle hairline between groups in collapsed mode */}
              {groupIdx > 0 && isCollapsed && !isMobileOpen && (
                <div className="my-2 mx-2 h-px bg-sidebar-border/40" />
              )}

              <ul className="space-y-0.5">
                {visibleItems.map((item) => {
                  const isActive = pathname
                    ? item.path === "/"
                      ? pathname === "/"
                      : pathname === item.path || pathname.startsWith(item.path + "/")
                    : false;
                  const Icon = item.icon;
                  const showLabel = !isCollapsed || isMobileOpen;

                  return (
                    <li key={item.path}>
                      <Link
                        href={item.path}
                        onClick={() => {
                          if (closeMobile) closeMobile();
                        }}
                        title={isCollapsed && !isMobileOpen ? item.label : undefined}
                        className={cn(
                          "sidebar-nav-item w-full cursor-pointer flex items-center gap-3",
                          isActive && "active",
                          isCollapsed && !isMobileOpen && "justify-center px-2",
                        )}
                      >
                        <Icon className="h-[18px] w-[18px] shrink-0" />
                        {showLabel && <span className="truncate">{item.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* ── User footer ──────────────────────────────── */}
      <div className="shrink-0 border-t sidebar-border p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div
              className={cn(
                "flex items-center gap-2.5 rounded-lg p-2 cursor-pointer sidebar-footer-trigger",
                isCollapsed && !isMobileOpen && "justify-center",
              )}
            >
              {/* Avatar */}
              <div className="h-8 w-8 shrink-0 rounded-lg flex items-center justify-center bg-primary/10">
                {user?.image ? (
                  <Image
                    src={user.image}
                    alt={user.name || "User"}
                    width={32}
                    height={32}
                    className="h-full w-full rounded-lg object-cover"
                  />
                ) : (
                  <span className="text-xs font-semibold text-primary">
                    {user?.name ? user.name.slice(0, 2).toUpperCase() : "AD"}
                  </span>
                )}
              </div>
              {(!isCollapsed || isMobileOpen) && (
                <div className="flex flex-col overflow-hidden text-left flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 justify-between">
                    <span className="text-xs font-medium sidebar-text truncate">
                      {user?.name || "Admin User"}
                    </span>
                    {(user as any)?.role && (
                      <span
                        className={cn(
                          "text-[9px] px-1.5 py-0.5 rounded font-medium border shrink-0 leading-none",
                          (user as any).role === "admin" &&
                            "bg-primary/10 text-primary border-primary/25",
                          (user as any).role === "editor" &&
                            "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400",
                          (user as any).role === "author" &&
                            "bg-muted text-muted-foreground border-border",
                        )}
                      >
                        {(user as any).role}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] sidebar-text-muted truncate mt-0.5">
                    {user?.email || "admin@example.com"}
                  </span>
                </div>
              )}
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="top"
            align="start"
            sideOffset={8}
            className="w-[220px] rounded-xl border border-border bg-popover shadow-lg p-1 overflow-hidden z-50"
          >
            {/* User identity row */}
            <div className="flex items-center gap-2.5 px-2 py-2 mb-1">
              <div className="h-8 w-8 rounded-lg flex items-center justify-center bg-primary/10 shrink-0">
                {user?.image ? (
                  <Image
                    src={user.image}
                    alt={user.name || "User"}
                    width={32}
                    height={32}
                    className="h-full w-full rounded-lg object-cover"
                  />
                ) : (
                  <span className="text-xs font-semibold text-primary">
                    {user?.name ? user.name.slice(0, 2).toUpperCase() : "AD"}
                  </span>
                )}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-medium text-foreground truncate">
                  {user?.name || "Admin User"}
                </span>
                <span className="text-[10px] text-muted-foreground truncate">
                  {user?.email || "admin@example.com"}
                </span>
              </div>
            </div>

            <div className="h-px bg-border mx-1 mb-1" />

            <DropdownMenuItem asChild>
              <Link
                href="/users"
                className="flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer text-xs text-foreground transition-colors w-full"
              >
                <UserCog className="h-4 w-4 text-muted-foreground shrink-0" />
                <span>Profile</span>
              </Link>
            </DropdownMenuItem>

            <DropdownMenuItem asChild>
              <Link
                href="/settings"
                className="flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer text-xs text-foreground transition-colors w-full"
              >
                <Settings className="h-4 w-4 text-muted-foreground shrink-0" />
                <span>Settings</span>
              </Link>
            </DropdownMenuItem>

            {mounted && (
              <DropdownMenuItem
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="flex items-center justify-between px-2 py-1.5 rounded-lg cursor-pointer text-xs text-foreground transition-colors w-full"
              >
                <div className="flex items-center gap-2">
                  {theme === "dark" ? (
                    <Sun className="h-4 w-4 text-muted-foreground shrink-0" />
                  ) : (
                    <Moon className="h-4 w-4 text-muted-foreground shrink-0" />
                  )}
                  <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
                </div>
                <span className="text-[10px] text-muted-foreground font-mono bg-muted px-1.5 py-0.5 rounded">
                  {theme === "dark" ? "Dark" : "Light"}
                </span>
              </DropdownMenuItem>
            )}

            <div className="h-px bg-border mx-1 my-1" />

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
    </aside>
  );
};
