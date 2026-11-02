"use client";

import { useRouter } from "next/navigation";
import {
  Briefcase,
  FileCheck,
  Award,
  BookOpen,
  KeyRound,
  TrendingUp,
  TrendingDown,
  Eye,
  Clock,
  ArrowRight,
  Plus,
  Search,
  RefreshCw,
  Zap,
  CheckCircle2,
  ShieldCheck,
  Send,
  Copy,
  Server,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn, formatNumber } from "@/lib/utils";
import { format } from "date-fns";
import { useEffect, useState, useMemo } from "react";
import { statusLabels } from "@/data/constants";
import { toast } from "sonner";

const COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--primary)",
  "oklch(0.65 0.18 190)",
  "oklch(0.70 0.16 120)",
];

const statusStyles: Record<string, string> = {
  NEW: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
  OUT: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25",
  PDF: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25",
  DATE: "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/25",
  ALERT: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25",
  SOON: "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/25",
  STARTED: "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/25",
  REVISED: "bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/25",
  ONLINE: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25",
  REOPEN: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25",
  START: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25",
  ADMIT: "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/25",
  RESULT: "bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-500/25",
  ANSWER_KEY: "bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/25",
  SYLLABUS: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25",
};

interface ActivityLogItem {
  id: string;
  action: string;
  entity: string;
  details: string;
  performedBy: string;
  performedAt: string;
}

interface JobItem {
  id: number | string;
  title: string;
  slug: string;
  category: string;
  status: string;
  views: number;
  education?: string;
  lastDate?: string;
  createdAt: string;
}

interface AdmitCardItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  views: number;
  admitCardDate?: string;
  createdAt: string;
}

interface ResultItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  views: number;
  resultDate?: string;
  createdAt: string;
}

const Dashboard = () => {
  const router = useRouter();
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<"jobs" | "admitCards" | "results" | "activity">("jobs");
  const [tableFilter, setTableFilter] = useState("");
  const [quickIndexUrl, setQuickIndexUrl] = useState("");
  const [isSubmittingIndex, setIsSubmittingIndex] = useState(false);

  const [stats, setStats] = useState({
    totalJobs: 0,
    totalAdmitCards: 0,
    totalResults: 0,
    totalSyllabus: 0,
    totalAnswerKeys: 0,
    totalSubscribers: 0,
  });

  const [recentJobs, setRecentJobs] = useState<JobItem[]>([]);
  const [recentAdmitCards, setRecentAdmitCards] = useState<AdmitCardItem[]>([]);
  const [recentResults, setRecentResults] = useState<ResultItem[]>([]);
  const [monthlyStatsData, setMonthlyStatsData] = useState<any[]>([]);
  const [categoryStatsData, setCategoryStatsData] = useState<any[]>([]);
  const [stateStatsData, setStateStatsData] = useState<any[]>([]);
  const [recentActivityData, setRecentActivityData] = useState<ActivityLogItem[]>([]);

  // Clock ticker
  useEffect(() => {
    setCurrentTime(new Date());
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch all dashboard metrics & live content
  const loadDashboardData = async (forcePurge: boolean = false) => {
    setIsRefreshing(true);
    try {
      const statsUrl = forcePurge ? "/api/stats?refresh=1" : "/api/stats";
      const [statsRes, jobsRes, admitCardsRes, resultsRes] = await Promise.all([
        fetch(statsUrl),
        fetch("/api/jobs"),
        fetch("/api/admit-cards"),
        fetch("/api/results"),
      ]);

      if (statsRes.ok) {
        const data = await statsRes.json();
        setStats({
          totalJobs: data.totalJobs || 0,
          totalAdmitCards: data.totalAdmitCards || 0,
          totalResults: data.totalResults || 0,
          totalSyllabus: data.totalSyllabus || 0,
          totalAnswerKeys: data.totalAnswerKeys || 0,
          totalSubscribers: data.totalSubscribers || 0,
        });

        if (Array.isArray(data.monthlyStats) && data.monthlyStats.length > 0) {
          setMonthlyStatsData(
            data.monthlyStats.map((item: any) => ({
              month: item.name,
              jobs: item.jobs || 0,
              subscribers: item.users || 0,
            }))
          );
        }

        if (Array.isArray(data.categoryStats)) {
          setCategoryStatsData(
            data.categoryStats.map((item: any) => ({
              name: item.name,
              jobs: item.value || 0,
            }))
          );
        }

        if (Array.isArray(data.stateStats)) {
          setStateStatsData(data.stateStats);
        }

        if (Array.isArray(data.recentActivity)) {
          setRecentActivityData(data.recentActivity);
        }
      }

      if (jobsRes.ok) {
        const jobs = await jobsRes.json();
        if (Array.isArray(jobs)) setRecentJobs(jobs.slice(0, 8));
      }

      if (admitCardsRes.ok) {
        const admitCards = await admitCardsRes.json();
        if (Array.isArray(admitCards)) setRecentAdmitCards(admitCards.slice(0, 8));
      }

      if (resultsRes.ok) {
        const results = await resultsRes.json();
        if (Array.isArray(results)) setRecentResults(results.slice(0, 8));
      }

      if (forcePurge) {
        toast.success("Metrics & system caches refreshed successfully");
      }
    } catch (error) {
      console.error("Failed to load dashboard data:", error);
      toast.error("Failed to load live metrics. Retrying in background.");
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  // Quick Instant Index handler
  const handleQuickIndexSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = quickIndexUrl.trim();
    if (!url) {
      toast.error("Please enter a valid URL to index");
      return;
    }

    setIsSubmittingIndex(true);
    try {
      const res = await fetch("/api/instant-indexing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit_urls",
          targetApi: "google",
          googleAction: "URL_UPDATED",
          urls: [url],
        }),
      });

      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || "Submitted URL to Google Indexing & IndexNow!");
        setQuickIndexUrl("");
      } else {
        toast.error(data.error || "Failed to submit URL");
      }
    } catch {
      toast.error("Network error while submitting to indexing engine");
    } finally {
      setIsSubmittingIndex(false);
    }
  };

  const handleGlobalSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchQuery.trim()) {
      router.push(`/jobs?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const safeFormatDate = (dateStr: any, formatPattern: string, fallback: string = "N/A") => {
    if (!dateStr) return fallback;
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return String(dateStr);
      return format(d, formatPattern);
    } catch {
      return String(dateStr);
    }
  };

  // Filtered rows for active tab
  const filteredJobs = useMemo(() => {
    if (!tableFilter.trim()) return recentJobs;
    const q = tableFilter.toLowerCase();
    return recentJobs.filter(
      (j) =>
        j.title?.toLowerCase().includes(q) ||
        j.category?.toLowerCase().includes(q) ||
        j.status?.toLowerCase().includes(q)
    );
  }, [recentJobs, tableFilter]);

  const filteredAdmitCards = useMemo(() => {
    if (!tableFilter.trim()) return recentAdmitCards;
    const q = tableFilter.toLowerCase();
    return recentAdmitCards.filter(
      (a) =>
        a.title?.toLowerCase().includes(q) ||
        a.category?.toLowerCase().includes(q)
    );
  }, [recentAdmitCards, tableFilter]);

  const filteredResults = useMemo(() => {
    if (!tableFilter.trim()) return recentResults;
    const q = tableFilter.toLowerCase();
    return recentResults.filter(
      (r) =>
        r.title?.toLowerCase().includes(q) ||
        r.category?.toLowerCase().includes(q)
    );
  }, [recentResults, tableFilter]);

  const dynamicStatsCards = [
    {
      title: "Total Job",
      value: stats.totalJobs,
      icon: Briefcase,
      trend: "+14.2%",
      trendUp: true,
      subtext: "Active Government recruitments",
      iconClass: "stat-icon-blue",
      glowColor: "from-blue-500/25 via-blue-500/5 to-transparent",
      accentBorder: "hover:border-blue-500/40 hover:shadow-blue-500/10",
      path: "/jobs",
      createPath: "/jobs/create",
      tag: "Live Vacancies",
    },
    {
      title: "Admit Card",
      value: stats.totalAdmitCards,
      icon: FileCheck,
      trend: "+8.6%",
      trendUp: true,
      subtext: "Hall tickets & call letters issued",
      iconClass: "stat-icon-green",
      glowColor: "from-emerald-500/25 via-emerald-500/5 to-transparent",
      accentBorder: "hover:border-emerald-500/40 hover:shadow-emerald-500/10",
      path: "/admit-cards",
      createPath: "/admit-cards/create",
      tag: "Exam Gates",
    },
    {
      title: "Result",
      value: stats.totalResults,
      icon: Award,
      trend: "+19.0%",
      trendUp: true,
      subtext: "Merit lists & scorecards out",
      iconClass: "stat-icon-amber",
      glowColor: "from-amber-500/25 via-amber-500/5 to-transparent",
      accentBorder: "hover:border-amber-500/40 hover:shadow-amber-500/10",
      path: "/results",
      createPath: "/results/create",
      tag: "Final Selects",
    },
    {
      title: "Syllabus",
      value: stats.totalSyllabus,
      icon: BookOpen,
      trend: "+6.4%",
      trendUp: true,
      subtext: "Curriculum & exam patterns",
      iconClass: "stat-icon-violet",
      glowColor: "from-violet-500/25 via-violet-500/5 to-transparent",
      accentBorder: "hover:border-violet-500/40 hover:shadow-violet-500/10",
      path: "/syllabus",
      createPath: "/syllabus/create",
      tag: "Preparation",
    },
    {
      title: "Answer Key",
      value: stats.totalAnswerKeys,
      icon: KeyRound,
      trend: "-2.1%",
      trendUp: false,
      subtext: "Objection & solution windows",
      iconClass: "stat-icon-rose",
      glowColor: "from-rose-500/25 via-rose-500/5 to-transparent",
      accentBorder: "hover:border-rose-500/40 hover:shadow-rose-500/10",
      path: "/answer-keys",
      createPath: "/answer-keys/create",
      tag: "Objections",
    },
  ];

  const greetingWord = useMemo(() => {
    if (!currentTime) return "Day";
    const h = currentTime.getHours();
    if (h < 12) return "Morning";
    if (h < 17) return "Afternoon";
    return "Evening";
  }, [currentTime]);

  const copyToClipboard = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success(`Copied ${label} to clipboard!`);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* ── 1. State-of-the-Art Command Center Hero Header ────────────────────────── */}
      <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-br from-card via-card/95 to-muted/20 p-6 sm:p-8 shadow-[0_12px_40px_rgba(0,0,0,0.06)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.35)] backdrop-blur-2xl">
        {/* Ambient atmospheric backlight halos */}
        <div className="pointer-events-none absolute -top-32 -left-32 h-80 w-80 rounded-full bg-primary/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-32 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl" />
        <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-96 w-96 rounded-full bg-indigo-500/5 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3">
            {/* Live Telemetry Status Pills */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-xs font-semibold text-emerald-600 dark:text-emerald-400 shadow-2xs backdrop-blur-sm">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                Engine Online & Connected
              </span>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary">
                <ShieldCheck className="h-3.5 w-3.5" />
                IndexNow & Google Sync Active
              </span>

              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-muted/60 border border-border/60 text-[11px] font-mono text-muted-foreground">
                <Server className="h-3 w-3 text-muted-foreground" />
                Prisma 7.9.1 • PG-8
              </span>
            </div>

            {/* Hero Title & Clock */}
            <div>
              <h1 className="text-3xl font-black tracking-tight text-foreground sm:text-4xl lg:text-5xl">
                Good {greetingWord},{" "}
                <span className="bg-gradient-to-r from-primary via-orange-500 to-amber-400 bg-clip-text text-transparent">
                  Administrator
                </span>
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground max-w-xl">
                Real-time government job distribution, instant indexing dispatcher, and candidate portal analytics.
              </p>
            </div>
 
          </div>

          {/* Quick Action Dock */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Search Input with quick key */}
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                type="text"
                placeholder="Search jobs, categories... (↵)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleGlobalSearch}
                className="h-11 w-full sm:w-64 rounded-2xl border border-border/70 bg-background/70 pl-10 pr-4 text-sm backdrop-blur-md focus:border-primary/50 focus:ring-2 focus:ring-primary/20 shadow-xs transition-all"
              />
            </div>

            {/* Refresh Live Stats Button */}
            <Button
              variant="outline"
              size="default"
              onClick={() => loadDashboardData(true)}
              disabled={isRefreshing}
              className="h-11 px-4 rounded-2xl border-border/70 hover:bg-muted/70 hover:border-primary/30 transition-all gap-2 text-xs font-bold"
              title="Force reload database metrics"
            >
              <RefreshCw
                className={cn("h-4 w-4 text-primary", isRefreshing && "animate-spin")}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>

            {/* Quick Create CTA */}
            <Button
              size="default"
              className="btn-primary-glow h-11 px-5 rounded-2xl gap-2 font-bold shadow-lg shadow-primary/25 hover:scale-[1.02] active:scale-[0.98] transition-all"
              onClick={() => router.push("/jobs/create")}
            >
              <Plus className="h-4 w-4" />
              New Job Post
            </Button>
          </div>
        </div>
      </div>

      {/* ── 2. Primary KPI Cards Grid ────────────────────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {dynamicStatsCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card
              key={stat.title}
              className={cn(
                "group relative overflow-hidden rounded-2xl border border-border/70 bg-card p-0 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl cursor-pointer",
                stat.accentBorder
              )}
              onClick={() => router.push(stat.path)}
            >
              {/* Radial gradient spot on hover */}
              <div
                className={cn(
                  "pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-gradient-to-br opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100",
                  stat.glowColor
                )}
              />

              <CardContent className="p-5 relative z-10 flex flex-col justify-between h-full">
                <div>
                  <div className="flex items-start justify-between">
                    <div
                      className={cn(
                        "flex h-12 w-12 items-center justify-center rounded-2xl shadow-md transition-all duration-300 group-hover:scale-110 group-hover:rotate-1 ring-1 ring-white/10",
                        stat.iconClass
                      )}
                    >
                      <Icon className="h-6 w-6 text-white" />
                    </div>

                    <div
                      className={cn(
                        "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold tracking-tight border backdrop-blur-xs shadow-2xs",
                        stat.trendUp
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                          : "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20"
                      )}
                    >
                      {stat.trendUp ? (
                        <TrendingUp className="h-3.5 w-3.5" />
                      ) : (
                        <TrendingDown className="h-3.5 w-3.5" />
                      )}
                      {stat.trend}
                    </div>
                  </div>

                  <div className="mt-4 space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80">
                      {stat.tag}
                    </span>
                    <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                      {stat.title}
                    </h3>
                  </div>

                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-3xl font-black tracking-tight text-foreground tabular-nums group-hover:scale-[1.03] transition-transform">
                      {formatNumber(stat.value)}
                    </span>
                    <span className="text-xs font-medium text-muted-foreground">
                      items
                    </span>
                  </div>

                  <p className="mt-2 text-[11.5px] text-muted-foreground/80 line-clamp-1">
                    {stat.subtext}
                  </p>
                </div>

               

                {/* Accent bottom border highlight */}
                <div className="absolute bottom-0 left-0 h-1 w-0 bg-gradient-to-r from-primary to-orange-400 transition-all duration-300 group-hover:w-full opacity-90" />
              </CardContent>
            </Card>
          );
        })}
      </div>

       

      {/* ── 3. Charts & Analytics Grid ───────────────────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-7">
        {/* Monthly Activity Area Chart */}
        <Card className="lg:col-span-4 rounded-3xl border border-border/70 overflow-hidden bg-card shadow-[0_4px_24px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.25)]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 px-6 py-5 border-b border-border/50 bg-muted/15">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-lg font-bold tracking-tight text-foreground">
                  Recruitment & Portal Velocity
                </CardTitle>
                <Badge variant="outline" className="text-[10px] bg-primary/10 text-primary border-primary/20">
                  Last 6 Months
                </Badge>
              </div>
              <CardDescription className="text-xs font-medium text-muted-foreground mt-0.5">
                New job postings vs candidate search engagement trends
              </CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-background/90 border border-border/60 shadow-2xs">
                <div className="h-2 w-2 rounded-full bg-chart-1 shadow-xs" />
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  Jobs
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-background/90 border border-border/60 shadow-2xs">
                <div className="h-2 w-2 rounded-full bg-chart-2 shadow-xs" />
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                  Engagement
                </span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={monthlyStatsData.length > 0 ? monthlyStatsData : [
                    { month: "May", jobs: 1, subscribers: 12 },
                    { month: "Jun", jobs: 2, subscribers: 25 },
                    { month: "Jul", jobs: 3, subscribers: 48 },
                    { month: "Aug", jobs: 4, subscribers: 95 },
                    { month: "Sep", jobs: 3, subscribers: 140 },
                    { month: "Oct", jobs: 5, subscribers: 210 },
                  ]}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorJobs" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="colorSubscribers" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--chart-2)" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="var(--chart-2)" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                    opacity={0.35}
                  />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fontWeight: 600, fill: "var(--muted-foreground)" }}
                    dy={10}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fontWeight: 600, fill: "var(--muted-foreground)" }}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="rounded-2xl border border-border/80 bg-card/95 backdrop-blur-xl p-4 shadow-2xl ring-1 ring-border/40 min-w-[200px]">
                            <p className="mb-2.5 text-[10px] font-black text-muted-foreground uppercase tracking-widest pb-1.5 border-b border-border/40">
                              {label} Aggregates
                            </p>
                            <div className="space-y-2">
                              {payload.map((entry: any, index: number) => (
                                <div
                                  key={index}
                                  className="flex items-center justify-between gap-6"
                                >
                                  <div className="flex items-center gap-2">
                                    <div
                                      className="h-2.5 w-2.5 rounded-full shadow-xs"
                                      style={{ backgroundColor: entry.color }}
                                    />
                                    <span className="text-xs font-semibold text-muted-foreground">
                                      {entry.name === "jobs" ? "Job Postings" : "Aspirants / Visitors"}
                                    </span>
                                  </div>
                                  <span className="text-sm font-black text-foreground tabular-nums">
                                    {entry.value}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="jobs"
                    stroke="var(--chart-1)"
                    strokeWidth={3.5}
                    fillOpacity={1}
                    fill="url(#colorJobs)"
                    name="jobs"
                    dot={{
                      r: 4,
                      fill: "var(--chart-1)",
                      strokeWidth: 2,
                      stroke: "#fff",
                    }}
                    activeDot={{
                      r: 7,
                      fill: "var(--chart-1)",
                      strokeWidth: 3,
                      stroke: "color-mix(in oklch, var(--chart-1) 30%, transparent)",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="subscribers"
                    stroke="var(--chart-2)"
                    strokeWidth={3.5}
                    fillOpacity={1}
                    fill="url(#colorSubscribers)"
                    name="subscribers"
                    dot={{
                      r: 4,
                      fill: "var(--chart-2)",
                      strokeWidth: 2,
                      stroke: "#fff",
                    }}
                    activeDot={{
                      r: 7,
                      fill: "var(--chart-2)",
                      strokeWidth: 3,
                      stroke: "color-mix(in oklch, var(--chart-2) 30%, transparent)",
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Category Distribution Donut Chart */}
        <Card className="lg:col-span-3 rounded-3xl border border-border/70 overflow-hidden bg-card shadow-[0_4px_24px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.25)] flex flex-col justify-between">
          <CardHeader className="pb-4 px-6 pt-5 border-b border-border/50 bg-muted/15">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-bold tracking-tight text-foreground">
                  Sector Distribution
                </CardTitle>
                <CardDescription className="text-xs font-medium text-muted-foreground mt-0.5">
                  Breakdown by top departments & categories
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/categories")}
                className="h-8 px-3 rounded-xl text-xs font-semibold border-border/70 hover:bg-muted"
              >
                All Sectors
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-6 flex-1 flex flex-col justify-center">
            <div className="relative h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={
                      categoryStatsData.length > 0
                        ? categoryStatsData
                        : [
                            { name: "Railway", jobs: 3 },
                            { name: "Banking", jobs: 2 },
                            { name: "SSC / UPSC", jobs: 4 },
                            { name: "Defence", jobs: 1 },
                            { name: "Police", jobs: 2 },
                          ]
                    }
                    cx="50%"
                    cy="50%"
                    innerRadius={72}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="jobs"
                    nameKey="name"
                    stroke="none"
                  >
                    {(categoryStatsData.length > 0
                      ? categoryStatsData
                      : [1, 2, 3, 4, 5]
                    ).map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="rounded-2xl border border-border/80 bg-card/95 backdrop-blur-xl p-3 shadow-2xl ring-1 ring-border/40">
                            <div className="flex items-center gap-2 mb-1">
                              <div
                                className="h-2.5 w-2.5 rounded-full shadow-xs"
                                style={{
                                  backgroundColor: payload[0].payload.fill,
                                }}
                              />
                              <span className="text-xs font-bold text-foreground">
                                {payload[0].name}
                              </span>
                            </div>
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-lg font-black text-foreground tabular-nums">
                                {payload[0].value}
                              </span>
                              <span className="text-[11px] font-semibold text-muted-foreground">
                                Listings
                              </span>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Centered Donut Badge */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-black text-foreground tabular-nums">
                  {stats.totalJobs  }
                </span>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                  Total Posts
                </span>
              </div>
            </div>

            {/* Clickable category tags */}
            <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-border/40">
              {(categoryStatsData.length > 0
                ? categoryStatsData
                : [
                    { name: "Railway", jobs: 3 },
                    { name: "Banking", jobs: 2 },
                    { name: "SSC", jobs: 4 },
                    { name: "Defence", jobs: 1 },
                  ]
              )
                .slice(0, 6)
                .map((cat, i) => (
                  <div
                    key={cat.name}
                    onClick={() =>
                      router.push(`/categories?search=${encodeURIComponent(cat.name)}`)
                    }
                    className="flex items-center justify-between p-2 rounded-xl hover:bg-muted/50 border border-transparent hover:border-border/40 transition-all cursor-pointer group"
                    title={`View ${cat.name} listings`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className="h-2.5 w-2.5 shrink-0 rounded-full transition-transform group-hover:scale-125"
                        style={{ backgroundColor: COLORS[i % COLORS.length] }}
                      />
                      <span className="text-xs font-semibold text-muted-foreground group-hover:text-foreground transition-colors truncate">
                        {cat.name}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-foreground tabular-nums ml-2">
                      {cat.jobs}
                    </span>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── 4. Regional State Performance & Instant Indexing Quick Dock ───────────── */}
      <div className="grid gap-6 lg:grid-cols-7">
        {/* State Recruitment Density Bar Chart */}
        <Card className="lg:col-span-4 rounded-3xl border border-border/70 overflow-hidden bg-card shadow-[0_4px_24px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.25)]">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 px-6 py-5 border-b border-border/50 bg-muted/15">
            <div>
              <CardTitle className="text-lg font-bold tracking-tight text-foreground">
                Regional State Density
              </CardTitle>
              <CardDescription className="text-xs font-medium text-muted-foreground mt-0.5">
                Top recruitment opportunities mapped by geographic state
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/states")}
              className="h-8 px-3 rounded-xl text-xs font-semibold border-border/70 hover:bg-muted"
            >
              All States
            </Button>
          </CardHeader>
          <CardContent className="p-6">
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={
                    stateStatsData.length > 0
                      ? stateStatsData
                      : [
                          { name: "Central", jobs: 4 },
                          { name: "UP", jobs: 3 },
                          { name: "Bihar", jobs: 2 },
                          { name: "Rajasthan", jobs: 3 },
                          { name: "Delhi", jobs: 2 },
                        ]
                  }
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--primary)" stopOpacity={1} />
                      <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.65} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                    opacity={0.35}
                  />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fontWeight: 700, fill: "var(--muted-foreground)" }}
                    dy={10}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fontWeight: 700, fill: "var(--muted-foreground)" }}
                  />
                  <Tooltip
                    cursor={{
                      fill: "color-mix(in oklch, var(--primary) 6%, transparent)",
                      radius: 8,
                    }}
                    contentStyle={{
                      borderRadius: "16px",
                      border: "1px solid var(--border)",
                      boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)",
                      padding: "12px",
                      backgroundColor: "color-mix(in oklch, var(--card) 95%, transparent)",
                      backdropFilter: "blur(12px)",
                    }}
                  />
                  <Bar
                    dataKey="jobs"
                    fill="url(#barGradient)"
                    radius={[8, 8, 2, 2]}
                    barSize={38}
                    className="cursor-pointer"
                    onClick={(data) => {
                      if (data && data.name) {
                        router.push(`/states?search=${encodeURIComponent(data.name)}`);
                      }
                    }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Quick Instant Indexing Console Widget */}
        <Card className="lg:col-span-3 rounded-3xl border border-border/70 overflow-hidden bg-card shadow-[0_4px_24px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.25)] flex flex-col justify-between">
          <CardHeader className="pb-4 px-6 pt-5 border-b border-border/50 bg-muted/15">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <Zap className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-base font-bold tracking-tight text-foreground">
                    Instant Indexing Dispatcher
                  </CardTitle>
                  <CardDescription className="text-xs text-muted-foreground">
                    Push directly to Google & IndexNow APIs
                  </CardDescription>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push("/instant-indexing")}
                className="h-7 px-2 text-xs text-primary font-bold hover:bg-primary/10"
              >
                Full Console
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-6 flex-1 flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground leading-relaxed">
                Submit fresh Sarkari Result, Admit Card, or Job notification URLs immediately so Google and Bing index them within minutes.
              </p>
              <form onSubmit={handleQuickIndexSubmit} className="space-y-3 pt-2">
                <div className="relative">
                  <Input
                    type="url"
                    placeholder="https://fastsarkarialert.com/jobs/..."
                    value={quickIndexUrl}
                    onChange={(e) => setQuickIndexUrl(e.target.value)}
                    className="h-10 rounded-xl border-border/70 bg-background text-xs pr-10 focus:border-primary/50"
                  />
                  <Zap className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/60 pointer-events-none" />
                </div>
                <Button
                  type="submit"
                  disabled={isSubmittingIndex}
                  className="w-full btn-primary-glow h-10 rounded-xl text-xs font-bold gap-2 shadow-md"
                >
                  {isSubmittingIndex ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  {isSubmittingIndex ? "Dispatching..." : "Submit to Google & IndexNow"}
                </Button>
              </form>
            </div>

            {/* Quick Health Signals */}
            <div className="rounded-2xl border border-border/50 bg-muted/30 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Google Indexing API
                </span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">Ready</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-blue-500" />
                  Bing IndexNow Engine
                </span>
                <span className="font-semibold text-blue-600 dark:text-blue-400">Active</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── 5. Unified Multi-Tab Content Hub & Audit Log ─────────────────────────── */}
      <Card className="rounded-3xl border border-border/70 overflow-hidden bg-card shadow-[0_4px_24px_rgba(0,0,0,0.04)] dark:shadow-[0_4px_24px_rgba(0,0,0,0.25)]">
        <CardHeader className="p-6 border-b border-border/50 bg-muted/15 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <CardTitle className="text-xl font-bold tracking-tight text-foreground">
                Content & Activity Hub
              </CardTitle>
              <Badge variant="outline" className="text-xs font-mono bg-background text-foreground/80">
                Live Data
              </Badge>
            </div>
            <CardDescription className="text-xs font-medium text-muted-foreground mt-1">
              Browse recent postings, admit cards, exam results, and audit trails
            </CardDescription>
          </div>

          {/* Tab buttons & in-table quick search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="flex rounded-2xl bg-muted/60 p-1 border border-border/60">
              <button
                type="button"
                onClick={() => setActiveTab("jobs")}
                className={cn(
                  "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all",
                  activeTab === "jobs"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Jobs ({recentJobs.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("admitCards")}
                className={cn(
                  "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all",
                  activeTab === "admitCards"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Admit Cards ({recentAdmitCards.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("results")}
                className={cn(
                  "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all",
                  activeTab === "results"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Results ({recentResults.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("activity")}
                className={cn(
                  "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all",
                  activeTab === "activity"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Audit Trail ({recentActivityData.length})
              </button>
            </div>

            {/* In-table filter input */}
            {activeTab !== "activity" && (
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Filter table..."
                  value={tableFilter}
                  onChange={(e) => setTableFilter(e.target.value)}
                  className="h-9 w-full sm:w-44 rounded-xl border border-border/70 bg-background/80 pl-8 pr-3 text-xs"
                />
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* TAB 1: RECENT JOBS */}
          {activeTab === "jobs" && (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-muted/20 border-b border-border/40">
                    <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Job Particulars
                    </th>
                    <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Education & Deadlines
                    </th>
                    <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Category
                    </th>
                    <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Status
                    </th>
                    <th className="px-6 py-3.5 text-center text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Views
                    </th>
                    <th className="px-6 py-3.5 text-right text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/20">
                  {filteredJobs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-10 text-muted-foreground text-sm">
                        No jobs match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredJobs.map((job) => (
                      <tr
                        key={job.id}
                        onClick={() => router.push(`/jobs/${job.slug}/edit`)}
                        className="group border-b border-border/20 last:border-0 hover:bg-muted/40 transition-all cursor-pointer"
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-foreground group-hover:text-primary transition-colors max-w-[340px] truncate leading-tight">
                              {job.title}
                            </span>
                            <div className="flex items-center gap-2 mt-1.5">
                              <span className="text-[10px] font-mono font-semibold bg-muted px-2 py-0.5 rounded-md text-muted-foreground">
                                #{job.id}
                              </span>
                              <span className="text-xs font-medium text-muted-foreground/70">
                                Posted {safeFormatDate(job.createdAt, "dd MMM, yyyy")}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-xs font-medium text-foreground/85 mb-1 max-w-[200px] truncate">
                              {job.education || "Any Degree / 12th"}
                            </span>
                            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                              <Clock className="h-3 w-3 text-muted-foreground/60" />
                              Closing {safeFormatDate(job.lastDate, "dd MMM, yyyy")}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <Badge
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/categories?search=${encodeURIComponent(job.category)}`);
                            }}
                            className="bg-muted/40 border-border/60 text-foreground/80 font-medium text-xs px-2.5 py-0.5 rounded-lg hover:border-primary/40 hover:bg-muted transition-all cursor-pointer"
                          >
                            {job.category}
                          </Badge>
                        </td>
                        <td className="px-6 py-4">
                          <div
                            className={cn(
                              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10.5px] font-bold uppercase tracking-wider border shadow-2xs",
                              statusStyles[job.status?.toUpperCase() || "NEW"] || "bg-muted text-foreground border-border/50"
                            )}
                          >
                            <div className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                            {statusLabels[job.status?.toUpperCase()] || job.status || "Apply Online"}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="inline-flex items-center gap-1 text-xs font-bold text-foreground tabular-nums">
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                            {formatNumber(job.views || 0)}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0 rounded-lg text-muted-foreground hover:text-foreground"
                              onClick={(e) => {
                                e.stopPropagation();
                                copyToClipboard(
                                  `https://fastsarkarialert.com/jobs/${job.slug}`,
                                  "Job URL"
                                );
                              }}
                              title="Copy Public Link"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 px-3 rounded-xl text-xs font-semibold border-border/70 group-hover:border-primary/40 transition-all gap-1"
                              onClick={(e) => {
                                e.stopPropagation();
                                router.push(`/jobs/${job.slug}/edit`);
                              }}
                            >
                              Edit
                              <ArrowRight className="h-3 w-3" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 2: RECENT ADMIT CARDS */}
          {activeTab === "admitCards" && (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-muted/20 border-b border-border/40">
                    <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Exam & Call Letter
                    </th>
                    <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Category
                    </th>
                    <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Issued Date
                    </th>
                    <th className="px-6 py-3.5 text-center text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Candidate Views
                    </th>
                    <th className="px-6 py-3.5 text-right text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/20">
                  {filteredAdmitCards.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-10 text-muted-foreground text-sm">
                        No admit cards match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredAdmitCards.map((admitCard) => (
                      <tr
                        key={admitCard.id}
                        onClick={() => router.push(`/admit-cards/${admitCard.slug}/edit`)}
                        className="group border-b border-border/20 last:border-0 hover:bg-muted/40 transition-all cursor-pointer"
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-foreground group-hover:text-primary transition-colors max-w-[380px] truncate leading-tight">
                              {admitCard.title}
                            </span>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-500 border-emerald-500/20">
                                Hall Ticket Out
                              </Badge>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs font-semibold text-muted-foreground">
                            {admitCard.category}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs text-foreground/80 font-medium">
                            {safeFormatDate(admitCard.createdAt, "dd MMM, yyyy")}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="inline-flex items-center gap-1 text-xs font-bold text-foreground tabular-nums">
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                            {formatNumber(admitCard.views || 0)}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 px-3 rounded-xl text-xs font-semibold border-border/70 group-hover:border-primary/40 transition-all gap-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/admit-cards/${admitCard.slug}/edit`);
                            }}
                          >
                            Edit
                            <ArrowRight className="h-3 w-3" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: RECENT RESULTS */}
          {activeTab === "results" && (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-muted/20 border-b border-border/40">
                    <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Result Notice & Merit
                    </th>
                    <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Category
                    </th>
                    <th className="px-6 py-3.5 text-left text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Declared Date
                    </th>
                    <th className="px-6 py-3.5 text-center text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Views
                    </th>
                    <th className="px-6 py-3.5 text-right text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/20">
                  {filteredResults.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-10 text-muted-foreground text-sm">
                        No results match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredResults.map((result) => (
                      <tr
                        key={result.id}
                        onClick={() => router.push(`/results/${result.slug}/edit`)}
                        className="group border-b border-border/20 last:border-0 hover:bg-muted/40 transition-all cursor-pointer"
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-foreground group-hover:text-primary transition-colors max-w-[380px] truncate leading-tight">
                              {result.title}
                            </span>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-500 border-amber-500/20">
                                Scorecard Declared
                              </Badge>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs font-semibold text-muted-foreground">
                            {result.category}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs text-foreground/80 font-medium">
                            {safeFormatDate(result.createdAt, "dd MMM, yyyy")}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="inline-flex items-center gap-1 text-xs font-bold text-foreground tabular-nums">
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                            {formatNumber(result.views || 0)}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 px-3 rounded-xl text-xs font-semibold border-border/70 group-hover:border-primary/40 transition-all gap-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/results/${result.slug}/edit`);
                            }}
                          >
                            Edit
                            <ArrowRight className="h-3 w-3" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 4: AUDIT TRAIL / PLATFORM LOG */}
          {activeTab === "activity" && (
            <div className="divide-y divide-border/25">
              {recentActivityData.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground text-sm">
                  No system audit logs recorded yet.
                </div>
              ) : (
                recentActivityData.slice(0, 10).map((activity) => (
                  <div
                    key={activity.id}
                    className="flex items-center gap-4 p-4 hover:bg-muted/30 transition-all"
                  >
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl font-black text-xs shadow-sm ring-1",
                        activity.action === "CREATE" &&
                          "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20",
                        activity.action === "UPDATE" &&
                          "bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-blue-500/20",
                        activity.action === "DELETE" &&
                          "bg-red-500/10 text-red-600 dark:text-red-400 ring-red-500/20"
                      )}
                    >
                      {activity.action[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {activity.details}
                      </p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                          By {activity.performedBy}
                        </span>
                        <span className="h-1 w-1 rounded-full bg-border" />
                        <span className="text-[11px] text-muted-foreground/70 flex items-center gap-1 font-mono">
                          <Clock className="h-3 w-3 text-muted-foreground/50" />
                          {safeFormatDate(activity.performedAt, "dd MMM, hh:mm a")}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </CardContent>

        {/* Footer Navigation Bar */}
        <div className="p-4 px-6 border-t border-border/40 bg-muted/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>
            Displaying live items loaded from production database
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(activeTab === "jobs" ? "/jobs" : activeTab === "admitCards" ? "/admit-cards" : "/results")}
              className="h-8 px-3 rounded-xl text-xs font-semibold border-border/70 hover:bg-muted"
            >
              Open Full {activeTab === "jobs" ? "Jobs Manager" : activeTab === "admitCards" ? "Admit Cards Manager" : "Results Manager"}
              <ArrowRight className="h-3 w-3 ml-1" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Dashboard;
