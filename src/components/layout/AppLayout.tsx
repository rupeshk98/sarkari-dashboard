"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { cn } from "@/lib/utils";
import { authClient } from "@/lib/auth-client";

interface AppLayoutProps {
  children: React.ReactNode;
}

export const AppLayout = ({ children }: AppLayoutProps) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const pathname = usePathname();
  const { data: session, isPending } = authClient.useSession();

  const isAuthPage =
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/two-factor" ||
    pathname === "/forgot-password";

  if (isAuthPage || !session?.user) {
    if (!isAuthPage && isPending) {
      return <div className="min-h-screen bg-background" />;
    }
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
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm md:hidden transition-opacity duration-200"
          onClick={() => setIsMobileOpen(false)}
        />
      )}
      <div
        className={cn(
          "flex flex-col min-h-screen transition-[margin] duration-300 ease-in-out min-w-0",
          isCollapsed ? "md:ml-[72px]" : "md:ml-[220px]"
        )}
      >
        <Header toggleMobile={() => setIsMobileOpen(!isMobileOpen)} />
        <main className="flex-1 p-3 sm:p-6 lg:p-8 min-w-0">
          <div className="mx-auto max-w-[1440px] w-full min-w-0">{children}</div>
        </main>
        <footer className="border-t border-border py-3 px-4 sm:px-6 bg-background">
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center justify-between text-xs text-muted-foreground">
            <span className="font-medium text-center sm:text-left">SCH Admin · Sarkari Career Hub</span>
            <span className="inline-flex items-center justify-center sm:justify-end gap-1.5 font-mono text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Version 2.0.0
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}