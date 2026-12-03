"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Cloud,
  Cpu,
  Eye,
  Globe,
  KeyRound,
  RefreshCw,
  Server,
  Smartphone,
  Users,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn, formatNumber } from "@/lib/utils";
import { toast } from "sonner";

type RangeKey = "24h" | "7d" | "30d";

interface CloudflareAnalyticsResponse {
  configured: boolean;
  range: RangeKey;
  accountId: string;
  siteTag: string;
  siteHost: string;
  error: string | null;
  rum: {
    totalPageViews: number;
    totalVisits: number;
    daily: Array<{ date: string; pageViews: number; visits: number }>;
    topPaths: Array<{ path: string; pageViews: number; visits: number }>;
    topCountries: Array<{ country: string; pageViews: number; visits: number }>;
    devices: Array<{ device: string; pageViews: number; visits: number }>;
  } | null;
  workers: {
    today: {
      totalRequests: number;
      freeDailyLimit: number;
      frontendRequests: number;
      dashboardRequests: number;
      errors: number;
    };
    rangeTotals: {
      frontendRequests: number;
      dashboardRequests: number;
      totalErrors: number;
      totalSubrequests: number;
    };
    daily: Array<{
      date: string;
      frontend: number;
      dashboard: number;
      total: number;
      errors: number;
    }>;
  } | null;
  portal: {
    totalViews: number;
    breakdown: {
      jobs: number;
      admitCards: number;
      results: number;
      blogs: number;
    };
    topContent: Array<{
      id: string;
      title: string;
      slug: string;
      type: string;
      views: number;
      createdAt: string;
    }>;
  };
}

const Analytics = () => {
  const router = useRouter();
  const [range, setRange] = useState<RangeKey>("7d");
  const [data, setData] = useState<CloudflareAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAnalytics = async (selectedRange: RangeKey, forceRefresh = false) => {
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const url = `/api/cloudflare-analytics?range=${selectedRange}${forceRefresh ? "&refresh=1" : ""}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = (await res.json()) as CloudflareAnalyticsResponse;
      setData(json);
      if (forceRefresh) {
        toast.success("Cloudflare analytics refreshed");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to load Cloudflare analytics");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAnalytics(range);
  }, [range]);

  const todayTotal = data?.workers?.today?.totalRequests ?? 0;
  const freeDailyLimit = data?.workers?.today?.freeDailyLimit ?? 100000;
  const quotaPct = Math.min(100, (todayTotal / freeDailyLimit) * 100);

  const getEditPath = (item: { type: string; slug: string }) => {
    if (item.type === "Admit Card") return `/admit-cards/${item.slug}/edit`;
    if (item.type === "Result") return `/results/${item.slug}/edit`;
    if (item.type === "Blog") return `/blogs/${item.slug}/edit`;
    return `/jobs/${item.slug}/edit`;
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className={cn(
                  "gap-1.5 text-xs font-medium",
                  data?.configured && !data?.error
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25"
                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25"
                )}
              >
                <Cloud className="h-3.5 w-3.5" />
                {data?.configured && !data?.error
                  ? "Cloudflare Live"
                  : data?.error
                    ? "API Attention Needed"
                    : "Token Setup Pending"}
              </Badge>
              <Badge variant="outline" className="text-xs font-medium bg-muted border-border text-muted-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 mr-1 text-emerald-500" />
                Google Analytics + Cloudflare Web Analytics
              </Badge>
            </div>

            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Cloudflare & Portal Analytics
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Real-time Cloudflare Web Analytics ({data?.siteHost || "sarkari-frontend.jk429275.workers.dev"}), Workers usage, and database content views
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-border bg-muted/40 p-1">
              {(["24h", "7d", "30d"] as RangeKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRange(key)}
                  className={cn(
                    "px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer",
                    range === key
                      ? "bg-background text-foreground shadow-sm border border-border/60"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {key.toUpperCase()}
                </button>
              ))}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => loadAnalytics(range, true)}
              disabled={refreshing}
              className="h-9 px-3 rounded-lg border-border text-xs font-medium gap-1.5"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
              Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* Setup Guide if CLOUDFLARE_API_TOKEN is missing */}
      {!loading && data && !data.configured && (
        <Card className="rounded-2xl border border-amber-500/30 bg-amber-500/5">
          <CardHeader className="p-5 pb-3">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <KeyRound className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-base font-semibold text-foreground">
                  Connect Cloudflare API Token for Live Traffic Charts
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground mt-1">
                  Frontend par Cloudflare Web Analytics beacon already enabled hai. Dashboard mein live graphs lane ke liye Cloudflare Read-only Analytics token add karein:
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-5 pb-5 text-xs text-muted-foreground space-y-2">
            <p>
              1. Cloudflare Dashboard → <strong>My Profile → API Tokens → Create Token → Custom Token</strong>
            </p>
            <p>
              2. Permission select karein: <code className="px-1.5 py-0.5 rounded bg-muted text-foreground">Account → Account Analytics → Read</code>
            </p>
            <p>
              3. <code className="px-1.5 py-0.5 rounded bg-muted text-foreground">sarkari-dashboard</code> Worker → <strong>Settings → Variables and Secrets</strong> mein <code className="px-1.5 py-0.5 rounded bg-muted text-foreground">CLOUDFLARE_API_TOKEN</code> add karein.
            </p>
            <div className="pt-1 flex flex-wrap gap-3 text-[11px] font-mono">
              <span>Account ID: <strong className="text-foreground">{data.accountId}</strong></span>
              <span>Site Tag: <strong className="text-foreground">{data.siteTag}</strong></span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* API Error notice if token exists but failed */}
      {!loading && data?.error && (
        <Card className="rounded-2xl border border-red-500/30 bg-red-500/5">
          <CardContent className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-red-600 dark:text-red-400">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{data.error}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadAnalytics(range, true)}
              className="h-8 text-xs"
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="rounded-2xl border border-border bg-card">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <BarChart3 className="h-5 w-5" />
              </div>
              <Badge variant="outline" className="text-[11px] font-mono">
                {range.toUpperCase()}
              </Badge>
            </div>
            <div>
              <div className="text-3xl font-semibold tabular-nums text-foreground">
                {loading ? "—" : formatNumber(data?.rum?.totalPageViews ?? 0)}
              </div>
              <p className="text-sm font-medium text-foreground mt-1">Web Pageviews</p>
              <p className="text-xs text-muted-foreground">Cloudflare Web Analytics</p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-border bg-card">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Users className="h-5 w-5" />
              </div>
              <Badge variant="outline" className="text-[11px] font-mono">
                RUM
              </Badge>
            </div>
            <div>
              <div className="text-3xl font-semibold tabular-nums text-foreground">
                {loading ? "—" : formatNumber(data?.rum?.totalVisits ?? 0)}
              </div>
              <p className="text-sm font-medium text-foreground mt-1">Unique Visits</p>
              <p className="text-xs text-muted-foreground">Privacy-first (no cookies)</p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-border bg-card">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-10 w-10 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                <Cpu className="h-5 w-5" />
              </div>
              <Badge variant="outline" className="text-[11px] font-mono">
                {quotaPct.toFixed(1)}%
              </Badge>
            </div>
            <div>
              <div className="text-3xl font-semibold tabular-nums text-foreground">
                {loading ? "—" : formatNumber(todayTotal)}
              </div>
              <p className="text-sm font-medium text-foreground mt-1">
                Today&apos;s Worker Requests
              </p>
              <div className="mt-2 h-1.5 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-violet-500 rounded-full transition-all"
                  style={{ width: `${Math.max(quotaPct, todayTotal > 0 ? 2 : 0)}%` }}
                />
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                Free limit: {formatNumber(freeDailyLimit)}/day · Frontend{" "}
                {formatNumber(data?.workers?.today?.frontendRequests ?? 0)} / Backend{" "}
                {formatNumber(data?.workers?.today?.dashboardRequests ?? 0)}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-border bg-card">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Eye className="h-5 w-5" />
              </div>
              <Badge variant="outline" className="text-[11px] font-mono">
                DB
              </Badge>
            </div>
            <div>
              <div className="text-3xl font-semibold tabular-nums text-foreground">
                {loading ? "—" : formatNumber(data?.portal?.totalViews ?? 0)}
              </div>
              <p className="text-sm font-medium text-foreground mt-1">Total Post Views</p>
              <p className="text-xs text-muted-foreground">
                Jobs {formatNumber(data?.portal?.breakdown?.jobs ?? 0)} · Results{" "}
                {formatNumber(data?.portal?.breakdown?.results ?? 0)}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Web Analytics Trend */}
        <Card className="rounded-2xl border border-border bg-card min-w-0">
          <CardHeader className="p-5 border-b border-border flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold">
                Frontend Traffic Trend
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Pageviews & visits from Cloudflare Web Analytics
              </CardDescription>
            </div>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            {data?.rum && data.rum.daily.length > 0 ? (
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.rum.daily} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                    <defs>
                      <linearGradient id="cfPageViews" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="cfVisits" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--chart-2)" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="var(--chart-2)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.4} />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "10px",
                        border: "1px solid var(--border)",
                        backgroundColor: "var(--card)",
                        fontSize: "12px",
                      }}
                    />
                    <Area type="monotone" dataKey="pageViews" name="Pageviews" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#cfPageViews)" />
                    <Area type="monotone" dataKey="visits" name="Visits" stroke="var(--chart-2)" strokeWidth={2.5} fill="url(#cfVisits)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[260px] flex flex-col items-center justify-center text-center text-xs text-muted-foreground px-6">
                <BarChart3 className="h-8 w-8 mb-2 opacity-40" />
                {data?.configured
                  ? "Cloudflare Web Analytics data abhi collect ho raha hai. Frontend par kuch visits ke baad yahan graph dikhega."
                  : "CLOUDFLARE_API_TOKEN set karne ke baad yahan live pageviews & visits graph dikhega."}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Workers Requests Comparison */}
        <Card className="rounded-2xl border border-border bg-card min-w-0">
          <CardHeader className="p-5 border-b border-border flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold">
                Workers Requests (Frontend vs Backend)
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                24-hour KV cache keeps backend API calls minimal
              </CardDescription>
            </div>
            <Server className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="p-4 sm:p-6">
            {data?.workers && data.workers.daily.length > 0 ? (
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.workers.daily} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.4} />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: "10px",
                        border: "1px solid var(--border)",
                        backgroundColor: "var(--card)",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="frontend" name="Frontend Worker" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="dashboard" name="Dashboard Backend" fill="var(--chart-2)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-[260px] flex flex-col items-center justify-center text-center text-xs text-muted-foreground px-6">
                <Server className="h-8 w-8 mb-2 opacity-40" />
                {data?.configured
                  ? "Selected period mein koi Worker invocation data nahi mila."
                  : "CLOUDFLARE_API_TOKEN add karne ke baad Frontend vs Backend requests chart dikhega."}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Breakdown Grid: Top Paths, Countries, Devices */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card className="rounded-2xl border border-border bg-card">
          <CardHeader className="p-5 pb-3 border-b border-border">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <ExternalLink className="h-4 w-4 text-primary" />
              Top Pages (Cloudflare)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {data?.rum?.topPaths && data.rum.topPaths.length > 0 ? (
              <div className="space-y-2.5">
                {data.rum.topPaths.slice(0, 7).map((item) => (
                  <div key={item.path} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-mono text-foreground">{item.path}</span>
                    <span className="shrink-0 font-semibold tabular-nums text-muted-foreground">
                      {formatNumber(item.pageViews)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground py-6 text-center">No page path data yet</p>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-border bg-card">
          <CardHeader className="p-5 pb-3 border-b border-border">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Globe className="h-4 w-4 text-emerald-500" />
              Countries
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {data?.rum?.topCountries && data.rum.topCountries.length > 0 ? (
              <div className="space-y-2.5">
                {data.rum.topCountries.slice(0, 7).map((item) => (
                  <div key={item.country} className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-foreground">{item.country}</span>
                    <span className="shrink-0 font-semibold tabular-nums text-muted-foreground">
                      {formatNumber(item.pageViews)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground py-6 text-center">No country data yet</p>
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border border-border bg-card">
          <CardHeader className="p-5 pb-3 border-b border-border">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Smartphone className="h-4 w-4 text-violet-500" />
              Devices
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            {data?.rum?.devices && data.rum.devices.length > 0 ? (
              <div className="space-y-2.5">
                {data.rum.devices.map((item) => (
                  <div key={item.device} className="flex items-center justify-between gap-2 text-xs">
                    <span className="capitalize text-foreground">{item.device}</span>
                    <span className="shrink-0 font-semibold tabular-nums text-muted-foreground">
                      {formatNumber(item.pageViews)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground py-6 text-center">No device data yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Portal Content Views (from PostgreSQL) */}
      <Card className="rounded-2xl border border-border bg-card overflow-hidden">
        <CardHeader className="p-5 border-b border-border">
          <CardTitle className="text-base font-semibold">
            Most Viewed Posts (Database Views)
          </CardTitle>
          <CardDescription className="text-xs">
            Highest-traffic Jobs, Results, and Blogs tracked in PostgreSQL
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="bg-muted/30 border-b border-border text-xs text-muted-foreground">
                  <th className="px-5 py-3 text-left font-medium">Title</th>
                  <th className="px-5 py-3 text-left font-medium">Type</th>
                  <th className="px-5 py-3 text-right font-medium">Views</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40 text-sm">
                {(data?.portal?.topContent || []).length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-5 py-8 text-center text-xs text-muted-foreground">
                      No view records yet.
                    </td>
                  </tr>
                ) : (
                  (data?.portal?.topContent || []).map((item) => (
                    <tr
                      key={`${item.type}-${item.id}`}
                      onClick={() => router.push(getEditPath(item))}
                      className="hover:bg-muted/40 cursor-pointer transition-colors"
                    >
                      <td className="px-5 py-3 font-medium text-foreground max-w-[420px] truncate">
                        {item.title}
                      </td>
                      <td className="px-5 py-3">
                        <Badge variant="outline" className="text-[11px]">
                          {item.type}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-right font-semibold tabular-nums">
                        {formatNumber(item.views || 0)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Analytics;
