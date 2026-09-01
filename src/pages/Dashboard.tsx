"use client";

export const dynamic = 'force-static';
export const revalidate = 60;

import { useRouter } from "next/navigation";
import {
  Briefcase,
  FileCheck,
  Award,
  BookOpen,
  KeyRound,
  Users,
  TrendingUp,
  TrendingDown,
  Eye,
  Clock,
  ArrowRight,
  Plus,
  Search,
  Calendar,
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
import { useEffect, useState } from "react";
import { statusLabels } from "@/data/constants";

const COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--primary)",
  "var(--secondary)",
  "var(--muted)",
];

const statusColors: Record<string, string> = {
  NEW: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  OUT: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  PDF: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  DATE: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
  ALERT: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20',
  SOON: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
  STARTED: 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20',
  REVISED: 'bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20',
  ONLINE: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  REOPEN: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
  START: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
  ADMIT: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20',
  RESULT: 'bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-500/20',
  ANSWER_KEY: 'bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20',
  SYLLABUS: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
};

const Dashboard = () => {
  const router = useRouter();
  const [currentTime, setCurrentTime] = useState<Date | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [stats, setStats] = useState({
    totalJobs: 0,
    totalAdmitCards: 0,
    totalResults: 0,
    totalSyllabus: 0,
    totalAnswerKeys: 0,
    totalSubscribers: 0,
  });

  const [recentJobs, setRecentJobs] = useState<any[]>([]);
  const [monthlyStatsData, setMonthlyStatsData] = useState<any[]>([]);
  const [categoryStatsData, setCategoryStatsData] = useState<any[]>([]);
  const [stateStatsData, setStateStatsData] = useState<any[]>([]);
  const [recentActivityData, setRecentActivityData] = useState<any[]>([]);

  useEffect(() => {
    setCurrentTime(new Date());
    const loadStats = async () => {
      try {
        const res = await fetch("/api/stats");
        if (res.ok) {
          const data = await res.json();
          setStats({
            totalJobs: data.totalJobs || 0,
            totalAdmitCards: data.totalAdmitCards || 0,
            totalResults: data.totalResults || 0,
            totalSyllabus: data.totalSyllabus || 0,
            totalAnswerKeys: data.totalAnswerKeys || 0,
            totalSubscribers: data.totalSubscribers || 0,
          });

          if (data.monthlyStats) {
            setMonthlyStatsData(data.monthlyStats.map((item: any) => ({
              month: item.name,
              jobs: item.jobs,
              subscribers: item.users,
            })));
          }

          if (data.categoryStats) {
            setCategoryStatsData(data.categoryStats.map((item: any) => ({
              name: item.name,
              jobs: item.value,
            })));
          }

          if (data.stateStats) {
            setStateStatsData(data.stateStats);
          }

          if (data.recentActivity) {
            setRecentActivityData(data.recentActivity);
          }
        }
      } catch (error) {
        console.error("Failed to load live database stats:", error);
      }
    }
    const loadRecentJobs = async () => {
      try {
        const res = await fetch("/api/jobs");
        if (res.ok) {
          const data = await res.json();
          setRecentJobs(data.slice(0, 5));
        }
      } catch (error) {
        console.error("Failed to load live database recent jobs:", error);
      }
    }
    loadStats();
    loadRecentJobs();
  }, []);

  const dynamicStatsCards = [
    {
      title: "Total Jobs",
      value: stats.totalJobs,
      icon: Briefcase,
      trend: "+12%",
      trendUp: true,
      iconClass: "stat-icon-blue",
      path: "/jobs",
    },
    {
      title: "Admit Cards",
      value: stats.totalAdmitCards,
      icon: FileCheck,
      trend: "+8%",
      trendUp: true,
      iconClass: "stat-icon-green",
      path: "/admit-cards",
    },
    {
      title: "Results",
      value: stats.totalResults,
      icon: Award,
      trend: "+15%",
      trendUp: true,
      iconClass: "stat-icon-amber",
      path: "/results",
    },
    {
      title: "Syllabus",
      value: stats.totalSyllabus,
      icon: BookOpen,
      trend: "+5%",
      trendUp: true,
      iconClass: "stat-icon-violet",
      path: "/syllabus",
    },
    {
      title: "Answer Keys",
      value: stats.totalAnswerKeys,
      icon: KeyRound,
      trend: "-3%",
      trendUp: false,
      iconClass: "stat-icon-rose",
      path: "/answer-keys",
    },
    {
      title: "Subscribers",
      value: stats.totalSubscribers,
      icon: Users,
      trend: "+24%",
      trendUp: true,
      iconClass: "stat-icon-cyan",
      path: "/subscribers",
    },
  ];

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchQuery.trim()) {
      router.push(`/jobs?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const safeFormatDate = (dateStr: any, formatPattern: string, fallback: string = "") => {
    if (!dateStr) return fallback;
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return format(d, formatPattern);
    } catch {
      return dateStr;
    }
  };

  const recentActivity = recentActivityData.slice(0, 6);

  return (
    <div className="space-y-8 pb-10">
      {/* ── Welcome Header ───────────────────────────────── */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground mb-1">
            <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live Dashboard
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Good{" "}
            {!currentTime
              ? "Day"
              : currentTime.getHours() < 12
                ? "Morning"
                : currentTime.getHours() < 17
                  ? "Afternoon"
                  : "Evening"}
            ,{" "}
            <span className="bg-gradient-to-r from-primary via-orange-400 to-amber-300 bg-clip-text text-transparent">
              Admin
            </span>
          </h1>
          <div className="flex items-center gap-2 mt-2 text-muted-foreground">
            <Calendar className="h-4 w-4" />
            <span className="text-sm font-medium">
              {currentTime ? format(currentTime, "EEEE, MMMM do, yyyy") : "Loading date..."}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative hidden lg:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground z-10" />
            <Input
              type="text"
              placeholder="Search anything..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearch}
              className="h-10 w-64 rounded-xl border border-border/60 bg-background/50 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
          <Button
            size="default"
            className="btn-primary-glow h-11 px-6 rounded-xl gap-2 font-bold shadow-lg shadow-primary/20"
            onClick={() => router.push("/jobs/create")}
          >
            <Plus className="h-5 w-5" />
            New Job Post
          </Button>
        </div>
      </div>

      {/* ── Stats Cards Grid ─────────────────────────────── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {dynamicStatsCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card
              key={stat.title}
              className="sch-card group overflow-hidden border-border/40 bg-card transition-all duration-300 hover:translate-y-[-4px] hover:shadow-xl hover:shadow-primary/5 cursor-pointer"
              onClick={() => router.push(stat.path)}
            >
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div
                    className={cn(
                      "flex h-12 w-12 items-center justify-center rounded-2xl shadow-sm transition-transform duration-300 group-hover:scale-110",
                      stat.iconClass,
                    )}
                  >
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                  <div
                    className={cn(
                      "flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-bold tracking-tight",
                      stat.trendUp
                        ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "bg-red-500/10 text-red-600 dark:text-red-400",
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

                <div className="mt-5 space-y-1">
                  <h3 className="text-xs font-medium text-muted-foreground tracking-wide">
                    {stat.title}
                  </h3>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold tracking-tight text-foreground leading-none">
                      {formatNumber(stat.value)}
                    </span>
                    <span className="text-xs font-medium text-muted-foreground">
                      posts
                    </span>
                  </div>
                </div>

                {/* Visual accent */}
                <div className="absolute bottom-0 left-0 h-1 w-0 bg-primary transition-all duration-300 group-hover:w-full opacity-60" />
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts Row 1 */}
      <div className="grid gap-6 lg:grid-cols-7">
        {/* Monthly Activity Chart */}
        <Card className="sch-card lg:col-span-4 border-border/40 overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-6 border-b border-border/40 bg-muted/20">
            <div>
              <CardTitle className="text-lg font-bold text-foreground">
                Engagement Overview
              </CardTitle>
              <CardDescription className="text-sm font-medium">
                Jobs vs Subscribers growth over time
              </CardDescription>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <div className="h-2.5 w-2.5 rounded-full bg-chart-1" />
                <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                  Jobs
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-2.5 w-2.5 rounded-full bg-chart-2" />
                <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                  Users
                </span>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={monthlyStatsData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorJobs" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor="var(--chart-1)"
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="95%"
                        stopColor="var(--chart-1)"
                        stopOpacity={0}
                      />
                    </linearGradient>
                    <linearGradient
                      id="colorSubscribers"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="var(--chart-2)"
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="95%"
                        stopColor="var(--chart-2)"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                    opacity={0.3}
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
                          <div className="rounded-2xl border border-border bg-background/95 backdrop-blur-md p-4 shadow-2xl shadow-black/10 ring-1 ring-black/5">
                            <p className="mb-3 text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                              {label} Report
                            </p>
                            <div className="space-y-2.5">
                              {payload.map((entry: any, index: number) => (
                                <div
                                  key={index}
                                  className="flex items-center justify-between gap-8"
                                >
                                  <div className="flex items-center gap-2.5">
                                    <div
                                      className="h-2.5 w-2.5 rounded-full shadow-sm"
                                      style={{ backgroundColor: entry.color }}
                                    />
                                    <span className="text-xs font-bold text-foreground/80">
                                      {entry.name}
                                    </span>
                                  </div>
                                  <span className="text-sm font-black text-foreground">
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
                    strokeWidth={4}
                    fillOpacity={1}
                    fill="url(#colorJobs)"
                    name="Jobs"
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
                      stroke:
                        "color-mix(in oklch, var(--chart-1) 30%, transparent)",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="subscribers"
                    stroke="var(--chart-2)"
                    strokeWidth={4}
                    fillOpacity={1}
                    fill="url(#colorSubscribers)"
                    name="Subscribers"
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
                      stroke:
                        "color-mix(in oklch, var(--chart-2) 30%, transparent)",
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Category Distribution */}
        <Card className="sch-card lg:col-span-3 border-border/40">
          <CardHeader className="pb-4 border-b border-border/40 bg-muted/20">
            <CardTitle className="text-lg font-bold text-foreground">
              Market Distribution
            </CardTitle>
            <CardDescription className="text-sm font-medium">
              Top performing job categories
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryStatsData}
                    cx="50%"
                    cy="50%"
                    innerRadius={75}
                    outerRadius={105}
                    paddingAngle={6}
                    dataKey="jobs"
                    nameKey="name"
                    stroke="none"
                  >
                    {categoryStatsData.map((_, index) => (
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
                          <div className="rounded-2xl border border-border bg-background/95 backdrop-blur-md p-4 shadow-2xl shadow-black/10">
                            <div className="flex items-center gap-2.5 mb-1">
                              <div
                                className="h-2.5 w-2.5 rounded-full"
                                style={{
                                  backgroundColor: payload[0].payload.fill,
                                }}
                              />
                              <span className="text-xs font-black text-foreground">
                                {payload[0].name}
                              </span>
                            </div>
                            <div className="flex items-baseline gap-1">
                              <span className="text-lg font-bold text-foreground">
                                {payload[0].value}
                              </span>
                              <span className="text-[11px] font-medium text-muted-foreground">
                                Active Listings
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
            </div>
            <div className="grid grid-cols-2 gap-y-3 gap-x-6 mt-6">
              {categoryStatsData.slice(0, 6).map((cat, i) => (
                <div
                  key={cat.name}
                  onClick={() => router.push(`/categories?search=${encodeURIComponent(cat.name)}`)}
                  className="flex items-center justify-between group cursor-pointer hover:translate-x-0.5 transition-transform"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="h-2 w-2 rounded-full transition-transform group-hover:scale-125"
                      style={{ backgroundColor: COLORS[i] }}
                    />
                    <span className="text-[11px] font-bold text-muted-foreground group-hover:text-foreground transition-colors truncate max-w-[90px]">
                      {cat.name}
                    </span>
                  </div>
                  <span className="text-[11px] font-black text-foreground">
                    {cat.jobs}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* State Distribution */}
        <Card className="sch-card border-border/40 overflow-hidden">
          <CardHeader className="pb-4 border-b border-border/40 bg-muted/20">
            <CardTitle className="text-lg font-bold text-foreground">
              Regional Performance
            </CardTitle>
            <CardDescription className="text-sm font-medium">
              Top states by recruitment volume
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stateStatsData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                    opacity={0.3}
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
                      fill: "color-mix(in oklch, var(--primary) 4%, transparent)",
                      radius: 8,
                    }}
                    contentStyle={{
                      borderRadius: "16px",
                      border: "1px solid var(--border)",
                      boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)",
                      padding: "12px",
                      backgroundColor:
                        "color-mix(in oklch, var(--background) 95%, transparent)",
                      backdropFilter: "blur(12px)",
                    }}
                  />
                  <Bar
                    dataKey="jobs"
                    fill="var(--primary)"
                    radius={[8, 8, 0, 0]}
                    barSize={36}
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

        {/* Recent Activity */}
        <Card className="sch-card border-border/40 overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 border-b border-border/40 bg-muted/20">
            <div>
              <CardTitle className="text-lg font-bold text-foreground">
                Platform Activity
              </CardTitle>
              <CardDescription className="text-sm font-medium">
                Real-time updates & audits
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-3 rounded-lg text-xs font-medium border-border/60 hover:bg-muted transition-all"
            >
              Full Logs
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border/30">
              {recentActivity.map((activity) => {
                const entityRoutes: Record<string, string> = {
                  Job: "/jobs",
                  AdmitCard: "/admit-cards",
                  Result: "/results",
                  Syllabus: "/syllabus",
                  AnswerKey: "/answer-keys",
                  Subscriber: "/subscribers",
                  Category: "/categories",
                  State: "/states",
                };

                return (
                  <div
                    key={activity.id}
                    onClick={() => {
                      const route = entityRoutes[activity.entity];
                      if (route) {
                        if (activity.action !== "DELETE" && activity.entity !== "Subscriber") {
                          const cleanName = activity.details
                            .replace(/^(Created|Updated|Added|Published|Removed)\s+/i, "")
                            .replace(/\s+(PDF|Link|Syllabus|objection link|description)$/i, "");
                          router.push(`${route}?search=${encodeURIComponent(cleanName)}`);
                        } else {
                          router.push(route);
                        }
                      }
                    }}
                    className="flex items-center gap-4 p-4 hover:bg-muted/40 transition-all cursor-pointer group"
                  >
                    <div
                      className={cn(
                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl font-black text-sm shadow-sm transition-transform group-hover:scale-105",
                        activity.action === "CREATE" &&
                        "bg-emerald-500/10 text-emerald-600",
                        activity.action === "UPDATE" &&
                        "bg-blue-500/10 text-blue-600",
                        activity.action === "DELETE" &&
                        "bg-red-500/10 text-red-600",
                      )}
                    >
                      {activity.action[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">
                        {activity.details}
                      </p>
                      <div className="flex items-center gap-3 mt-1">
                        <div className="flex items-center gap-1.5">
                          <div className="h-4 w-4 rounded-full bg-muted flex items-center justify-center text-[8px] font-black">
                            {activity.performedBy[0]}
                          </div>
                          <span className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">
                            {activity.performedBy}
                          </span>
                        </div>
                        <span className="h-1 w-1 rounded-full bg-border" />
                        <span className="text-[10px] font-bold text-muted-foreground/60 flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {safeFormatDate(activity.performedAt, "hh:mm a")}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Jobs Table */}
      <Card className="sch-card border-border/40 overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-5 border-b border-border/40 bg-muted/20">
          <div>
            <CardTitle className="text-xl font-bold tracking-tight text-foreground">
              Recent Job Listings
            </CardTitle>
            <CardDescription className="text-sm font-medium text-muted-foreground mt-1">
              Manage the latest employment opportunities
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-8 px-3 rounded-lg text-xs font-medium border-border/60 hover:bg-muted transition-all gap-2"
          >
            Manage All <ArrowRight className="h-3 w-3" />
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-muted/30 border-b border-border/40">
                  <th className="px-6 py-4 text-left text-xs font-medium text-muted-foreground">
                    Job Particulars
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-muted-foreground">
                    Education & Deadlines
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-muted-foreground">
                    Category
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-muted-foreground">
                    Status
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-muted-foreground">
                    Metrics
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/20">
                {recentJobs.map((job) => (
                  <tr
                    key={job.id}
                    onClick={() => router.push(`/jobs/${job.slug}/edit`)}
                    className="group border-b border-border/20 last:border-0 hover:bg-muted/20 dark:hover:bg-white/[0.015] transition-all cursor-pointer duration-200"
                  >
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors max-w-[340px] truncate leading-tight">
                          {job.title}
                        </span>
                        <div className="flex items-center gap-2 mt-1.5">
                          <span className="text-xs font-medium bg-muted/50 px-2 py-0.5 rounded-md text-muted-foreground">
                            ID: #SCH-00{job.id}
                          </span>
                          <span className="text-xs font-medium text-muted-foreground/70">
                            Added {safeFormatDate(job.createdAt, "dd MMM")}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-xs font-medium text-foreground/80 mb-1">
                          {job.education}
                        </span>
                        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          Closing{" "}
                          {safeFormatDate(job.lastDate, "dd MMM, yyyy")}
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
                        className="bg-secondary/45 border-border/40 text-foreground/80 font-medium text-[11px] px-2.5 py-1 rounded-lg hover:border-primary/45 hover:bg-secondary/80 transition-all cursor-pointer"
                      >
                        {job.category}
                      </Badge>
                    </td>
                    <td className="px-6 py-4">
                      <div
                        className={cn(
                          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border border-current/10 shadow-sm",
                          statusColors[job.status?.toUpperCase() || 'NEW'],
                        )}
                      >
                        <div className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                        {statusLabels[job.status?.toUpperCase()] || job.status || 'New'}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex flex-col items-end">
                        <div className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                          <Eye className="h-4 w-4 text-muted-foreground" />
                          {formatNumber(job.views)}
                        </div>
                        <span className="text-xs font-medium text-muted-foreground mt-1">
                          Total Views
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;
