"use client";

import Link from "next/link";
import NextImage from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { LayoutDashboard, Briefcase, FileCheck, Award, BookOpen, KeyRound, FolderTree, Map, Users, Settings, ChevronLeft, ChevronRight, GraduationCap, UserCog, FileText, Building2, Sparkles, Scroll, Tag, Image as ImageIcon, Zap, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import { optimizeImageKitUrl } from "@/lib/imagekit";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import Image from "next/image";

interface SidebarProps {
  isCollapsed: boolean;
  toggleCollapse: () => void;
  isMobileOpen?: boolean;
  closeMobile?: () => void;
}

const menuItems = [
  { icon: LayoutDashboard, label: "Dashboard", path: "/" },
  { icon: Briefcase, label: "Job Posts", path: "/jobs" },
  { icon: FileCheck, label: "Admit Cards", path: "/admit-cards" },
  { icon: Award, label: "Results", path: "/results" },
  { icon: BookOpen, label: "Syllabus", path: "/syllabus" },
  { icon: KeyRound, label: "Answer Keys", path: "/answer-keys" },
  { icon: GraduationCap, label: "Admissions", path: "/admissions" },
  { icon: Building2, label: "University Updates", path: "/university-updates" },
  { icon: Sparkles, label: "Scholarships", path: "/scholarships" },
  { icon: Scroll, label: "Sarkari Yojanas", path: "/yojanas" },
  { icon: FolderTree, label: "Categories", path: "/categories" },
  { icon: Map, label: "States", path: "/states" },
  { icon: GraduationCap, label: "Educations", path: "/educations" },
  { icon: Tag, label: "Designations", path: "/designations" },
  { icon: FileText, label: "Blogs", path: "/blogs" },
  { icon: ImageIcon, label: "Media Library", path: "/media" },
  { icon: MessageSquare, label: "Contact Messages", path: "/contact-messages" },
  { icon: Zap, label: "Instant Indexing", path: "/instant-indexing" },
];

export const Sidebar = ({ isCollapsed, toggleCollapse, isMobileOpen, closeMobile }: SidebarProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const user = session?.user;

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
        "sidebar-root fixed left-0 top-0 z-40 flex h-screen flex-col transition-all duration-300 ease-in-out md:translate-x-0",
        isCollapsed ? "w-[90px]" : "w-[210px]",
        isMobileOpen ? "translate-x-0 w-[200px]" : "-translate-x-full"
      )}
    >
      {/* ── Logo ─────────────────────────────────────── */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b px-4 transition-all sidebar-border",
          isCollapsed ? "justify-center" : "justify-between",
        )}
      >
        <Link
          href="/"
          onClick={() => {
            if (closeMobile) closeMobile();
          }}
          className="flex items-center gap-3 overflow-hidden group/logo cursor-pointer"
        >
          <div className="h-11 w-11 shrink-0 items-center justify-center transition-transform duration-300 group-hover/logo:scale-105 flex">
            <NextImage
              src={optimizeImageKitUrl("https://ik.imagekit.io/ju7t0vyvd/sarkariresult/logo.webp?updatedAt=1785274075146", { width: 90, height: 90, format: "auto", quality: "auto" })}
              alt="Logo"
              width={44}
              height={44}
              priority
              className="w-full h-full object-contain"
            />
          </div>
          {(!isCollapsed || isMobileOpen) && (
            <div className="flex flex-col leading-tight">
              <span className="text-sm font-bold tracking-tight sidebar-text">
                SCH Admin
              </span>
              <span className="text-[10px] font-medium sidebar-text-muted">
                Career Hub
              </span>
            </div>
          )}
        </Link>

        {(!isCollapsed && !isMobileOpen) && (
          <button onClick={toggleCollapse} className="sidebar-icon-btn hidden md:flex">
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* ── Navigation ───────────────────────────────── */}
      <nav className="flex-1 overflow-y-auto py-3 px-2">
        {(isCollapsed && !isMobileOpen) && (
          <div className="mb-3 flex justify-center hidden md:flex">
            <button onClick={toggleCollapse} className="sidebar-icon-btn">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        <ul className="space-y-0.5">
          {menuItems.map((item) => {
            const userRole = (user as any)?.role;
            if (!sessionPending && (item.path === "/subscribers" || item.path === "/users" || item.path === "/contact-messages") && userRole !== "admin") {
              return null;
            }
            if (!sessionPending && item.path === "/settings" && userRole === "author") {
              return null;
            }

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
                  title={(isCollapsed && !isMobileOpen) ? item.label : undefined}
                  className={cn(
                    "sidebar-nav-item w-full cursor-pointer transition-all duration-200 hover:translate-x-1 flex items-center gap-3",
                    isActive && "active hover:translate-x-0",
                    (isCollapsed && !isMobileOpen) && "justify-center px-2 hover:translate-x-0",
                  )}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  {showLabel && (
                    <span className="truncate">{item.label}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* ── User footer ──────────────────────────────── */}
      <div className="shrink-0 border-t sidebar-border p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div
              className={cn(
                "flex items-center gap-3 rounded-xl p-2 transition-all duration-300 sidebar-footer-hover cursor-pointer group/avatar hover:bg-muted/40",
                (isCollapsed && !isMobileOpen) && "justify-center",
              )}
            >
              <div className="h-9 w-9 shrink-0 rounded-xl flex items-center justify-center shadow-lg shadow-primary/10 logo-gradient transition-transform duration-300 group-hover/avatar:scale-105">
                <span className="text-xs font-black text-white">
                  {user?.name ? user.name.slice(0, 2).toUpperCase() : "AD"}
                </span>
              </div>
              {(!isCollapsed || isMobileOpen) && (
                <div className="flex flex-col overflow-hidden text-left flex-1">
                  <div className="flex items-center gap-1.5 justify-between">
                    <span className="text-xs font-bold sidebar-text truncate">
                      {user?.name || "Admin User"}
                    </span>
                    {(user as any)?.role && (
                      <span className={cn(
                        "text-[9px] px-1.5 py-0.5 rounded-full font-bold border uppercase tracking-wider shrink-0",
                        (user as any).role === "admin" && "bg-orange-500/10 text-orange-500 border-orange-500/20",
                        (user as any).role === "editor" && "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
                        (user as any).role === "author" && "bg-violet-500/10 text-violet-500 border-violet-500/20",
                      )}>
                        {(user as any).role}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-medium sidebar-text-muted truncate">
                    {user?.email || "super.admin@example.com"}
                  </span>
                </div>
              )}
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="top"
            align="start"
            sideOffset={8}
            className="w-[230px] rounded-2xl border-border/40 bg-background/95 backdrop-blur-md shadow-2xl p-1.5 overflow-hidden z-50"
          >
            {/* Top User Card Row (Clickable to /users) */}
            <DropdownMenuItem asChild>
              <Link
                href="/users"
                className="flex items-center justify-between p-2 rounded-xl cursor-pointer focus:bg-muted/60 transition-all group w-full"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-8 w-8 rounded-full logo-gradient flex items-center justify-center font-bold text-xs shrink-0 text-white shadow-sm">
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
              </Link>
            </DropdownMenuItem>

            <div className="my-1 h-px bg-border/30" />

            <DropdownMenuItem asChild>
              <Link
                href="/users"
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer focus:bg-muted/60 font-semibold text-xs text-foreground transition-all w-full"
              >
                <UserCog className="h-4 w-4 text-muted-foreground" />
                <span>Profile</span>
              </Link>
            </DropdownMenuItem>

            <DropdownMenuItem asChild>
              <Link
                href="/settings"
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer focus:bg-muted/60 font-semibold text-xs text-foreground transition-all w-full"
              >
                <Settings className="h-4 w-4 text-muted-foreground" />
                <span>Settings</span>
              </Link>
            </DropdownMenuItem>

            <div className="my-1 h-px bg-border/30" />

            <DropdownMenuItem
              onClick={handleLogout}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer focus:bg-red-500/10 text-red-500 hover:text-red-600 font-semibold text-xs transition-all"
            >
              <LogOut className="h-4 w-4" />
              <span>Log out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
};
