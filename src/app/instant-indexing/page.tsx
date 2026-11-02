"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import {
  Zap, Send, Key, History, CheckCircle2, AlertCircle, RefreshCw,
  ExternalLink, ShieldCheck, Trash2, Check, Upload, Globe,
  Activity, Radio, Copy, Terminal, CheckCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface HistoryItem {
  id?: string;
  time?: string;
  url: string;
  type?: string;
  action?: string;
  status?: string;
  responseCode?: number;
  message?: string;
}

const InstantIndexingPage = () => {
  const [activeTab, setActiveTab] = useState("console");
  const [urlsText, setUrlsText] = useState("");
  const [actionType, setActionType] = useState<"google_update" | "google_delete" | "google_status" | "indexnow">("google_update");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiResponse, setApiResponse] = useState<any>(null);

  // Settings State
  const [siteUrl, setSiteUrl] = useState("");
  const [indexNowApiKey, setIndexNowApiKey] = useState("2463a9b61c8a4d09abc0dbf1ca7d0cc9");
  const [indexNowAutoSubmitPosts, setIndexNowAutoSubmitPosts] = useState(true);
  const [indexNowAutoSubmitPages, setIndexNowAutoSubmitPages] = useState(true);
  const [indexNowAutoSubmitMedia, setIndexNowAutoSubmitMedia] = useState(false);

  const [googleIndexingServiceAccountJson, setGoogleIndexingServiceAccountJson] = useState("");
  const [googleIndexingAutoSubmit, setGoogleIndexingAutoSubmit] = useState(false);

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isCheckingKey, setIsCheckingKey] = useState(false);

  // Filter history
  const [historySearch, setHistorySearch] = useState("");
  const [historyTypeFilter, setHistoryTypeFilter] = useState<"all" | "Google API" | "IndexNow">("all");
  const [isClearHistoryDialogOpen, setIsClearHistoryDialogOpen] = useState(false);

  // Parse client email from Google Service Account JSON
  const parsedAccountEmail = useMemo(() => {
    if (!googleIndexingServiceAccountJson || !googleIndexingServiceAccountJson.trim()) return "";
    try {
      const match = googleIndexingServiceAccountJson.match(/"client_email"\s*:\s*"([^"]+)"/);
      if (match && match[1]) return match[1];
      const obj = JSON.parse(googleIndexingServiceAccountJson);
      return obj.client_email || obj.clientEmail || "";
    } catch {
      return "";
    }
  }, [googleIndexingServiceAccountJson]);

  // Handle JSON File Upload
  const handleJsonFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      if (content) {
        setGoogleIndexingServiceAccountJson(content);
        toast.success(`Loaded "${file.name}"! Click "Save Settings" below to persist.`);
      }
    };
    reader.onerror = () => {
      toast.error("Failed to read JSON credentials file");
    };
    reader.readAsText(file);
  };

  // Load Settings & History
  const loadIndexingData = useCallback(async (silent = false) => {
    if (!silent) setIsLoadingSettings(true);
    try {
      const res = await fetch("/api/instant-indexing");
      if (res.ok) {
        const data = await res.json();
        setSiteUrl(data.siteUrl || "");
        setIndexNowApiKey(data.indexNowApiKey || "2463a9b61c8a4d09abc0dbf1ca7d0cc9");
        setIndexNowAutoSubmitPosts(data.indexNowAutoSubmitPosts ?? true);
        setIndexNowAutoSubmitPages(data.indexNowAutoSubmitPages ?? true);
        setIndexNowAutoSubmitMedia(data.indexNowAutoSubmitMedia ?? false);
        setGoogleIndexingServiceAccountJson(data.googleIndexingServiceAccountJson || "");
        setGoogleIndexingAutoSubmit(data.googleIndexingAutoSubmit ?? false);
        setHistory(Array.isArray(data.history) ? data.history : []);
      }
    } catch (err) {
      console.error("Failed to load Instant Indexing settings:", err);
      toast.error("Failed to load indexing settings");
    } finally {
      setIsLoadingSettings(false);
    }
  }, []);

  useEffect(() => {
    loadIndexingData();
  }, [loadIndexingData]);

  // Pre-fill siteUrl into Console Textarea if empty
  useEffect(() => {
    if (!urlsText && siteUrl) {
      setUrlsText(`${siteUrl}/`);
    }
  }, [siteUrl, urlsText]);

  // URL Lines Count
  const lineCount = useMemo(() => {
    return urlsText
      .split("\n")
      .map((u) => u.trim())
      .filter((u) => u.startsWith("http://") || u.startsWith("https://")).length;
  }, [urlsText]);

  // Submit URLs via Console
  const handleSendToApi = async () => {
    if (!urlsText.trim()) {
      toast.error("Please enter at least one URL");
      return;
    }

    const rawUrls = urlsText
      .split("\n")
      .map((u) => u.trim())
      .filter((u) => u.startsWith("http://") || u.startsWith("https://"));

    if (rawUrls.length === 0) {
      toast.error("Please enter valid http:// or https:// URLs");
      return;
    }

    setIsSubmitting(true);
    setApiResponse(null);

    try {
      const targetApi = actionType === "indexnow" ? "indexnow" : "google";
      let googleAction = "URL_UPDATED";
      if (actionType === "google_delete") googleAction = "URL_DELETED";
      if (actionType === "google_status") googleAction = "GET_STATUS";

      const res = await fetch("/api/instant-indexing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit_urls",
          targetApi,
          googleAction,
          urls: rawUrls,
        }),
      });

      const data = await res.json();
      setApiResponse(data);

      if (res.ok && data.success) {
        toast.success(data.message || "URLs successfully dispatched to search engines!");
        if (Array.isArray(data.history)) {
          setHistory(data.history);
        }
      } else {
        toast.error(data.error || data.message || "Failed to submit URLs");
      }
    } catch (err: any) {
      toast.error("An error occurred during URL submission");
      setApiResponse({ success: false, message: err.message || "Connection error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Save Settings
  const handleSaveSettings = async () => {
    setIsSavingSettings(true);
    try {
      const res = await fetch("/api/instant-indexing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_settings",
          indexNowApiKey,
          indexNowAutoSubmitPosts,
          indexNowAutoSubmitPages,
          indexNowAutoSubmitMedia,
          googleIndexingServiceAccountJson,
          googleIndexingAutoSubmit,
        }),
      });

      if (res.ok) {
        toast.success("Instant Indexing configuration saved!");
      } else {
        const errData = await res.json();
        toast.error(errData.error || "Failed to save settings");
      }
    } catch {
      toast.error("Error saving settings");
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Change IndexNow Key
  const handleChangeKey = async () => {
    try {
      const res = await fetch("/api/instant-indexing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "change_key" }),
      });
      if (res.ok) {
        const data = await res.json();
        setIndexNowApiKey(data.indexNowApiKey);
        toast.success("Generated new IndexNow API Key!");
      }
    } catch {
      toast.error("Failed to generate key");
    }
  };

  // Check Key Location Verification
  const handleCheckKey = async () => {
    setIsCheckingKey(true);
    try {
      const res = await fetch("/api/instant-indexing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "check_key", key: indexNowApiKey }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast.success(`Verification Successful! Key: "${data.responseBody}"`);
        window.open(data.url, "_blank", "noopener,noreferrer");
      } else {
        toast.error(data.message || "Key file check failed");
      }
    } catch {
      toast.error("Error checking key verification file");
    } finally {
      setIsCheckingKey(false);
    }
  };

  // Clear History
  const handleClearHistory = async () => {
    try {
      const res = await fetch("/api/instant-indexing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear_history" }),
      });
      if (res.ok) {
        setHistory([]);
        setIsClearHistoryDialogOpen(false);
        toast.success("Submission history cleared!");
      }
    } catch {
      toast.error("Failed to clear history");
    }
  };

  // Copy helper
  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`Copied ${label} to clipboard!`);
  };

  // Telemetry KPIs
  const totalSubmissions = history.length;
  const successfulSubmissions = useMemo(
    () => history.filter((h) => h.status === "Success").length,
    [history]
  );
  const successRate = totalSubmissions > 0
    ? Math.round((successfulSubmissions / totalSubmissions) * 100)
    : 100;

  // Filtered History
  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      const term = historySearch.toLowerCase().trim();
      const matchesSearch =
        !term ||
        item.url.toLowerCase().includes(term) ||
        (item.action && item.action.toLowerCase().includes(term)) ||
        (item.message && item.message.toLowerCase().includes(term));

      const matchesType =
        historyTypeFilter === "all" || item.type === historyTypeFilter;

      return matchesSearch && matchesType;
    });
  }, [history, historySearch, historyTypeFilter]);

  return (
    <div className="space-y-7 max-w-6xl mx-auto pb-16">
      {/* ── Glassmorphic Command Hero Header ── */}
      <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-card via-card/95 to-muted/30 p-6 sm:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] backdrop-blur-xl">
        {/* Glow backlight */}
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-amber-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-20 h-72 w-72 rounded-full bg-orange-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/25 ring-1 ring-white/20">
              <Zap className="h-7 w-7 fill-white/20" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-black tracking-tight text-foreground sm:text-3xl">
                  Instant Indexing Dispatcher
                </h1>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shadow-sm">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Rank Math Compliant
                </span>
              </div>
              <p className="text-sm font-medium text-muted-foreground mt-1 max-w-2xl">
                Notify Google, Bing, Yandex, Seznam, and Naver search engines within seconds whenever URLs are published, updated, or removed.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start md:self-center flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCheckKey}
              disabled={isCheckingKey}
              className="h-10 px-4 rounded-xl border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 hover:bg-emerald-500/15 font-bold flex items-center gap-2 shadow-sm transition-all"
            >
              {isCheckingKey ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCheck className="h-4 w-4" />
              )}
              Verify Key File
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => loadIndexingData(true)}
              disabled={isLoadingSettings}
              className="h-10 px-4 rounded-xl border-border/70 bg-background/80 hover:bg-muted font-bold flex items-center gap-2 shadow-sm transition-all"
            >
              <RefreshCw className={`h-4 w-4 text-muted-foreground ${isLoadingSettings ? "animate-spin" : ""}`} />
              Reload
            </Button>
          </div>
        </div>
      </div>

      {/* ── 4 Executive Telemetry & KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Google Daily Quota */}
        <Card className="rounded-2xl border border-border/60 bg-gradient-to-br from-card via-card/95 to-sky-500/5 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Google Daily Quota
              </p>
              <h3 className="text-3xl font-extrabold text-foreground mt-1 tabular-nums">
                200 <span className="text-sm font-bold text-muted-foreground">/ 200</span>
              </h3>
              <p className="text-xs text-emerald-500 mt-1 font-semibold flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                100% capacity ready
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-500 shrink-0">
              <Terminal className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        {/* Search Engines Connected */}
        <Card className="rounded-2xl border border-border/60 bg-gradient-to-br from-card via-card/95 to-emerald-500/5 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Connected Engines
              </p>
              <h3 className="text-3xl font-extrabold text-foreground mt-1 tabular-nums">
                5 <span className="text-sm font-bold text-muted-foreground">Active</span>
              </h3>
              <p className="text-xs text-muted-foreground mt-1 font-medium">
                Google, Bing, Yandex, Seznam, Naver
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 shrink-0">
              <Globe className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        {/* Total URLs Dispatched */}
        <Card className="rounded-2xl border border-border/60 bg-gradient-to-br from-card via-card/95 to-purple-500/5 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Dispatched URLs
              </p>
              <h3 className="text-3xl font-extrabold text-foreground mt-1 tabular-nums">
                {totalSubmissions}
              </h3>
              <p className="text-xs text-purple-600 dark:text-purple-400 mt-1 font-semibold">
                {successRate}% delivery success rate
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-500 shrink-0">
              <History className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        {/* Auto-Trigger Engine Status */}
        <Card className="rounded-2xl border border-border/60 bg-gradient-to-br from-card via-card/95 to-amber-500/5 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Auto-Index Pipeline
              </p>
              <h3 className="text-xl font-black text-foreground mt-2">
                {googleIndexingAutoSubmit && indexNowAutoSubmitPosts
                  ? "Fully Automated"
                  : indexNowAutoSubmitPosts || googleIndexingAutoSubmit
                  ? "Partially Active"
                  : "Manual Only"}
              </h3>
              <p className="text-xs text-muted-foreground mt-1 font-medium">
                On post publish & update
              </p>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shrink-0">
              <Activity className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Main Tabbed Executive Suite ── */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-6">
        <TabsList className="bg-muted/50 border border-border/60 p-1.5 rounded-2xl flex-wrap h-auto gap-1.5">
          <TabsTrigger
            value="console"
            className="gap-2 px-4 py-2.5 rounded-xl data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-md cursor-pointer text-xs font-bold transition-all"
          >
            <Send className="h-4 w-4 text-sky-500" />
            <span>URL Console</span>
          </TabsTrigger>

          <TabsTrigger
            value="google-api"
            className="gap-2 px-4 py-2.5 rounded-xl data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-md cursor-pointer text-xs font-bold transition-all"
          >
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            <span>Google API Settings</span>
          </TabsTrigger>

          <TabsTrigger
            value="indexnow-api"
            className="gap-2 px-4 py-2.5 rounded-xl data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-md cursor-pointer text-xs font-bold transition-all"
          >
            <Key className="h-4 w-4 text-amber-500" />
            <span>IndexNow API Settings</span>
          </TabsTrigger>

          <TabsTrigger
            value="history"
            className="gap-2 px-4 py-2.5 rounded-xl data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-md cursor-pointer text-xs font-bold transition-all"
          >
            <History className="h-4 w-4 text-purple-500" />
            <span>History & Telemetry</span>
            {history.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-purple-500/15 text-purple-600 dark:text-purple-400">
                {history.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        {/* ── 1. CONSOLE TAB ────────────────────────────────────── */}
        <TabsContent value="console" className="space-y-6">
          <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
            <CardHeader className="pb-4 border-b border-border/40 bg-muted/15">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-black flex items-center gap-2">
                    <Send className="h-5 w-5 text-sky-500" />
                    <span>Real-Time URL Dispatcher</span>
                  </CardTitle>
                  <CardDescription className="text-xs font-medium text-muted-foreground mt-0.5">
                    Submit new or updated URLs directly to search engine crawlers for sub-minute indexing.
                  </CardDescription>
                </div>

                <div className="hidden sm:flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setUrlsText(`${siteUrl}/`)}
                    className="h-8 rounded-xl text-xs font-bold border-border/70"
                  >
                    + Home URL
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setUrlsText(`${siteUrl}/sitemap.xml`)}
                    className="h-8 rounded-xl text-xs font-bold border-border/70"
                  >
                    + Sitemap
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setUrlsText("")}
                    className="h-8 rounded-xl text-xs font-bold text-muted-foreground hover:text-foreground"
                  >
                    Clear
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-5 sm:p-6 space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left 2 Cols: Input & Action Type Selection */}
                <div className="lg:col-span-2 space-y-5">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold text-foreground">
                        URLs to Dispatch (one per line):
                      </Label>
                      <span className="text-[11px] font-bold text-muted-foreground tabular-nums">
                        {lineCount} valid URL{lineCount !== 1 ? "s" : ""}
                      </span>
                    </div>

                    <Textarea
                      value={urlsText}
                      onChange={(e) => setUrlsText(e.target.value)}
                      rows={7}
                      placeholder={`${siteUrl || "https://example.com"}/\n${siteUrl || "https://example.com"}/jobs/upsc-civil-services-2026\n${siteUrl || "https://example.com"}/results/ssc-cgl-tier-1-result`}
                      className="font-mono text-xs bg-background/80 border-input/80 rounded-2xl p-3.5 focus-visible:ring-primary/20 shadow-inner"
                    />
                  </div>

                  {/* Action Selection Radio Cards */}
                  <div className="space-y-2">
                    <Label className="text-xs font-bold text-foreground">
                      Dispatch Action & Protocol:
                    </Label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      {/* Google Update */}
                      <div
                        onClick={() => setActionType("google_update")}
                        className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${
                          actionType === "google_update"
                            ? "border-emerald-500 bg-emerald-500/10 ring-2 ring-emerald-500/20"
                            : "border-border/70 bg-card hover:bg-muted/30"
                        }`}
                      >
                        <Radio className={`h-4 w-4 mt-0.5 shrink-0 ${actionType === "google_update" ? "text-emerald-500" : "text-muted-foreground"}`} />
                        <div>
                          <p className="text-xs font-bold text-foreground">Google: Publish / Update</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">Dispatches URL_UPDATED notification</p>
                        </div>
                      </div>

                      {/* Google Delete */}
                      <div
                        onClick={() => setActionType("google_delete")}
                        className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${
                          actionType === "google_delete"
                            ? "border-rose-500 bg-rose-500/10 ring-2 ring-rose-500/20"
                            : "border-border/70 bg-card hover:bg-muted/30"
                        }`}
                      >
                        <Radio className={`h-4 w-4 mt-0.5 shrink-0 ${actionType === "google_delete" ? "text-rose-500" : "text-muted-foreground"}`} />
                        <div>
                          <p className="text-xs font-bold text-foreground">Google: Remove URL</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">Dispatches URL_DELETED notification</p>
                        </div>
                      </div>

                      {/* Google Status */}
                      <div
                        onClick={() => setActionType("google_status")}
                        className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${
                          actionType === "google_status"
                            ? "border-sky-500 bg-sky-500/10 ring-2 ring-sky-500/20"
                            : "border-border/70 bg-card hover:bg-muted/30"
                        }`}
                      >
                        <Radio className={`h-4 w-4 mt-0.5 shrink-0 ${actionType === "google_status" ? "text-sky-500" : "text-muted-foreground"}`} />
                        <div>
                          <p className="text-xs font-bold text-foreground">Google: Inspect Status</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">Queries latest crawler receipt status</p>
                        </div>
                      </div>

                      {/* IndexNow Multi */}
                      <div
                        onClick={() => setActionType("indexnow")}
                        className={`p-3 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${
                          actionType === "indexnow"
                            ? "border-amber-500 bg-amber-500/10 ring-2 ring-amber-500/20"
                            : "border-border/70 bg-card hover:bg-muted/30"
                        }`}
                      >
                        <Radio className={`h-4 w-4 mt-0.5 shrink-0 ${actionType === "indexnow" ? "text-amber-500" : "text-muted-foreground"}`} />
                        <div>
                          <p className="text-xs font-bold text-foreground">IndexNow: Multi-Engine</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">Broadcasts to Bing, Yandex, Seznam & Naver</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <Button
                      type="button"
                      onClick={handleSendToApi}
                      disabled={isSubmitting || lineCount === 0}
                      className="bg-primary text-primary-foreground hover:bg-primary/90 font-extrabold text-xs h-11 px-6 rounded-xl gap-2 shadow-md shadow-primary/20"
                    >
                      {isSubmitting ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          Submitting to Search Engines...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          Dispatch {lineCount > 0 ? `${lineCount} URL${lineCount > 1 ? "s" : ""}` : "URLs"} to Search Engines
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Right Col: Quota & Specifications */}
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl border border-sky-500/20 bg-sky-500/5 dark:bg-sky-950/20 space-y-3.5 text-xs">
                    <div className="flex items-center justify-between">
                      <h4 className="font-extrabold text-sky-600 dark:text-sky-400 text-xs flex items-center gap-1.5">
                        <Terminal className="h-4 w-4" />
                        Google API Daily Limits
                      </h4>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/30">
                        Active
                      </span>
                    </div>

                    <div className="font-mono text-[11px] space-y-2 text-foreground/90">
                      <div className="flex items-center justify-between border-b border-border/30 pb-1.5">
                        <span>Publish Requests / Day</span>
                        <span className="font-extrabold text-emerald-500">200 / 200</span>
                      </div>
                      <div className="flex items-center justify-between border-b border-border/30 pb-1.5">
                        <span>Requests / Minute</span>
                        <span className="font-extrabold text-emerald-500">380 / 380</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Metadata Queries / Min</span>
                        <span className="font-extrabold text-emerald-500">180 / 180</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 dark:bg-amber-950/20 space-y-2 text-xs">
                    <h4 className="font-extrabold text-amber-600 dark:text-amber-400 text-xs flex items-center gap-1.5">
                      <Zap className="h-4 w-4" />
                      IndexNow Multi-Engine
                    </h4>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      IndexNow allows up to <strong>10,000 URLs</strong> per submission across Bing, Yandex, Seznam.cz, and Naver with zero daily limit caps.
                    </p>
                  </div>
                </div>
              </div>

              {/* ── API Response Box ── */}
              {apiResponse && (
                <div
                  className={`p-5 rounded-2xl border transition-all animate-in fade-in-50 duration-200 ${
                    apiResponse.success
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-950 dark:text-emerald-100"
                      : "bg-destructive/10 border-destructive/30 text-destructive dark:text-destructive-foreground"
                  } space-y-3.5`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-xs font-black">
                      {apiResponse.success ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                      ) : (
                        <AlertCircle className="h-5 w-5 text-destructive shrink-0" />
                      )}
                      <span className="text-sm">
                        {apiResponse.message || (apiResponse.success ? "Submission Succeeded" : "Submission Failed")}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {apiResponse.code && (
                        <span className="px-2.5 py-0.5 rounded-lg bg-card/80 border border-border/70 text-xs font-mono font-bold text-foreground">
                          Status {apiResponse.code}
                        </span>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(JSON.stringify(apiResponse, null, 2), "API Response")}
                        className="h-7 px-2 text-xs font-bold"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>

                  {Array.isArray(apiResponse.results) && apiResponse.results.length > 0 && (
                    <div className="pt-2 border-t border-current/20 space-y-2">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider opacity-90">
                        Detailed Receipt by URL:
                      </p>
                      <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                        {apiResponse.results.map((res: any, idx: number) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-xl bg-card/90 text-foreground text-xs space-y-1 font-mono border border-border/60 shadow-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate font-semibold">{res.url}</span>
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                  res.status === "Success"
                                    ? "bg-emerald-500/20 text-emerald-500"
                                    : "bg-red-500/20 text-red-500"
                                }`}
                              >
                                {res.status} ({res.code || 200})
                              </span>
                            </div>
                            {res.message && (
                              <p className="text-[11px] text-muted-foreground font-sans">
                                {res.message}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── 2. GOOGLE API SETTINGS TAB ───────────────────────── */}
        <TabsContent value="google-api" className="space-y-6">
          <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
            <CardHeader className="pb-4 border-b border-border/40 bg-muted/15">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-black flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                    <span>Google Indexing API Credentials</span>
                  </CardTitle>
                  <CardDescription className="text-xs font-medium text-muted-foreground mt-0.5">
                    Configure your Google Cloud Service Account private key to enable official Google Search Console API notifications.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-5 sm:p-6 space-y-6">
              {/* Account Email Status */}
              {parsedAccountEmail ? (
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                    <div>
                      <p className="text-xs font-black">Google Service Account Active & Connected</p>
                      <p className="font-mono text-[11px] opacity-90 mt-0.5">{parsedAccountEmail}</p>
                    </div>
                  </div>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 px-3 py-1 rounded-full font-extrabold self-start sm:self-auto border border-emerald-500/30">
                    Ready for Indexing
                  </span>
                </div>
              ) : googleIndexingServiceAccountJson ? (
                <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center gap-2.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                  <AlertCircle className="h-5 w-5 shrink-0 text-amber-500" />
                  <span>Warning: Service Account JSON formatting is invalid. Please paste or upload a valid Google Service Account .json key file.</span>
                </div>
              ) : (
                <div className="p-4 bg-blue-500/10 border border-blue-500/30 rounded-2xl flex items-center gap-2.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
                  <AlertCircle className="h-5 w-5 shrink-0 text-blue-500" />
                  <span>No Google Service Account JSON key saved yet. Upload or paste your JSON key below.</span>
                </div>
              )}

              {/* JSON Textarea */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-foreground">
                    Google Service Account JSON Key:
                  </Label>
                  {parsedAccountEmail && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(parsedAccountEmail, "Service Account Email")}
                      className="h-7 px-2 text-[11px] font-bold text-muted-foreground hover:text-foreground"
                    >
                      <Copy className="h-3 w-3 mr-1" /> Copy Email
                    </Button>
                  )}
                </div>

                <Textarea
                  value={googleIndexingServiceAccountJson}
                  onChange={(e) => setGoogleIndexingServiceAccountJson(e.target.value)}
                  rows={8}
                  placeholder={`{\n  "type": "service_account",\n  "project_id": "sarkari-result-indexing",\n  "private_key_id": "...",\n  "private_key": "-----BEGIN PRIVATE KEY-----\\n...",\n  "client_email": "indexing-bot@sarkari-result-indexing.iam.gserviceaccount.com"\n}`}
                  className="font-mono text-xs bg-background/80 border-input/80 rounded-2xl p-3.5 shadow-inner"
                />

                {/* Upload Picker */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Upload className="h-3.5 w-3.5 text-emerald-500" />
                    Or upload JSON key file:
                  </span>
                  <Input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleJsonFileUpload}
                    className="text-xs max-w-xs h-10 rounded-xl cursor-pointer file:cursor-pointer file:font-bold file:text-xs file:bg-emerald-600 file:text-white hover:file:bg-emerald-700 file:border-0 file:rounded-lg file:px-3 file:py-1 file:mr-3 border-input/80 bg-background/70"
                  />
                </div>
              </div>

              {/* Auto Submit Checkbox */}
              <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 flex items-start gap-3">
                <Checkbox
                  id="googleAuto"
                  checked={googleIndexingAutoSubmit}
                  onCheckedChange={(checked) => setGoogleIndexingAutoSubmit(Boolean(checked))}
                  className="mt-0.5"
                />
                <label htmlFor="googleAuto" className="text-xs font-semibold cursor-pointer text-foreground leading-relaxed">
                  Automatically submit Posts, Jobs, Results & Admit Cards to Google Indexing API whenever they are published or updated in the dashboard.
                </label>
              </div>

              {/* Save Settings Button */}
              <div className="pt-2 border-t border-border/40">
                <Button
                  type="button"
                  onClick={handleSaveSettings}
                  disabled={isSavingSettings}
                  className="h-11 px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md shadow-emerald-600/20 gap-2"
                >
                  {isSavingSettings ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" /> Saving Google Settings...
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4" /> Save Google API Settings
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── 3. INDEXNOW API SETTINGS TAB ─────────────────────── */}
        <TabsContent value="indexnow-api" className="space-y-6">
          <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
            <CardHeader className="pb-4 border-b border-border/40 bg-muted/15">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-black flex items-center gap-2">
                    <Key className="h-5 w-5 text-amber-500" />
                    <span>IndexNow (Bing & Yandex) Protocol</span>
                  </CardTitle>
                  <CardDescription className="text-xs font-medium text-muted-foreground mt-0.5">
                    Configure IndexNow automated submission across Bing, Yandex, Seznam, and Naver search engines.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-5 sm:p-6 space-y-6">
              {/* Automated Entity Types */}
              <div className="space-y-3">
                <Label className="text-xs font-bold text-foreground">
                  Automated Entity Triggers:
                </Label>
                <p className="text-xs text-muted-foreground">
                  Select which content types should trigger immediate IndexNow broadcasts upon publication or revision:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-muted/30 border border-border/60 cursor-pointer text-xs font-bold text-foreground hover:bg-muted/50 transition-colors">
                    <Checkbox
                      checked={indexNowAutoSubmitPosts}
                      onCheckedChange={(c) => setIndexNowAutoSubmitPosts(Boolean(c))}
                    />
                    <span>Jobs & Main Posts</span>
                  </label>

                  <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-muted/30 border border-border/60 cursor-pointer text-xs font-bold text-foreground hover:bg-muted/50 transition-colors">
                    <Checkbox
                      checked={indexNowAutoSubmitPages}
                      onCheckedChange={(c) => setIndexNowAutoSubmitPages(Boolean(c))}
                    />
                    <span>Static Pages & Docs</span>
                  </label>

                  <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-muted/30 border border-border/60 cursor-pointer text-xs font-bold text-foreground hover:bg-muted/50 transition-colors">
                    <Checkbox
                      checked={indexNowAutoSubmitMedia}
                      onCheckedChange={(c) => setIndexNowAutoSubmitMedia(Boolean(c))}
                    />
                    <span>Media Library Assets</span>
                  </label>
                </div>
              </div>

              {/* API Key Management */}
              <div className="space-y-2 pt-2 border-t border-border/40">
                <Label className="text-xs font-bold text-foreground">IndexNow Verification Key:</Label>
                <p className="text-xs text-muted-foreground">
                  This key proves ownership of the domain to search engines. It is hosted automatically on your domain root.
                </p>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                  <Input
                    value={indexNowApiKey}
                    onChange={(e) => setIndexNowApiKey(e.target.value)}
                    className="font-mono text-xs bg-background/80 border-input/80 rounded-xl h-10 max-w-xl shadow-inner"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => copyToClipboard(indexNowApiKey, "IndexNow Key")}
                    className="h-10 rounded-xl gap-1.5 text-xs font-bold border-border/70"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleChangeKey}
                    className="h-10 rounded-xl gap-1.5 text-xs font-bold border-sky-500/30 text-sky-600 dark:text-sky-400 hover:bg-sky-500/10"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Regenerate Key
                  </Button>
                </div>
              </div>

              {/* Key Location Verification */}
              <div className="space-y-2 pt-2 border-t border-border/40">
                <Label className="text-xs font-bold text-foreground">Key Location Verification URL:</Label>
                <p className="text-xs text-muted-foreground">
                  Clicking &quot;Check Key&quot; pings the public endpoint to confirm it returns the exact API key text required by crawlers.
                </p>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                  <div className="px-4 py-2.5 rounded-xl bg-muted/40 border border-border/60 text-xs font-mono text-foreground flex-1 break-all">
                    {`${siteUrl.replace(/\/$/, "")}/${indexNowApiKey}.txt`}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCheckKey}
                    disabled={isCheckingKey}
                    className="h-10 rounded-xl gap-1.5 text-xs font-bold border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                  >
                    {isCheckingKey ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ExternalLink className="h-3.5 w-3.5" />
                    )}
                    Check Key
                  </Button>
                </div>
              </div>

              {/* Save Settings */}
              <div className="pt-3 border-t border-border/40">
                <Button
                  type="button"
                  onClick={handleSaveSettings}
                  disabled={isSavingSettings}
                  className="h-11 px-6 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-extrabold text-xs shadow-md shadow-primary/20 gap-2"
                >
                  {isSavingSettings ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" /> Saving Changes...
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4" /> Save IndexNow Configuration
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── 4. INDEXNOW HISTORY TAB ──────────────────────────── */}
        <TabsContent value="history" className="space-y-6">
          <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
            <CardHeader className="pb-4 border-b border-border/40 bg-muted/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="text-lg font-black flex items-center gap-2">
                  <History className="h-5 w-5 text-purple-500" />
                  <span>Submission History & Audit Telemetry</span>
                </CardTitle>
                <CardDescription className="text-xs font-medium text-muted-foreground mt-0.5">
                  Audit log of recent automated and manual search engine indexing dispatches.
                </CardDescription>
              </div>

              {history.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsClearHistoryDialogOpen(true)}
                  className="h-9 rounded-xl text-xs text-rose-500 border-rose-500/30 hover:bg-rose-500/10 gap-1.5 font-bold self-start sm:self-auto"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear History
                </Button>
              )}
            </CardHeader>

            <CardContent className="p-5 sm:p-6 space-y-4">
              {/* Filter controls */}
              <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <div className="relative flex-1">
                  <Input
                    placeholder="Search history by URL or action..."
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    className="h-10 rounded-xl bg-background/80 text-xs"
                  />
                </div>

                <div className="flex gap-1 p-1 bg-muted/50 rounded-xl border border-border/60 shrink-0">
                  {(["all", "Google API", "IndexNow"] as const).map((type) => (
                    <button
                      key={type}
                      onClick={() => setHistoryTypeFilter(type)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                        historyTypeFilter === type
                          ? "bg-card text-foreground shadow-sm border border-border/70"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {type === "all" ? "All Protocols" : type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Table */}
              {filteredHistory.length === 0 ? (
                <div className="text-center py-14 border border-dashed border-border/70 rounded-2xl bg-muted/10">
                  <History className="h-10 w-10 text-muted-foreground/40 mx-auto mb-2" />
                  <p className="text-sm font-bold text-foreground">No submission records found</p>
                  <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                    Submissions made via the Console or automatically during publishing will appear here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto border border-border/60 rounded-2xl shadow-inner">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-muted/40 border-b border-border/60 text-muted-foreground uppercase text-[10px] font-black tracking-wider">
                      <tr>
                        <th className="py-3 px-4">Timestamp</th>
                        <th className="py-3 px-4">Dispatched URL</th>
                        <th className="py-3 px-4">Protocol</th>
                        <th className="py-3 px-4">Response Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {filteredHistory.map((item, idx) => (
                        <tr key={item.id || idx} className="hover:bg-muted/20 transition-colors">
                          <td className="py-3 px-4 font-mono text-[11px] whitespace-nowrap text-muted-foreground">
                            {item.time || "—"}
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] max-w-sm truncate text-foreground">
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noreferrer"
                              className="hover:underline text-blue-500 font-semibold"
                            >
                              {item.url}
                            </a>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                item.type === "Google API"
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20"
                              }`}
                            >
                              {item.action || item.type}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center gap-1 font-bold ${
                                item.status === "Success"
                                  ? "text-emerald-600 dark:text-emerald-400"
                                  : "text-rose-500"
                              }`}
                            >
                              {item.status === "Success" ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <AlertCircle className="h-3.5 w-3.5" />
                              )}
                              {item.status} ({item.responseCode || 200})
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ── Clear History Dialog ── */}
      <Dialog open={isClearHistoryDialogOpen} onOpenChange={setIsClearHistoryDialogOpen}>
        <DialogContent className="max-w-md rounded-3xl border border-border/70 bg-card p-6 shadow-2xl">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-black text-foreground">
                  Clear Submission History?
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  This will purge all previous URL dispatch receipts and audit records.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <p className="text-sm text-muted-foreground leading-relaxed">
            Are you sure you want to clear the entire IndexNow & Google Indexing log? This action cannot be reversed.
          </p>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border/60">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsClearHistoryDialogOpen(false)}
              className="h-9 rounded-xl text-xs font-bold border-border/70"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleClearHistory}
              className="h-9 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Confirm Clear
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InstantIndexingPage;
