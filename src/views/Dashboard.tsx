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
  Cloud,
  BarChart3,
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
import { statusColors, statusLabels } from "@/data/constants";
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
  const [cfAnalytics, setCfAnalytics] = useState<{
    configured: boolean;
    pageViews: number;
    visits: number;
    todayRequests: number;
    freeLimit: number;
    portalViews: number;
  } | null>(null);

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
      const cfUrl = forcePurge ? "/api/cloudflare-analytics?range=7d&refresh=1" : "/api/cloudflare-analytics?range=7d";
      const [statsRes, jobsRes, admitCardsRes, resultsRes, cfRes] = await Promise.all([
        fetch(statsUrl),
        fetch("/api/jobs"),
        fetch("/api/admit-cards"),
        fetch("/api/results"),
        fetch(cfUrl).catch(() => null),
      ]);

      if (cfRes && cfRes.ok) {
        const cfData = await cfRes.json().catch(() => null);
        if (cfData) {
          setCfAnalytics({
            configured: Boolean(cfData.configured),
            pageViews: cfData.rum?.totalPageViews ?? 0,
            visits: cfData.rum?.totalVisits ?? 0,
            todayRequests: cfData.workers?.today?.totalRequests ?? 0,
            freeLimit: cfData.workers?.today?.freeDailyLimit ?? 100000,
            portalViews: cfData.portal?.totalViews ?? 0,
          });
        }
      }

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
      title: "Job posts",
      value: stats.totalJobs,
      icon: Briefcase,
      trend: "+14.2%",
      trendUp: true,
      subtext: "Active government recruitments",
      iconClass: "stat-icon-blue",
      path: "/jobs",
      createPath: "/jobs/create",
    },
    {
      title: "Admit cards",
      value: stats.totalAdmitCards,
      icon: FileCheck,
      trend: "+8.6%",
      trendUp: true,
      subtext: "Hall tickets & call letters issued",
      iconClass: "stat-icon-green",
      path: "/admit-cards",
      createPath: "/admit-cards/create",
    },
    {
      title: "Results",
      value: stats.totalResults,
      icon: Award,
      trend: "+19.0%",
      trendUp: true,
      subtext: "Merit lists & scorecards out",
      iconClass: "stat-icon-amber",
      path: "/results",
      createPath: "/results/create",
    },
    {
      title: "Syllabus",
      value: stats.totalSyllabus,
      icon: BookOpen,
      trend: "+6.4%",
      trendUp: true,
      subtext: "Curriculum & exam patterns",
      iconClass: "stat-icon-violet",
      path: "/syllabus",
      createPath: "/syllabus/create",
    },
    {
      title: "Answer keys",
      value: stats.totalAnswerKeys,
      icon: KeyRound,
      trend: "−2.1% vs last month",
      trendUp: false,
      subtext: "Objection & solution windows",
      iconClass: "stat-icon-rose",
      path: "/answer-keys",
      createPath: "/answer-keys/create",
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
    <div className="space-y-6 pb-12">
      {/* ── 1. Command Center Header ───────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3">
            {/* Status signals */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/8 border border-emerald-500/20 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                </span>
                Engine online
              </span>

              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted border border-border text-xs font-medium text-muted-foreground">
                <ShieldCheck className="h-3.5 w-3.5" />
                IndexNow & Google sync
              </span>

              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted border border-border text-xs font-mono text-muted-foreground">
                <Server className="h-3 w-3" />
                Prisma 7.10.1 · PG-8
              </span>
            </div>

            {/* Page title */}
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {greetingWord === "Morning" ? "Morning" : greetingWord === "Afternoon" ? "Afternoon" : "Evening"} overview
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Government recruitment portal · live database metrics
              </p>
            </div>
          </div>

          {/* Quick actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-56 lg:w-60">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                type="text"
                placeholder="Search jobs, categories…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleGlobalSearch}
                className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm transition-colors focus:border-primary/50 focus:ring-1 focus:ring-primary/20"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="default"
                onClick={() => loadDashboardData(true)}
                disabled={isRefreshing}
                className="h-9 px-3 rounded-lg border-border text-sm font-medium gap-1.5 transition-colors"
                title="Reload metrics"
              >
                <RefreshCw className={cn("h-4 w-4 text-muted-foreground", isRefreshing && "animate-spin")} />
                Refresh
              </Button>

              <Button
                size="default"
                className="h-9 px-4 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5 font-medium text-sm whitespace-nowrap transition-colors"
                onClick={() => router.push("/jobs/create")}
              >
                <Plus className="h-4 w-4 shrink-0" />
                New job post
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* ── 2. KPI Stats Grid ────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 min-[480px]:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
        {dynamicStatsCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card
              key={stat.title}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card cursor-pointer transition-colors duration-150 hover:border-primary/30"
              onClick={() => router.push(stat.path)}
            >
              <CardContent className="p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between">
                  <div
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-xl transition-colors duration-150",
                      stat.iconClass
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <div
                    className={cn(
                      "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border",
                      stat.trendUp
                        ? "bg-emerald-500/8 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                        : "bg-red-500/8 text-red-700 dark:text-red-400 border-red-500/20"
                    )}
                  >
                    {stat.trendUp ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )}
                    {stat.trend}
                  </div>
                </div>

                <div>
                  <span className="text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                    {formatNumber(stat.value)}
                  </span>
                  <p className="mt-1 text-sm font-medium text-foreground">{stat.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">{stat.subtext}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* ── Cloudflare Web & Worker Analytics Strip ─────────────────────────────── */}
      <Card className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="p-4 sm:px-6 sm:py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  Cloudflare Web &amp; Workers Analytics
                </h2>
                <Badge
                  variant="outline"
                  className={cn(
                    "text-[10px] font-medium",
                    cfAnalytics?.configured
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                      : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25"
                  )}
                >
                  {cfAnalytics?.configured ? "Live · 7d" : "Setup Token"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {cfAnalytics?.configured
                  ? "Live frontend pageviews, unique visits & Workers free-tier daily quota"
                  : "Connect CLOUDFLARE_API_TOKEN to view live Cloudflare traffic graphs"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5 items-center">
            <div>
              <div className="text-[11px] text-muted-foreground">Pageviews (7d)</div>
              <div className="text-base font-semibold tabular-nums text-foreground">
                {formatNumber(cfAnalytics?.pageViews ?? 0)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-muted-foreground">Visits (7d)</div>
              <div className="text-base font-semibold tabular-nums text-foreground">
                {formatNumber(cfAnalytics?.visits ?? 0)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-muted-foreground">Today&apos;s Quota</div>
              <div className="text-base font-semibold tabular-nums text-foreground">
                {formatNumber(cfAnalytics?.todayRequests ?? 0)}
                <span className="text-[11px] font-normal text-muted-foreground">
                  {" "}
                  / 100k
                </span>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/analytics")}
              className="h-9 px-3 rounded-lg border-border text-xs font-medium gap-1.5"
            >
              <BarChart3 className="h-3.5 w-3.5 text-primary" />
              Full Analytics
            </Button>
          </div>
        </div>
      </Card>

      {/* ── 3. Charts & Analytics Grid ───────────────────────────────────────────── */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-7">
        {/* Monthly Activity Area Chart */}
        <Card className="lg:col-span-4 rounded-2xl border border-border overflow-hidden bg-card min-w-0">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between space-y-0 p-4 sm:px-6 sm:py-5 border-b border-border gap-3">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-base font-semibold text-foreground">
                  Recruitment & portal activity
                </CardTitle>
                <span className="text-xs text-muted-foreground font-medium">Last 6 months</span>
              </div>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                New job postings vs candidate search engagement
              </CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-full bg-chart-1" />
                <span className="text-xs text-muted-foreground">Jobs</span>
              </div>
              <div className="inline-flex items-center gap-1.5">
                <div className="h-2 w-2 rounded-full bg-chart-2" />
                <span className="text-xs text-muted-foreground">Engagement</span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-3 sm:p-6 min-w-0">
            <div className="h-[260px] sm:h-[320px] w-full min-w-0">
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
                          <div className="rounded-xl border border-border bg-popover p-3 shadow-lg min-w-[180px]">
                            <p className="mb-2 text-xs font-medium text-muted-foreground pb-1.5 border-b border-border">
                              {label}
                            </p>
                            <div className="space-y-1.5">
                              {payload.map((entry: any, index: number) => (
                                <div
                                  key={index}
                                  className="flex items-center justify-between gap-4"
                                >
                                  <div className="flex items-center gap-2">
                                    <div
                                      className="h-2 w-2 rounded-full"
                                      style={{ backgroundColor: entry.color }}
                                    />
                                    <span className="text-xs text-muted-foreground">
                                      {entry.name === "jobs" ? "Job postings" : "Engagement"}
                                    </span>
                                  </div>
                                  <span className="text-xs font-semibold text-foreground tabular-nums">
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
        <Card className="lg:col-span-3 rounded-2xl border border-border overflow-hidden bg-card flex flex-col justify-between min-w-0">
          <CardHeader className="p-4 sm:px-6 sm:pt-5 pb-3 border-b border-border">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold text-foreground">
                  Sector distribution
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground mt-0.5">
                  Breakdown by top departments & categories
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push("/categories")}
                className="h-8 px-3 rounded-lg text-xs font-medium border-border"
              >
                All sectors
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-3 sm:p-6 flex-1 flex flex-col justify-center min-w-0">
            <div className="relative h-[200px] sm:h-[240px] w-full min-w-0">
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
                          <div className="rounded-xl border border-border bg-popover p-2.5 shadow-lg">
                            <div className="flex items-center gap-2 mb-1">
                              <div
                                className="h-2 w-2 rounded-full"
                                style={{
                                  backgroundColor: payload[0].payload.fill,
                                }}
                              />
                              <span className="text-xs font-medium text-foreground">
                                {payload[0].name}
                              </span>
                            </div>
                            <div className="flex items-baseline gap-1.5">
                              <span className="text-sm font-semibold text-foreground tabular-nums">
                                {payload[0].value}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                listings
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
                <span className="text-2xl font-semibold text-foreground tabular-nums">
                  {stats.totalJobs}
                </span>
                <span className="text-xs text-muted-foreground mt-0.5">
                  Total posts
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
                    className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50 border border-transparent hover:border-border transition-colors cursor-pointer group"
                    title={`View ${cat.name} listings`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: COLORS[i % COLORS.length] }}
                      />
                      <span className="text-xs text-muted-foreground group-hover:text-foreground transition-colors truncate">
                        {cat.name}
                      </span>
                    </div>
                    <span className="text-xs font-medium text-foreground tabular-nums ml-2">
                      {cat.jobs}
                    </span>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── 4. Regional State Performance & Instant Indexing Quick Dock ───────────── */}
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-7">
        {/* State Recruitment Density Bar Chart */}
        <Card className="lg:col-span-4 rounded-2xl border border-border overflow-hidden bg-card min-w-0">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between space-y-0 p-4 sm:px-6 sm:py-5 border-b border-border gap-3">
            <div>
              <CardTitle className="text-base font-semibold text-foreground">
                Regional state density
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Top recruitment opportunities by state
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/states")}
              className="h-8 px-3 rounded-lg text-xs font-medium border-border self-start sm:self-auto"
            >
              All states
            </Button>
          </CardHeader>
          <CardContent className="p-3 sm:p-6 min-w-0">
            <div className="h-[240px] sm:h-[280px] w-full min-w-0">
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
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                    opacity={0.4}
                  />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fontWeight: 500, fill: "var(--muted-foreground)" }}
                    dy={8}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fontWeight: 400, fill: "var(--muted-foreground)" }}
                  />
                  <Tooltip
                    cursor={{ fill: "color-mix(in oklch, var(--muted) 60%, transparent)", radius: 6 }}
                    contentStyle={{
                      borderRadius: "10px",
                      border: "1px solid var(--border)",
                      boxShadow: "0 4px 16px rgba(0,0,0,0.08)",
                      padding: "10px 12px",
                      backgroundColor: "var(--card)",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="jobs"
                    fill="var(--primary)"
                    radius={[6, 6, 2, 2]}
                    barSize={32}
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
        <Card className="lg:col-span-3 rounded-2xl border border-border overflow-hidden bg-card flex flex-col justify-between min-w-0">
          <CardHeader className="p-4 sm:px-6 sm:pt-5 pb-3 border-b border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <Zap className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-base font-semibold text-foreground">
                    Instant indexing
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
                className="h-7 px-2 text-xs text-primary font-medium hover:bg-primary/8"
              >
                Full console
              </Button>
            </div>
          </CardHeader>

          <CardContent className="p-4 sm:p-6 flex-1 flex flex-col justify-between space-y-4 min-w-0">
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground leading-relaxed">
                Submit fresh Sarkari Result, Admit Card, or Job notification URLs so Google and Bing index them within minutes.
              </p>
              <form onSubmit={handleQuickIndexSubmit} className="space-y-3 pt-2">
                <div className="relative">
                  <Input
                    type="url"
                    placeholder="https://fastsarkarialert.com/jobs/…"
                    value={quickIndexUrl}
                    onChange={(e) => setQuickIndexUrl(e.target.value)}
                    className="h-9 rounded-lg border-border bg-background text-xs pr-10"
                  />
                  <Zap className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary/50 pointer-events-none" />
                </div>
                <Button
                  type="submit"
                  disabled={isSubmittingIndex}
                  className="w-full h-9 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium gap-2 transition-colors"
                >
                  {isSubmittingIndex ? (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  {isSubmittingIndex ? "Dispatching…" : "Submit to Google & IndexNow"}
                </Button>
              </form>
            </div>

            {/* Quick Health Signals */}
            <div className="rounded-xl border border-border bg-muted/20 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  Google Indexing API
                </span>
                <span className="font-medium text-emerald-600 dark:text-emerald-400">Ready</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-blue-500" />
                  Bing IndexNow engine
                </span>
                <span className="font-medium text-blue-600 dark:text-blue-400">Active</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── 5. Unified Multi-Tab Content Hub & Audit Log ─────────────────────────── */}
      <Card className="rounded-2xl border border-border overflow-hidden bg-card min-w-0">
        <CardHeader className="p-4 sm:p-6 border-b border-border flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <CardTitle className="text-base font-semibold text-foreground">
                Content & activity hub
              </CardTitle>
              <span className="text-xs font-mono text-muted-foreground">Live data</span>
            </div>
            <CardDescription className="text-xs text-muted-foreground mt-1">
              Recent postings, admit cards, results and audit trail
            </CardDescription>
          </div>

          {/* Tab buttons & in-table quick search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
            <div className="flex rounded-lg bg-muted/60 p-1 border border-border overflow-x-auto scrollbar-none max-w-full">
              <button
                type="button"
                onClick={() => setActiveTab("jobs")}
                className={cn(
                  "px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0",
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
                  "px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0",
                  activeTab === "admitCards"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Admit cards ({recentAdmitCards.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("results")}
                className={cn(
                  "px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0",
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
                  "px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0",
                  activeTab === "activity"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                Audit trail ({recentActivityData.length})
              </button>
            </div>

            {/* In-table filter input */}
            {activeTab !== "activity" && (
              <div className="relative flex-1 sm:w-44">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Filter table…"
                  value={tableFilter}
                  onChange={(e) => setTableFilter(e.target.value)}
                  className="h-9 w-full rounded-lg border border-border bg-background/80 pl-8 pr-3 text-xs"
                />
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* TAB 1: RECENT JOBS */}
          {activeTab === "jobs" && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead>
                  <tr className="bg-muted/20 border-b border-border/40">
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground">
                      Job particulars
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground">
                      Education & deadline
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground">
                      Status
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-muted-foreground">
                      Views
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground">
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
                        className="group border-b border-border/20 last:border-0 hover:bg-muted/40 transition-colors cursor-pointer"
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors max-w-[340px] truncate leading-tight">
                              {job.title}
                            </span>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-[11px] font-mono bg-muted px-1.5 py-0.5 rounded text-muted-foreground">
                                #{job.id}
                              </span>
                              <span className="text-xs text-muted-foreground">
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
                              "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-medium border",
                              statusColors[job.status?.toUpperCase() || "NEW"] || statusColors[job.status || ""] || statusStyles[job.status?.toUpperCase() || "NEW"] || "bg-muted text-foreground border-border/50"
                            )}
                          >
                            <div className="h-1.5 w-1.5 rounded-full bg-current" />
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
                              title="Copy public link"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 px-2.5 rounded-lg text-xs font-medium border-border hover:bg-muted transition-colors gap-1"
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
              <table className="w-full min-w-[700px]">
                <thead>
                  <tr className="bg-muted/20 border-b border-border/40">
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground">
                      Exam & call letter
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground">
                      Issued date
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-muted-foreground">
                      Candidate views
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground">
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
                        className="group border-b border-border/20 last:border-0 hover:bg-muted/40 transition-colors cursor-pointer"
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors max-w-[380px] truncate leading-tight">
                              {admitCard.title}
                            </span>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" className="text-[11px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                                Hall ticket out
                              </Badge>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs text-muted-foreground">
                            {admitCard.category}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs text-foreground/80">
                            {safeFormatDate(admitCard.createdAt, "dd MMM, yyyy")}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="inline-flex items-center gap-1 text-xs font-medium text-foreground tabular-nums">
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                            {formatNumber(admitCard.views || 0)}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 px-2.5 rounded-lg text-xs font-medium border-border hover:bg-muted transition-colors gap-1"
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
              <table className="w-full min-w-[700px]">
                <thead>
                  <tr className="bg-muted/20 border-b border-border/40">
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground">
                      Result notice & merit
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground">
                      Category
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground">
                      Declared date
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-muted-foreground">
                      Views
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-muted-foreground">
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
                        className="group border-b border-border/20 last:border-0 hover:bg-muted/40 transition-colors cursor-pointer"
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors max-w-[380px] truncate leading-tight">
                              {result.title}
                            </span>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="outline" className="text-[11px] font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20">
                                Scorecard declared
                              </Badge>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs text-muted-foreground">
                            {result.category}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs text-foreground/80">
                            {safeFormatDate(result.createdAt, "dd MMM, yyyy")}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="inline-flex items-center gap-1 text-xs font-medium text-foreground tabular-nums">
                            <Eye className="h-3.5 w-3.5 text-muted-foreground" />
                            {formatNumber(result.views || 0)}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 px-2.5 rounded-lg text-xs font-medium border-border hover:bg-muted transition-colors gap-1"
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
                    className="flex items-center gap-4 p-4 hover:bg-muted/30 transition-colors"
                  >
                    <div
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-medium text-xs border",
                        activity.action === "CREATE" &&
                          "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
                        activity.action === "UPDATE" &&
                          "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
                        activity.action === "DELETE" &&
                          "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20"
                      )}
                    >
                      {activity.action[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {activity.details}
                      </p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs text-muted-foreground">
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
        <div className="p-4 px-6 border-t border-border bg-muted/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>
            Displaying live items loaded from production database
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(activeTab === "jobs" ? "/jobs" : activeTab === "admitCards" ? "/admit-cards" : "/results")}
              className="h-8 px-3 rounded-lg text-xs font-medium border-border hover:bg-muted transition-colors"
            >
              Open full {activeTab === "jobs" ? "jobs manager" : activeTab === "admitCards" ? "admit cards manager" : "results manager"}
              <ArrowRight className="h-3 w-3 ml-1" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Dashboard;
