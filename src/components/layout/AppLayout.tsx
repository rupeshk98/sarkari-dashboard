"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { cn } from "@/lib/utils";

interface AppLayoutProps {
  children: React.ReactNode;
}

export const AppLayout = ({ children }: AppLayoutProps) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const pathname = usePathname();

  const isAuthPage =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/two-factor" ||
    pathname === "/forgot-password";

  if (isAuthPage) {
    return <div className="min-h-screen bg-background">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-background">
      <Sidebar
        isCollapsed={isCollapsed}
        toggleCollapse={() => setIsCollapsed(!isCollapsed)}
        isMobileOpen={isMobileOpen}
        closeMobile={() => setIsMobileOpen(false)}
      />
      {/* Mobile backdrop overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-background/60 backdrop-blur-sm md:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}
      <div
        className={cn(
          "flex flex-col min-h-screen transition-all duration-300 ease-in-out min-w-0",
          isCollapsed ? "md:ml-[72px]" : "md:ml-[200px]"
        )}
      >
        <Header toggleMobile={() => setIsMobileOpen(!isMobileOpen)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-[1400px]">{children}</div>
        </main>
        <footer className="border-t border-border/50 py-3 px-6 bg-background">
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center justify-between text-[11px] text-muted-foreground/70">
            <span className="font-medium text-center sm:text-left">Fast Sarkari Alert Admin Dashboard</span>
            <span className="inline-flex items-center justify-center sm:justify-end gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Version 2.0.0
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}