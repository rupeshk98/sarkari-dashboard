"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Zap, Send, Key, History, CheckCircle2, AlertCircle, RefreshCw, ExternalLink, ShieldCheck, Sparkles, Trash2, FileText, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { AppLayout } from "@/components/layout/AppLayout";

export default function InstantIndexingPage() {
  const [activeTab, setActiveTab] = useState("console");
  const [urlsText, setUrlsText] = useState("");
  const [actionType, setActionType] = useState<"indexnow" | "google_update" | "google_delete">("indexnow");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiResponse, setApiResponse] = useState<any>(null);

  // Settings State
  const [siteUrl, setSiteUrl] = useState("https://www.fastsarkarialert.com");
  const [indexNowApiKey, setIndexNowApiKey] = useState("2463a9b61c8a4d09abc0dbf1ca7d0cc9");
  const [indexNowAutoSubmitPosts, setIndexNowAutoSubmitPosts] = useState(true);
  const [indexNowAutoSubmitPages, setIndexNowAutoSubmitPages] = useState(true);
  const [indexNowAutoSubmitMedia, setIndexNowAutoSubmitMedia] = useState(false);

  const [googleIndexingServiceAccountJson, setGoogleIndexingServiceAccountJson] = useState("");
  const [googleIndexingAutoSubmit, setGoogleIndexingAutoSubmit] = useState(false);

  const [history, setHistory] = useState<any[]>([]);
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isCheckingKey, setIsCheckingKey] = useState(false);

  // Load Settings & History
  const loadIndexingData = async () => {
    try {
      const res = await fetch("/api/instant-indexing");
      if (res.ok) {
        const data = await res.json();
        setSiteUrl(data.siteUrl || "https://www.fastsarkarialert.com");
        setIndexNowApiKey(data.indexNowApiKey || "2463a9b61c8a4d09abc0dbf1ca7d0cc9");
        setIndexNowAutoSubmitPosts(data.indexNowAutoSubmitPosts ?? true);
        setIndexNowAutoSubmitPages(data.indexNowAutoSubmitPages ?? true);
        setIndexNowAutoSubmitMedia(data.indexNowAutoSubmitMedia ?? false);
        setGoogleIndexingServiceAccountJson(data.googleIndexingServiceAccountJson || "");
        setGoogleIndexingAutoSubmit(data.googleIndexingAutoSubmit ?? false);
        setHistory(data.history || []);
      }
    } catch (err) {
      console.error("Failed to load Instant Indexing settings:", err);
    } finally {
      setIsLoadingSettings(false);
    }
  };

  useEffect(() => {
    loadIndexingData();
  }, []);

  // Pre-fill siteUrl into Console Textarea if empty
  useEffect(() => {
    if (!urlsText && siteUrl) {
      setUrlsText(`${siteUrl}/`);
    }
  }, [siteUrl]);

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
      const googleAction = actionType === "google_delete" ? "URL_DELETED" : "URL_UPDATED";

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
        toast.success(data.message || "URLs successfully submitted to search engines!");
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
        toast.success("Instant Indexing settings saved successfully!");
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
        toast.success(`Verification Successful! Response: "${data.responseBody}"`);
        window.open(data.url, "_blank");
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
        toast.success("Submission history cleared!");
      }
    } catch {
      toast.error("Failed to clear history");
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6 max-w-5xl mx-auto pb-12">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/50 pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
              <Zap className="h-6 w-6 text-amber-500 fill-amber-500/20" /> Instant Indexing
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Notify Google, Bing, Yandex, Seznam, and Naver instantly when URLs are created, updated, or removed.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" /> Rank Math SEO Compliant
            </span>
          </div>
        </div>

        {/* Tabs Container */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full space-y-6">
          <TabsList className="bg-muted/60 border border-border/40 p-1 rounded-xl flex-wrap h-auto gap-1">
            <TabsTrigger value="console" className="gap-2 px-4 rounded-lg data-[state=active]:bg-background/80 data-[state=active]:shadow-xs cursor-pointer text-xs font-semibold">
              <Send className="h-4 w-4 text-sky-500" /> Console
            </TabsTrigger>
            <TabsTrigger value="google-api" className="gap-2 px-4 rounded-lg data-[state=active]:bg-background/80 data-[state=active]:shadow-xs cursor-pointer text-xs font-semibold">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Google API Settings
            </TabsTrigger>
            <TabsTrigger value="indexnow-api" className="gap-2 px-4 rounded-lg data-[state=active]:bg-background/80 data-[state=active]:shadow-xs cursor-pointer text-xs font-semibold">
              <Key className="h-4 w-4 text-amber-500" /> IndexNow API Settings
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-2 px-4 rounded-lg data-[state=active]:bg-background/80 data-[state=active]:shadow-xs cursor-pointer text-xs font-semibold">
              <History className="h-4 w-4 text-purple-500" /> IndexNow History
            </TabsTrigger>
          </TabsList>

          {/* ── 1. CONSOLE TAB ────────────────────────────────────── */}
          <TabsContent value="console" className="space-y-6">
            <Card className="border-border/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Send className="h-4 w-4 text-sky-500" /> Console
                </CardTitle>
                <CardDescription className="text-xs">
                  To use the Google Indexing API, please navigate to the Google API Settings tab and configure the API.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-foreground">
                    URLs (one per line, up to 100 for Google and 10,000 for IndexNow):
                  </Label>
                  <Textarea
                    value={urlsText}
                    onChange={(e) => setUrlsText(e.target.value)}
                    rows={6}
                    placeholder={`https://www.fastsarkarialert.com/\nhttps://www.fastsarkarialert.com/post/example-job-post`}
                    className="font-mono text-xs bg-muted/20 border-border/60"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-foreground">Action:</Label>
                  <div className="space-y-2 pt-1">
                    <label className="flex items-center gap-2.5 cursor-pointer text-xs font-medium text-foreground hover:text-primary">
                      <input
                        type="radio"
                        name="actionType"
                        checked={actionType === "indexnow"}
                        onChange={() => setActionType("indexnow")}
                        className="h-4 w-4 text-primary accent-primary"
                      />
                      <span>IndexNow: Submit URL (Bing, Yandex, Seznam, Naver)</span>
                    </label>

                    <label className="flex items-center gap-2.5 cursor-pointer text-xs font-medium text-foreground hover:text-primary">
                      <input
                        type="radio"
                        name="actionType"
                        checked={actionType === "google_update"}
                        onChange={() => setActionType("google_update")}
                        className="h-4 w-4 text-primary accent-primary"
                      />
                      <span>Google API: Publish / Update URL (URL_UPDATED)</span>
                    </label>

                    <label className="flex items-center gap-2.5 cursor-pointer text-xs font-medium text-foreground hover:text-primary">
                      <input
                        type="radio"
                        name="actionType"
                        checked={actionType === "google_delete"}
                        onChange={() => setActionType("google_delete")}
                        className="h-4 w-4 text-primary accent-primary"
                      />
                      <span>Google API: Remove / Delete URL (URL_DELETED)</span>
                    </label>
                  </div>
                </div>

                <div>
                  <Button
                    type="button"
                    onClick={handleSendToApi}
                    disabled={isSubmitting}
                    className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xs h-9 px-5 gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="h-4 w-4 animate-spin" /> Submitting to Search Engines...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" /> Send to API
                      </>
                    )}
                  </Button>
                </div>

                {/* API Response Output Box */}
                {apiResponse && (
                  <div
                    className={`p-4 rounded-xl border ${apiResponse.success
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-950 dark:text-emerald-200"
                        : "bg-red-500/10 border-red-500/30 text-red-950 dark:text-red-200"
                      } space-y-2`}
                  >
                    <div className="flex items-center gap-2 text-xs font-bold">
                      {apiResponse.success ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <AlertCircle className="h-4 w-4 text-red-500" />
                      )}
                      <span>{apiResponse.message || (apiResponse.success ? "Success" : "Submission Failed")}</span>
                    </div>
                    {apiResponse.code && (
                      <p className="text-[11px] font-mono opacity-80">HTTP Response Code: {apiResponse.code}</p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── 2. GOOGLE API SETTINGS TAB ───────────────────────── */}
          <TabsContent value="google-api" className="space-y-6">
            <Card className="border-border/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Google API Settings
                </CardTitle>
                <CardDescription className="text-xs">
                  Configure Google Cloud Service Account API key for real-time indexing in Google Search Console.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-foreground">
                    Google Service Account JSON Key:
                  </Label>
                  <Textarea
                    value={googleIndexingServiceAccountJson}
                    onChange={(e) => setGoogleIndexingServiceAccountJson(e.target.value)}
                    rows={8}
                    placeholder={`Paste contents of your Google Service Account JSON file...\n{\n  "type": "service_account",\n  "project_id": "...",\n  "private_key_id": "...",\n  "private_key": "-----BEGIN PRIVATE KEY-----\\n...",\n  "client_email": "indexing-service@project.iam.gserviceaccount.com"\n}`}
                    className="font-mono text-xs bg-muted/20 border-border/60"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Create a Service Account in Google Cloud Console, assign Indexing API permissions, and add the service account email as an Owner in Google Search Console.
                  </p>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <Checkbox
                    id="googleAuto"
                    checked={googleIndexingAutoSubmit}
                    onCheckedChange={(checked) => setGoogleIndexingAutoSubmit(Boolean(checked))}
                  />
                  <label htmlFor="googleAuto" className="text-xs font-medium cursor-pointer text-foreground">
                    Submit Posts & Articles to Google Indexing API automatically when published or updated
                  </label>
                </div>

                <div className="pt-2 border-t border-border/40">
                  <Button
                    type="button"
                    onClick={handleSaveSettings}
                    disabled={isSavingSettings}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-9 px-5 gap-2"
                  >
                    {isSavingSettings ? "Saving Settings..." : "Save Settings"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── 3. INDEXNOW API SETTINGS TAB ─────────────────────── */}
          <TabsContent value="indexnow-api" className="space-y-6">
            <Card className="border-border/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Key className="h-4 w-4 text-amber-500" /> IndexNow API Settings
                </CardTitle>
                <CardDescription className="text-xs">
                  The IndexNow API allows you to submit URLs directly to Bing, Yandex, Seznam, and Naver for instant indexing.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Submit Posts IndexNow Checkboxes */}
                <div className="space-y-3">
                  <Label className="text-xs font-bold text-foreground">Submit Posts IndexNow:</Label>
                  <p className="text-xs text-muted-foreground">
                    Submit posts from these post types automatically to the IndexNow API when a post is published or edited.
                  </p>
                  <div className="space-y-2 pt-1">
                    <label className="flex items-center gap-2.5 cursor-pointer text-xs font-medium text-foreground">
                      <Checkbox
                        checked={indexNowAutoSubmitPosts}
                        onCheckedChange={(c) => setIndexNowAutoSubmitPosts(Boolean(c))}
                      />
                      <span>Posts (Jobs, Admit Cards, Results, Syllabus, Answer Keys, etc.)</span>
                    </label>

                    <label className="flex items-center gap-2.5 cursor-pointer text-xs font-medium text-foreground">
                      <Checkbox
                        checked={indexNowAutoSubmitPages}
                        onCheckedChange={(c) => setIndexNowAutoSubmitPages(Boolean(c))}
                      />
                      <span>Pages</span>
                    </label>

                    <label className="flex items-center gap-2.5 cursor-pointer text-xs font-medium text-foreground">
                      <Checkbox
                        checked={indexNowAutoSubmitMedia}
                        onCheckedChange={(c) => setIndexNowAutoSubmitMedia(Boolean(c))}
                      />
                      <span>Media</span>
                    </label>
                  </div>
                </div>

                {/* API Key Input + Change Key */}
                <div className="space-y-2 pt-2 border-t border-border/40">
                  <Label className="text-xs font-bold text-foreground">API Key:</Label>
                  <p className="text-xs text-muted-foreground">
                    The IndexNow API key proves ownership of the site. It is generated automatically. You can change the key if it becomes known to third parties.
                  </p>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                    <Input
                      value={indexNowApiKey}
                      onChange={(e) => setIndexNowApiKey(e.target.value)}
                      className="font-mono text-xs bg-muted/20 border-border/60 max-w-xl"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleChangeKey}
                      className="h-9 gap-1.5 text-xs font-semibold border-sky-500/30 text-sky-600 hover:bg-sky-500/10"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Change Key
                    </Button>
                  </div>
                </div>

                {/* API Key Location + Check Key */}
                <div className="space-y-2 pt-2 border-t border-border/40">
                  <Label className="text-xs font-bold text-foreground">API Key Location:</Label>
                  <p className="text-xs text-muted-foreground">
                    Use the Check Key button to verify that the key is accessible for search engines. Clicking on it should open the key file in your browser and show the API key.
                  </p>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                    <div className="px-3 py-2 rounded-lg bg-muted/40 border border-border/50 text-xs font-mono text-foreground flex-1 break-all">
                      {`${siteUrl.replace(/\/$/, "")}/${indexNowApiKey}.txt`}
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleCheckKey}
                      disabled={isCheckingKey}
                      className="h-9 gap-1.5 text-xs font-semibold border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10"
                    >
                      {isCheckingKey ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <ExternalLink className="h-3.5 w-3.5" />}
                      Check Key
                    </Button>
                  </div>
                </div>

                <div className="pt-3 border-t border-border/40">
                  <Button
                    type="button"
                    onClick={handleSaveSettings}
                    disabled={isSavingSettings}
                    className="bg-primary text-primary-foreground hover:bg-primary/90 font-bold text-xs h-9 px-5"
                  >
                    {isSavingSettings ? "Saving Changes..." : "Save Changes"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── 4. INDEXNOW HISTORY TAB ──────────────────────────── */}
          <TabsContent value="history" className="space-y-6">
            <Card className="border-border/60">
              <CardHeader className="pb-3 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    <History className="h-4 w-4 text-purple-500" /> IndexNow History
                  </CardTitle>
                  <CardDescription className="text-xs mt-0.5">
                    Here you can see a list of the most recent IndexNow and Google API URL submissions, and their status.
                  </CardDescription>
                </div>
                {history.length > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleClearHistory}
                    className="h-8 text-xs text-red-500 border-red-500/30 hover:bg-red-500/10 gap-1 font-semibold"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Clear History
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                {history.length === 0 ? (
                  <div className="text-center py-10 border border-dashed border-border/60 rounded-xl bg-muted/10">
                    <History className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
                    <p className="text-xs text-muted-foreground font-medium">No submissions yet.</p>
                    <p className="text-[11px] text-muted-foreground/70 mt-0.5">
                      Submissions made via the Console or automatically on publish will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto border border-border/50 rounded-xl">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-muted/40 border-b border-border/50 text-muted-foreground uppercase text-[10px] font-bold">
                        <tr>
                          <th className="py-2.5 px-4">Time</th>
                          <th className="py-2.5 px-4">URL</th>
                          <th className="py-2.5 px-4">Submission / Target</th>
                          <th className="py-2.5 px-4">Response Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/40">
                        {history.map((item, idx) => (
                          <tr key={item.id || idx} className="hover:bg-muted/20 transition-colors">
                            <td className="py-2.5 px-4 font-mono text-[11px] whitespace-nowrap text-muted-foreground">
                              {item.time || "—"}
                            </td>
                            <td className="py-2.5 px-4 font-mono text-[11px] max-w-xs truncate text-foreground">
                              <a href={item.url} target="_blank" rel="noreferrer" className="hover:underline text-primary">
                                {item.url}
                              </a>
                            </td>
                            <td className="py-2.5 px-4">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${item.type === "Google API"
                                  ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                                  : "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                                }`}>
                                {item.action || item.type}
                              </span>
                            </td>
                            <td className="py-2.5 px-4">
                              <span className={`inline-flex items-center gap-1 font-bold ${item.status === "Success" ? "text-emerald-500" : "text-red-500"
                                }`}>
                                {item.status === "Success" ? <Check className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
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
      </div>
    </AppLayout>
  );
}
