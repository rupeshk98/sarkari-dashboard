"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import NextImage from "next/image";
import { useTheme } from "next-themes";
import {
  ShieldCheck,
  Sun,
  Moon,
  ExternalLink,
  Zap,
  Activity,
  Lock,
  Layers,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { optimizeImageKitUrl } from "@/lib/imagekit";

interface AuthShellProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  currentTab?: "login" | "signup" | "forgot-password" | "two-factor";
  badge?: {
    text: string;
    variant?: "default" | "gold" | "warning";
  };
}

export const AuthShell = ({
  children,
  title,
  subtitle,
  currentTab = "login",
  badge,
}: AuthShellProps) => {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const logoUrl = optimizeImageKitUrl(
    "https://ik.imagekit.io/ju7t0vyvd/sarkariresult/logo.webp?updatedAt=1785274075146",
    { width: 90, height: 90, format: "auto", quality: "auto" }
  );

  const frontendUrl =
    process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000";

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-background flex flex-col justify-between">
      {/* ── Ambient Background Glows ───────────────────────────────────────── */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 h-[500px] w-[500px] rounded-full bg-primary/15 blur-[140px] dark:bg-primary/20" />
        <div className="absolute top-1/2 -right-40 h-[600px] w-[600px] -translate-y-1/2 rounded-full bg-indigo-500/10 blur-[150px] dark:bg-indigo-500/15" />
        <div className="absolute -bottom-32 left-1/3 h-[450px] w-[450px] rounded-full bg-amber-500/10 blur-[130px] dark:bg-amber-500/15" />
      </div>

      {/* ── Top Bar (Floating Action Header) ───────────────────────────────── */}
      <header className="relative z-20 flex w-full items-center justify-between px-6 py-4 sm:px-10">
        <Link
          href="/"
          className="flex items-center gap-3 group transition-transform hover:scale-[1.01]"
        >
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card border border-border/60 shadow-sm p-1.5 transition-shadow group-hover:shadow-md">
            <NextImage
              src={logoUrl}
              alt="Fast Sarkari Alert Logo"
              width={34}
              height={34}
              priority
              className="object-contain"
            />
          </div>
          <div className="flex flex-col leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-foreground">
                Fast Sarkari Alert
              </span>
              <span className="hidden sm:inline-flex rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary uppercase tracking-wide">
                Admin
              </span>
            </div>
            <span className="text-xs text-muted-foreground font-medium">
              Editorial Management Gateway
            </span>
          </div>
        </Link>

        {/* Action Controls */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Public Portal Link */}
          <a
            href={frontendUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-border/60 bg-card/60 backdrop-blur-md px-3.5 py-2 text-xs font-semibold text-muted-foreground transition-all hover:bg-card hover:text-foreground hover:border-primary/40 shadow-xs cursor-pointer"
            title="Open Public Candidate Portal"
          >
            <span>Live Portal</span>
            <ExternalLink className="h-3.5 w-3.5 text-muted-foreground/70" />
          </a>

          {/* Theme Toggle Button */}
          {mounted && (
            <button
              type="button"
              onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
              aria-label="Toggle theme"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border/60 bg-card/60 backdrop-blur-md text-foreground transition-all hover:bg-card hover:border-primary/40 hover:scale-105 shadow-xs cursor-pointer"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400 transition-transform" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-600 transition-transform" />
              )}
            </button>
          )}
        </div>
      </header>

      {/* ── Main Layout Body ─────────────────────────────────────────────────── */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-6 sm:px-8 sm:py-10">
        <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* ── Left Column: Modern Branding & Feature Showcase (Desktop) ─────── */}
          <div className="hidden lg:flex lg:col-span-6 flex-col justify-between space-y-8 pr-4 xl:pr-10">
            {/* Status & Badge */}
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1 text-xs font-semibold text-primary backdrop-blur-md">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                <span>System Operational • Latency 14ms</span>
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl xl:text-[42px] leading-tight">
                India&apos;s High-Velocity{" "}
                <span className="bg-gradient-to-r from-primary via-orange-500 to-amber-500 bg-clip-text text-transparent">
                  Sarkari Notification
                </span>{" "}
                Infrastructure
              </h1>

              <p className="text-sm leading-relaxed text-muted-foreground max-w-lg">
                The centralized command console for publishing government job
                notices, admit cards, answer keys, results, and syllabus updates
                to over 2.8M aspirants across all states.
              </p>
            </div>

            {/* Feature Cards Showcase */}
            <div className="grid grid-cols-1 gap-3.5 max-w-lg">
              {/* Feature 1 */}
              <div className="group flex items-start gap-3.5 rounded-2xl border border-border/50 bg-card/50 backdrop-blur-xl p-4 transition-all duration-300 hover:border-primary/40 hover:bg-card/75 hover:shadow-lg hover:shadow-primary/5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 transition-transform group-hover:scale-105">
                  <Zap className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-foreground">
                    Instant Indexing Engine
                  </h2>
                  <p className="text-xs text-muted-foreground leading-normal">
                    Real-time automated webhook push to Google Search and
                    IndexNow APIs within seconds of publishing.
                  </p>
                </div>
              </div>

              {/* Feature 2 */}
              <div className="group flex items-start gap-3.5 rounded-2xl border border-border/50 bg-card/50 backdrop-blur-xl p-4 transition-all duration-300 hover:border-indigo-500/40 hover:bg-card/75 hover:shadow-lg hover:shadow-indigo-500/5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 transition-transform group-hover:scale-105">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-foreground">
                    Zero-Trust Access & 2FA
                  </h2>
                  <p className="text-xs text-muted-foreground leading-normal">
                    Argon2id encryption, session fingerprinting, TOTP
                    authenticator security, and strict role policies.
                  </p>
                </div>
              </div>

              {/* Feature 3 */}
              <div className="group flex items-start gap-3.5 rounded-2xl border border-border/50 bg-card/50 backdrop-blur-xl p-4 transition-all duration-300 hover:border-amber-500/40 hover:bg-card/75 hover:shadow-lg hover:shadow-amber-500/5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20 transition-transform group-hover:scale-105">
                  <Layers className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-foreground">
                    ImageKit AI CDN Acceleration
                  </h2>
                  <p className="text-xs text-muted-foreground leading-normal">
                    Automatic next-gen WebP/AVIF compression with edge caching
                    for lightning-fast document and logo delivery.
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Security / Trust Notice */}
            <div className="flex items-center gap-4 text-xs text-muted-foreground/80 border-t border-border/40 pt-4 max-w-lg">
              <div className="flex items-center gap-1.5 font-medium">
                <Lock className="h-3.5 w-3.5 text-primary" />
                <span>256-Bit SSL Encrypted</span>
              </div>
              <span>•</span>
              <div className="flex items-center gap-1.5 font-medium">
                <Activity className="h-3.5 w-3.5 text-emerald-500" />
                <span>99.98% Uptime SLA</span>
              </div>
              <span>•</span>
              <span className="font-mono text-[11px] text-muted-foreground/60">
                v2.0.0
              </span>
            </div>
          </div>

          {/* ── Right Column: Interactive Modern Card ─────────────────────────── */}
          <div className="w-full lg:col-span-6 flex flex-col items-center">
            <div className="w-full max-w-[480px]">
              {/* Card Container */}
              <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-card/85 backdrop-blur-2xl shadow-2xl transition-all duration-300 hover:shadow-primary/5">
                {/* Top Subtle Accent Gradient */}
                <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-primary via-amber-500 to-indigo-600" />

                <div className="p-6 sm:p-8">
                  {/* Card Header */}
                  <div className="space-y-3 pb-6 text-center">
                    {/* Badge Pill if passed */}
                    {badge && (
                      <div className="flex justify-center">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider",
                            badge.variant === "gold"
                              ? "bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                              : badge.variant === "warning"
                              ? "bg-destructive/15 text-destructive border border-destructive/30"
                              : "bg-primary/10 text-primary border border-primary/20"
                          )}
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          {badge.text}
                        </span>
                      </div>
                    )}

                    <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                      {title}
                    </h2>
                    <p className="text-xs sm:text-sm text-muted-foreground font-medium max-w-sm mx-auto">
                      {subtitle}
                    </p>

                    {/* Mode Navigation Switcher (Sign In vs Register) */}
                    {(currentTab === "login" || currentTab === "signup") && (
                      <div className="mt-4 pt-2 flex justify-center">
                        <div className="inline-flex items-center rounded-2xl bg-muted/60 p-1 border border-border/50 text-xs font-semibold">
                          <Link
                            href="/login"
                            className={cn(
                              "flex items-center gap-1.5 rounded-xl px-4 py-1.5 transition-all duration-200 cursor-pointer",
                              currentTab === "login"
                                ? "bg-background text-foreground shadow-xs font-bold"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <Lock className="h-3.5 w-3.5" />
                            <span>Sign In</span>
                          </Link>
                          <Link
                            href="/signup"
                            className={cn(
                              "flex items-center gap-1.5 rounded-xl px-4 py-1.5 transition-all duration-200 cursor-pointer",
                              currentTab === "signup"
                                ? "bg-background text-foreground shadow-xs font-bold"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>Create Account</span>
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Dynamic Form Area */}
                  {children}
                </div>
              </div>

              {/* Bottom Micro Footer */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-center text-xs text-muted-foreground/75">
                <span className="flex items-center gap-1">
                  <Lock className="h-3 w-3 text-emerald-500" />
                  Protected by Better-Auth
                </span>
                <span>•</span>
                <Link
                  href="/forgot-password"
                  className="hover:text-foreground transition-colors underline-offset-4 hover:underline"
                >
                  Account Recovery
                </Link>
                <span>•</span>
                <Link
                  href="/two-factor"
                  className="hover:text-foreground transition-colors underline-offset-4 hover:underline"
                >
                  2FA Portal
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ── Page Footer ────────────────────────────────────────────────────── */}
      <footer className="relative z-10 border-t border-border/40 py-4 px-6 text-center text-[11px] text-muted-foreground/70">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            © {new Date().getFullYear()} Fast Sarkari Alert. All rights reserved.
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Central Government & State Recruitment Console
          </span>
        </div>
      </footer>
    </div>
  );
};
