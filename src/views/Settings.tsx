"use client";

import { useState, useEffect } from "react";
import {
  Globe,
  Bell,
  Shield,
  Palette,
  Save,
  ShieldCheck,
  Monitor,
  Search,
  FileText,
  ChevronDown,
  ChevronUp,
  Layers,
  GraduationCap,
  Briefcase,
  MapPin,
  Megaphone,
  LayoutGrid,
  Code,
  Smartphone,
  QrCode,
  CheckCircle2,
  Sliders,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

const DEFAULT_LANDING_PAGES = [
  { key: "home", label: "Home Page", path: "/", defaultTitle: "Fast Sarkari Alert - Latest Government Jobs 2026", defaultDesc: "Get latest updates on Sarkari Naukri, Government Jobs, Admit Cards, Results, and Answer Keys." },
  { key: "admitCard", label: "Admit Card Page", path: "/admit-card", defaultTitle: "Admit Card - Download Government Exam Hall Tickets", defaultDesc: "Download latest admit cards and hall tickets for central and state government exams." },
  { key: "result", label: "Results Page", path: "/results", defaultTitle: "Sarkari Result - Latest Exam Results & Cut-Off Marks", defaultDesc: "Check latest Sarkari results, merit lists, and cut-off marks for competitive government exams." },
  { key: "syllabus", label: "Syllabus Page", path: "/syllabus", defaultTitle: "Exam Syllabus - Download Official Exam Pattern & PDF", defaultDesc: "Download official exam syllabus, exam pattern, and scheme of examination." },
  { key: "answerKey", label: "Answer Key Page", path: "/answer-key", defaultTitle: "Answer Key - Download Official Answer Keys & Response Sheet", defaultDesc: "Download official answer keys and response sheets for government recruitment exams." },
  { key: "admission", label: "Admission Page", path: "/admission", defaultTitle: "Admission Notifications - School, College & Entrance Exams", defaultDesc: "Latest admission forms, counseling schedules, and entrance exam updates across India." },
  { key: "universityUpdate", label: "University Updates Page", path: "/university-update", defaultTitle: "University Updates - Exam Time Table & Results", defaultDesc: "Latest university exam notifications, date sheets, time tables, and result updates." },
  { key: "latestUpdates", label: "Latest Updates Page", path: "/latest-updates", defaultTitle: "Latest Updates - Govt Job News & Notifications", defaultDesc: "Real-time government job updates, notifications, and competitive examination news." },
];

const DEFAULT_HUB_PAGES = [
  { key: "categories", label: "Categories Hub", path: "/categories", defaultTitle: "All Job Categories - Browse Govt Vacancies", defaultDesc: "Browse all government job categories including Bank, Railway, SSC, UPSC, Defense, and Medical." },
  { key: "educationLevels", label: "Education Levels Hub", path: "/education-levels", defaultTitle: "Govt Jobs by Education Qualification", defaultDesc: "Find government job vacancies based on your education level: 8th, 10th, 12th, ITI, Diploma, B.Tech, Graduate." },
  { key: "designations", label: "Designations Hub", path: "/designations", defaultTitle: "Government Jobs by Designation / Post", defaultDesc: "Explore government job opportunities organized by post and designation across India." },
  { key: "states", label: "States Hub", path: "/states", defaultTitle: "State-wise Government Jobs - India", defaultDesc: "Search government job notifications for all states across India." },
];

const DEFAULT_EDUCATION_PAGES = [
  { key: "10th-pass", label: "10th Pass Jobs", path: "/10th-pass", defaultTitle: "10th Pass Govt Jobs 2026", defaultDesc: "Government jobs for 10th pass candidates including constable, peon, and staff." },
  { key: "12th-pass", label: "12th Pass Jobs", path: "/12th-pass", defaultTitle: "12th Pass Govt Jobs 2026", defaultDesc: "Clerk, assistant, and junior positions for 12th pass students." },
  { key: "8th-pass", label: "8th Pass Jobs", path: "/8th-pass", defaultTitle: "8th Pass Govt Jobs 2026", defaultDesc: "Government job vacancies for candidates who completed 8th standard." },
  { key: "btech", label: "B.Tech / B.E Jobs", path: "/btech", defaultTitle: "B.Tech & B.E Govt Jobs 2026", defaultDesc: "Technical officer and engineer positions in government departments & PSUs." },
  { key: "bcom", label: "B.Com Jobs", path: "/bcom", defaultTitle: "B.Com Govt Jobs 2026", defaultDesc: "Accountant, auditor, and finance positions for B.Com graduates." },
  { key: "diploma", label: "Diploma Jobs", path: "/diploma", defaultTitle: "Diploma Govt Jobs 2026", defaultDesc: "Engineering diploma holder vacancies in PSUs and government organisations." },
  { key: "iti", label: "ITI Jobs", path: "/iti", defaultTitle: "ITI Govt Jobs 2026", defaultDesc: "Trade-specific government jobs for ITI certificate holders." },
  { key: "graduate", label: "Any Graduate Jobs", path: "/graduate", defaultTitle: "Graduate Govt Jobs 2026", defaultDesc: "General graduate level positions across central and state departments." },
  { key: "post-graduate", label: "Post Graduate Jobs", path: "/post-graduate", defaultTitle: "Post Graduate Govt Jobs 2026", defaultDesc: "Specialized officer and senior level positions requiring postgraduate degrees." },
];

const DEFAULT_INFO_PAGES = [
  { key: "latestBlog", label: "Latest Blog Page", path: "/latest-blog", defaultTitle: "Sarkari Career Blog - Guidance & Tips", defaultDesc: "Read competitive exam preparation guides, career tips, and job news." },
  { key: "aboutUs", label: "About Us Page", path: "/about-us", defaultTitle: "About Us - Fast Sarkari Alert", defaultDesc: "Learn about Fast Sarkari Alert, your trusted portal for government job updates." },
  { key: "contactUs", label: "Contact Us Page", path: "/contact-us", defaultTitle: "Contact Us - Fast Sarkari Alert", defaultDesc: "Get in touch with Fast Sarkari Alert team for queries or feedback." },
  { key: "disclaimer", label: "Disclaimer Page", path: "/disclaimer", defaultTitle: "Disclaimer - Fast Sarkari Alert", defaultDesc: "Official disclaimer policies for Fast Sarkari Alert website content." },
  { key: "privacyPolicy", label: "Privacy Policy Page", path: "/privacy-policy", defaultTitle: "Privacy Policy - Fast Sarkari Alert", defaultDesc: "Privacy policy detailing data protection at Fast Sarkari Alert." },
  { key: "termsConditions", label: "Terms & Conditions Page", path: "/terms-conditions", defaultTitle: "Terms & Conditions - Fast Sarkari Alert", defaultDesc: "Terms of service and usage conditions for visitors." },
];

const SettingsPage = () => {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const { data: session, isPending: sessionLoading } = authClient.useSession();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!sessionLoading && session && (session.user as any)?.role === "author") {
      router.push("/");
    }
  }, [session, sessionLoading, router]);

  // Active Sessions States
  const [sessions, setSessions] = useState<any[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState("");
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionToRevoke, setSessionToRevoke] = useState<string | null>(null);
  const [revokeLoading, setRevokeLoading] = useState(false);
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);

  const loadSessions = async () => {
    try {
      const res = await fetch("/api/users/sessions");
      if (res.ok) {
        const data = await res.json();
        setSessions(data.sessions || []);
        setCurrentSessionId(data.currentSessionId || "");
      }
    } catch (err) {
      console.error("Failed to load sessions:", err);
    } finally {
      setSessionsLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleRevokeClick = (sessionId: string) => {
    setSessionToRevoke(sessionId);
    setRevokeDialogOpen(true);
  };

  const confirmRevokeSession = async (targetId?: string) => {
    const idToRevoke = targetId || sessionToRevoke;
    if (!idToRevoke) return;
    const isCurrent = idToRevoke === currentSessionId;
    setRevokeLoading(true);
    try {
      const res = await fetch(`/api/users/sessions?id=${idToRevoke}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Session terminated successfully");
        setRevokeDialogOpen(false);
        setSessionToRevoke(null);
        if (isCurrent) {
          await authClient.signOut();
          router.push("/login");
        } else {
          await loadSessions();
        }
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to revoke session");
      }
    } catch (err) {
      console.error(err);
      toast.error("An error occurred while terminating session");
    } finally {
      setRevokeLoading(false);
    }
  };

  const [siteName, setSiteName] = useState('Fast Sarkari Alert');
  const [siteLogo, setSiteLogo] = useState('https://ik.imagekit.io/ju7t0vyvd/sarkariresult/logo.webp?updatedAt=1785274075146');
  const [siteFavicon, setSiteFavicon] = useState('https://ik.imagekit.io/ju7t0vyvd/sarkariresult/favicon_RShF6ekMa.ico?updatedAt=1785403858968');
  const [logoWidth, setLogoWidth] = useState(48);
  const [logoHeight, setLogoHeight] = useState(48);
  const [allowUserRegistration, setAllowUserRegistration] = useState(true);
  const [siteDescription, setSiteDescription] = useState('Your trusted source for government job notifications, admit cards, results, and more.');
  const [contactEmail, setContactEmail] = useState('fastsarkarialert@gmail.com');
  const [telegramLink, setTelegramLink] = useState('');
  const [whatsappLink, setWhatsappLink] = useState('');
  const [seoTitle, setSeoTitle] = useState('Fast Sarkari Alert - Latest Government Jobs 2026');
  const [seoDescription, setSeoDescription] = useState('Get latest updates on Sarkari Naukri, Government Jobs, Admit Cards, Results, and Answer Keys.');
  const [emailSubscriptionLink, setEmailSubscriptionLink] = useState('');

  const [emailNotifications, setEmailNotifications] = useState(true);
  const [newJobAlerts, setNewJobAlerts] = useState(true);

  // Ad Codes & Ad Inserter Blocks State
  const [adsEnabled, setAdsEnabled] = useState(true);
  const [adsToggleSaving, setAdsToggleSaving] = useState(false);
  const [adHeaderCode, setAdHeaderCode] = useState('');
  const [adSidebarCode, setAdSidebarCode] = useState('');
  const [adContentTopCode, setAdContentTopCode] = useState('');
  const [adContentBottomCode, setAdContentBottomCode] = useState('');
  const [adContentMiddleCode, setAdContentMiddleCode] = useState('');
  const [adContentMiddle2Code, setAdContentMiddle2Code] = useState('');
  const [adInserterBlocks, setAdInserterBlocks] = useState<any[]>(
    Array.from({ length: 16 }, (_, i) => ({
      id: i + 1,
      name: `Block ${i + 1}`,
      code: "",
      insertion: "Disabled",
      alignment: "Default",
      paragraphNumber: "1",
      selector: "",
      showInPosts: true,
      showInPages: false,
      showInHomepage: false,
      showInSearch: false,
      showInCategories: false,
      showInTags: false,
    }))
  );
  const [selectedAdBlockId, setSelectedAdBlockId] = useState<number>(1);

  // Page-by-Page SEO State
  const [pageSeo, setPageSeo] = useState<Record<string, { title?: string; description?: string; keywords?: string }>>({});
  const [expandedSection, setExpandedSection] = useState<string>("Main Landing Pages");

  const [dbCategories, setDbCategories] = useState<any[]>([]);
  const [dbStates, setDbStates] = useState<any[]>([]);
  const [dbEducations, setDbEducations] = useState<any[]>([]);
  const [dbDesignations, setDbDesignations] = useState<any[]>([]);

  useEffect(() => {
    const loadSettingsAndMetadata = async () => {
      try {
        const [settingsRes, catRes, stRes, eduRes, desRes] = await Promise.allSettled([
          fetch("/api/settings"),
          fetch("/api/public/categories"),
          fetch("/api/public/states"),
          fetch("/api/public/educations"),
          fetch("/api/public/designations"),
        ]);

        if (settingsRes.status === "fulfilled" && settingsRes.value.ok) {
          const data = await settingsRes.value.json();
          if (data.siteName) setSiteName(data.siteName);
          if (data.siteLogo !== undefined) setSiteLogo(data.siteLogo || "");
          if (data.siteFavicon !== undefined) setSiteFavicon(data.siteFavicon || "");
          if (data.logoWidth !== undefined) setLogoWidth(Number(data.logoWidth) || 48);
          if (data.logoHeight !== undefined) setLogoHeight(Number(data.logoHeight) || 48);
          if (data.allowUserRegistration !== undefined) setAllowUserRegistration(Boolean(data.allowUserRegistration));
          if (data.contactEmail) setContactEmail(data.contactEmail);
          if (data.siteDescription) setSiteDescription(data.siteDescription);
          if (data.telegramLink !== undefined) {
            setTelegramLink(data.telegramLink || "");
            if (typeof window !== "undefined") localStorage.setItem("telegramLink", data.telegramLink || "");
          }
          if (data.whatsappLink !== undefined) {
            setWhatsappLink(data.whatsappLink || "");
            if (typeof window !== "undefined") localStorage.setItem("whatsappLink", data.whatsappLink || "");
          }
          if (data.seoTitle) setSeoTitle(data.seoTitle);
          if (data.seoDescription) setSeoDescription(data.seoDescription);
          if (data.emailSubscriptionLink !== undefined) setEmailSubscriptionLink(data.emailSubscriptionLink || "");
          if (data.pageSeo) setPageSeo(data.pageSeo);

          if (data.adsEnabled !== undefined) setAdsEnabled(data.adsEnabled !== false);
          if (data.adHeaderCode !== undefined) setAdHeaderCode(data.adHeaderCode || "");
          if (data.adSidebarCode !== undefined) setAdSidebarCode(data.adSidebarCode || "");
          if (data.adContentTopCode !== undefined) setAdContentTopCode(data.adContentTopCode || "");
          if (data.adContentBottomCode !== undefined) setAdContentBottomCode(data.adContentBottomCode || "");
          if (data.adContentMiddleCode !== undefined) setAdContentMiddleCode(data.adContentMiddleCode || "");
          if (data.adContentMiddle2Code !== undefined) setAdContentMiddle2Code(data.adContentMiddle2Code || "");
          if (Array.isArray(data.adInserterBlocks) && data.adInserterBlocks.length > 0) {
            setAdInserterBlocks(data.adInserterBlocks);
          }
        }

        if (catRes.status === "fulfilled" && catRes.value.ok) {
          const cats = await catRes.value.json();
          if (Array.isArray(cats)) setDbCategories(cats);
        }
        if (stRes.status === "fulfilled" && stRes.value.ok) {
          const sts = await stRes.value.json();
          if (Array.isArray(sts)) setDbStates(sts);
        }
        if (eduRes.status === "fulfilled" && eduRes.value.ok) {
          const edus = await eduRes.value.json();
          if (Array.isArray(edus)) setDbEducations(edus);
        }
        if (desRes.status === "fulfilled" && desRes.value.ok) {
          const des = await desRes.value.json();
          if (Array.isArray(des)) setDbDesignations(des);
        }
      } catch (err) {
        console.error("Failed to load settings or metadata:", err);
      }
    };
    loadSettingsAndMetadata();
  }, []);

  const pageSeoSections = [
    {
      category: "Main Landing Pages",
      icon: Globe,
      pages: DEFAULT_LANDING_PAGES,
    },
    {
      category: "Hub Listing Pages",
      icon: Layers,
      pages: DEFAULT_HUB_PAGES,
    },
    {
      category: "Category Pages",
      icon: Briefcase,
      pages: dbCategories.map((cat) => {
        const name = cat.slug === "latest-jobs" || cat.slug === "current-job"
          ? "Latest Jobs"
          : cat.name;

        return {
          key: cat.slug,
          label: `${name} Page`,
          path: `/${cat.slug}`,
          defaultTitle: `${name} Jobs 2026`,
          defaultDesc: cat.description || `Latest ${name} recruitment notifications, application forms, and updates.`,
        };
      }),
    },
    {
      category: "State Pages",
      icon: MapPin,
      pages: dbStates.map((st) => ({
        key: st.slug,
        label: `${st.name} State Jobs Page`,
        path: `/${st.slug}`,
        defaultTitle: `${st.name} Govt Jobs 2026`,
        defaultDesc: `Latest government job vacancies, admit cards, and exam results for ${st.name}.`,
      })),
    },
    {
      category: "Education Level Pages",
      icon: GraduationCap,
      pages: dbEducations.length > 0
        ? dbEducations.map((edu) => {
          const knownDefault = DEFAULT_EDUCATION_PAGES.find(
            (p) => p.key === edu.slug || p.key.toLowerCase() === edu.slug.toLowerCase()
          );
          return {
            key: edu.slug,
            label: `${edu.name} Jobs Page`,
            path: `/${edu.slug}`,
            defaultTitle: knownDefault?.defaultTitle || `${edu.name} Govt Jobs 2026`,
            defaultDesc: knownDefault?.defaultDesc || `Government job notifications for ${edu.name} qualified candidates across India.`,
          };
        })
        : DEFAULT_EDUCATION_PAGES,
    },
    {
      category: "Designation Pages",
      icon: Briefcase,
      pages: dbDesignations.map((d) => ({
        key: d.slug.endsWith("-jobs") ? d.slug : `${d.slug}-jobs`,
        label: `${d.name} Jobs Page`,
        path: d.slug.endsWith("-jobs") ? `/${d.slug}` : `/${d.slug}-jobs`,
        defaultTitle: `${d.name} Govt Jobs 2026`,
        defaultDesc: `Latest government recruitment notifications and vacancies for ${d.name} posts.`,
      })),
    },
    {
      category: "Information & Policy Pages",
      icon: FileText,
      pages: DEFAULT_INFO_PAGES,
    },
  ];

  const updatePageSeoField = (key: string, field: "title" | "description" | "keywords", value: string) => {
    setPageSeo((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: value,
      },
    }));
  };

  const updateSelectedBlockField = (field: string, value: any) => {
    setAdInserterBlocks((prev) =>
      prev.map((blk) =>
        blk.id === selectedAdBlockId ? { ...blk, [field]: value } : blk
      )
    );
  };

  const currentAdBlock = adInserterBlocks.find((b) => b.id === selectedAdBlockId) || {
    id: 1,
    name: "Block 1",
    code: "",
    insertion: "Disabled",
    alignment: "Default",
    paragraphNumber: "1",
    selector: "",
    showInPosts: true,
    showInPages: false,
    showInHomepage: false,
    showInSearch: false,
    showInCategories: false,
    showInTags: false,
  };

  const persistSettings = async (overrides: Record<string, unknown> = {}) => {
    const settingsData = {
      siteName,
      siteLogo,
      siteFavicon,
      logoWidth: Number(logoWidth),
      logoHeight: Number(logoHeight),
      allowUserRegistration,
      contactEmail,
      siteDescription,
      telegramLink,
      whatsappLink,
      seoTitle,
      seoDescription,
      emailSubscriptionLink,
      adsEnabled,
      adHeaderCode,
      adSidebarCode,
      adContentTopCode,
      adContentBottomCode,
      adContentMiddleCode,
      adContentMiddle2Code,
      adInserterBlocks,
      pageSeo,
      ...overrides,
    };

    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settingsData),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || "Failed to save settings");
    }

    if (typeof window !== "undefined") {
      localStorage.setItem("telegramLink", telegramLink || "");
      localStorage.setItem("whatsappLink", whatsappLink || "");
    }
  };

  const handleSave = async () => {
    try {
      await persistSettings();
      toast.success("Settings saved successfully!");
    } catch (err: any) {
      toast.error(err?.message || "An error occurred while saving settings");
    }
  };

  const handleToggleAds = async (nextEnabled: boolean) => {
    const previous = adsEnabled;
    setAdsEnabled(nextEnabled);
    setAdsToggleSaving(true);
    try {
      await persistSettings({ adsEnabled: nextEnabled });
      toast.success(
        nextEnabled
          ? "Frontend ads enabled and cache refreshed!"
          : "All frontend ads hidden and cache refreshed!"
      );
    } catch (err: any) {
      setAdsEnabled(previous);
      toast.error(err?.message || "Failed to update ads status");
    } finally {
      setAdsToggleSaving(false);
    }
  };

  if (!mounted || sessionLoading || (session && (session.user as any)?.role === "author")) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-3">
        <div className="h-10 w-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center shadow-xs">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
        <p className="text-xs font-medium text-muted-foreground animate-pulse">Loading settings...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {/* ── 1. Hero Header ─────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Sliders className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
              Settings
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Manage website branding, ad placements, page SEO, notifications, security, and account preferences
            </p>
          </div>
        </div>
        <Button
          onClick={handleSave}
          className="h-9 px-4 rounded-lg text-xs font-medium gap-1.5 shadow-none self-start sm:self-auto"
        >
          <Save className="h-3.5 w-3.5" /> Save Settings
        </Button>
      </div>

      <Tabs defaultValue="general" className="w-full space-y-6">
        <TabsList className="w-full h-auto bg-muted border border-border p-1 rounded-lg flex flex-wrap items-center justify-start gap-1">
          <TabsTrigger value="general" className="gap-1.5 px-3 py-1.5 rounded-md font-medium text-xs data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs transition-colors cursor-pointer">
            <Globe className="h-3.5 w-3.5" /> General
          </TabsTrigger>
          <TabsTrigger value="ad-inserter" className="gap-1.5 px-3 py-1.5 rounded-md font-medium text-xs data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs transition-colors cursor-pointer">
            <Megaphone className="h-3.5 w-3.5 text-muted-foreground" /> Ad Manager &amp; AdInserter
          </TabsTrigger>
          <TabsTrigger value="page-seo" className="gap-1.5 px-3 py-1.5 rounded-md font-medium text-xs data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs transition-colors cursor-pointer">
            <Search className="h-3.5 w-3.5" /> Page SEO Manager
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-1.5 px-3 py-1.5 rounded-md font-medium text-xs data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs transition-colors cursor-pointer">
            <Bell className="h-3.5 w-3.5" /> Notifications
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-1.5 px-3 py-1.5 rounded-md font-medium text-xs data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs transition-colors cursor-pointer">
            <Shield className="h-3.5 w-3.5" /> Security
          </TabsTrigger>
          <TabsTrigger value="sessions" className="gap-1.5 px-3 py-1.5 rounded-md font-medium text-xs data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-xs transition-colors cursor-pointer">
            <Monitor className="h-3.5 w-3.5" /> Active Sessions
          </TabsTrigger>
        </TabsList>

        {/* ── GENERAL SETTINGS TAB ───────────────────────── */}
        <TabsContent value="general" className="space-y-6 focus-visible:outline-none">
          <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-primary" />
                <CardTitle className="text-base font-semibold">Logo &amp; Branding Control</CardTitle>
              </div>
              <CardDescription>Manage website logo image URL and display dimensions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Website Logo Image URL</Label>
                <Input
                  value={siteLogo}
                  onChange={(e) => setSiteLogo(e.target.value)}
                  className="mt-1"
                  placeholder="https://ik.imagekit.io/..."
                />
              </div>
              {siteLogo && (
                <div className="flex items-center gap-3 p-3 rounded-lg border border-border/40 bg-muted/30">
                  <span className="text-xs font-semibold text-muted-foreground">Logo Preview:</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={siteLogo}
                    alt="Site Logo Preview"
                    style={{ width: `${logoWidth}px`, height: `${logoHeight}px` }}
                    className="object-contain rounded"
                  />
                </div>
              )}
              <div>
                <Label>Website Favicon Image URL (.ico, .png, .svg)</Label>
                <Input
                  value={siteFavicon}
                  onChange={(e) => setSiteFavicon(e.target.value)}
                  className="mt-1"
                  placeholder="https://ik.imagekit.io/.../favicon.png"
                />
              </div>
              {siteFavicon && (
                <div className="flex items-center gap-3 p-3 rounded-lg border border-border/40 bg-muted/30">
                  <span className="text-xs font-semibold text-muted-foreground">Favicon Preview:</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={siteFavicon}
                    alt="Site Favicon Preview"
                    className="w-8 h-8 object-contain rounded"
                  />
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Logo Display Width (px)</Label>
                  <Input
                    type="number"
                    value={logoWidth}
                    onChange={(e) => setLogoWidth(Number(e.target.value))}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Logo Display Height (px)</Label>
                  <Input
                    type="number"
                    value={logoHeight}
                    onChange={(e) => setLogoHeight(Number(e.target.value))}
                    className="mt-1"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-primary" />
                <CardTitle className="text-base font-semibold">Website Information</CardTitle>
              </div>
              <CardDescription>Set public portal details</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Site Name</Label>
                <Input value={siteName} onChange={(e) => setSiteName(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label>Site Description</Label>
                <Textarea value={siteDescription} onChange={(e) => setSiteDescription(e.target.value)} className="mt-1" rows={3} />
              </div>
              <div>
                <Label>Contact Email</Label>
                <Input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label>Telegram Channel Link</Label>
                <Input value={telegramLink} onChange={(e) => setTelegramLink(e.target.value)} className="mt-1" placeholder="https://t.me/..." />
              </div>
              <div>
                <Label>WhatsApp Group Link</Label>
                <Input value={whatsappLink} onChange={(e) => setWhatsappLink(e.target.value)} className="mt-1" placeholder="https://chat.whatsapp.com/..." />
              </div>
              <div>
                <Label>Email Subscription Form Link</Label>
                <Input value={emailSubscriptionLink} onChange={(e) => setEmailSubscriptionLink(e.target.value)} className="mt-1" placeholder="https://..." />
              </div>
            </CardContent>
            <CardFooter className="border-t border-border/40 pt-4 flex justify-end">
              <Button onClick={handleSave} className="gap-2 rounded-xl">
                <Save className="h-4 w-4" /> Save Settings
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        {/* ── AD MANAGER & ADINSERTER TAB ────────────────── */}
        <TabsContent value="ad-inserter" className="space-y-6 focus-visible:outline-none">
          {/* Quick Placement Ad Codes */}
          <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Megaphone className="h-4 w-4 text-amber-500" />
                    <CardTitle className="text-base font-semibold">Global Ad Placement Banner Codes</CardTitle>
                  </div>
                  <CardDescription className="mt-1">Paste Google AdSense or HTML ad scripts for major site locations</CardDescription>
                </div>

                <div className="flex items-center gap-2.5 self-start sm:self-auto px-3 py-1.5 rounded-xl border border-border/60 bg-background/80">
                  <span
                    className={`text-xs font-semibold ${
                      adsEnabled ? "text-emerald-500" : "text-muted-foreground"
                    }`}
                  >
                    {adsToggleSaving ? "Updating..." : adsEnabled ? "Ads Live" : "Ads Hidden"}
                  </span>
                  <Switch
                    checked={adsEnabled}
                    disabled={adsToggleSaving}
                    onCheckedChange={handleToggleAds}
                    aria-label="Toggle all frontend advertisements"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="font-semibold text-xs text-foreground">Header Banner Ad Code (Top Navigation)</Label>
                <Textarea
                  value={adHeaderCode}
                  onChange={(e) => setAdHeaderCode(e.target.value)}
                  className="font-mono text-xs mt-1"
                  rows={3}
                  placeholder="<!-- Paste AdSense Header Ad Script Here -->"
                />
              </div>

              <div>
                <Label className="font-semibold text-xs text-foreground">Sidebar Sticky Ad Code</Label>
                <Textarea
                  value={adSidebarCode}
                  onChange={(e) => setAdSidebarCode(e.target.value)}
                  className="font-mono text-xs mt-1"
                  rows={3}
                  placeholder="<!-- Paste Sidebar Ad Script Here -->"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="font-semibold text-xs text-foreground">Above Content Ad Code (Top of Post)</Label>
                  <Textarea
                    value={adContentTopCode}
                    onChange={(e) => setAdContentTopCode(e.target.value)}
                    className="font-mono text-xs mt-1"
                    rows={3}
                    placeholder="<!-- Paste Top Content Ad Script -->"
                  />
                </div>
                <div>
                  <Label className="font-semibold text-xs text-foreground">Below Content Ad Code (Bottom of Post)</Label>
                  <Textarea
                    value={adContentBottomCode}
                    onChange={(e) => setAdContentBottomCode(e.target.value)}
                    className="font-mono text-xs mt-1"
                    rows={3}
                    placeholder="<!-- Paste Bottom Content Ad Script -->"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="font-semibold text-xs text-foreground">Inside Content Middle Ad Code 1</Label>
                  <Textarea
                    value={adContentMiddleCode}
                    onChange={(e) => setAdContentMiddleCode(e.target.value)}
                    className="font-mono text-xs mt-1"
                    rows={3}
                    placeholder="<!-- Paste Middle Ad 1 -->"
                  />
                </div>
                <div>
                  <Label className="font-semibold text-xs text-foreground">Inside Content Middle Ad Code 2</Label>
                  <Textarea
                    value={adContentMiddle2Code}
                    onChange={(e) => setAdContentMiddle2Code(e.target.value)}
                    className="font-mono text-xs mt-1"
                    rows={3}
                    placeholder="<!-- Paste Middle Ad 2 -->"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Ad Inserter Pro 16 Blocks Manager */}
          <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <LayoutGrid className="h-4 w-4 text-primary" />
                <CardTitle className="text-base font-semibold">Ad Inserter Pro - 16 Block Insertion Manager</CardTitle>
              </div>
              <CardDescription>Configure dynamic in-article ad insertions across posts, pages, and categories</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Block Selection Tabs */}
              <div>
                <Label className="text-xs font-semibold mb-2 block text-muted-foreground">Select Ad Block (1 to 16)</Label>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {adInserterBlocks.map((blk) => (
                    <Button
                      key={blk.id}
                      type="button"
                      variant={blk.id === selectedAdBlockId ? "default" : "outline"}
                      onClick={() => setSelectedAdBlockId(blk.id)}
                      className="h-9 font-bold text-xs rounded-lg"
                    >
                      {blk.name || `Block ${blk.id}`}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Selected Block Settings Editor */}
              <div className="p-4 rounded-xl border border-border/60 bg-muted/20 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold flex items-center gap-2 text-foreground">
                    <Code className="h-4 w-4 text-primary" />
                    Configuring Block {currentAdBlock.id}: {currentAdBlock.name}
                  </h4>
                  <Input
                    value={currentAdBlock.name}
                    onChange={(e) => updateSelectedBlockField("name", e.target.value)}
                    className="w-44 h-8 text-xs font-semibold"
                    placeholder="Block Name"
                  />
                </div>

                {/* Ad Code */}
                <div>
                  <Label className="text-xs font-semibold">Ad Code (HTML / JavaScript / AdSense Script)</Label>
                  <Textarea
                    value={currentAdBlock.code || ""}
                    onChange={(e) => updateSelectedBlockField("code", e.target.value)}
                    className="font-mono text-xs mt-1"
                    rows={5}
                    placeholder="<!-- Paste Ad Code Here -->"
                  />
                </div>

                {/* Insertion & Alignment */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <Label className="text-xs font-semibold">Automatic Insertion</Label>
                    <select
                      value={currentAdBlock.insertion || "Disabled"}
                      onChange={(e) => updateSelectedBlockField("insertion", e.target.value)}
                      className="w-full mt-1 h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-xs"
                    >
                      <option value="Disabled">Disabled</option>
                      <option value="Before Header">Before Header</option>
                      <option value="Header">Header</option>
                      <option value="Before Post">Before Post</option>
                      <option value="After Post">After Post</option>
                      <option value="Before Paragraph">Before Paragraph</option>
                      <option value="After Paragraph">After Paragraph</option>
                      <option value="Between Posts">Between Posts</option>
                      <option value="Before Footer">Before Footer</option>
                      <option value="Footer">Footer</option>
                    </select>
                  </div>

                  <div>
                    <Label className="text-xs font-semibold">Paragraph Number</Label>
                    <Input
                      type="number"
                      value={currentAdBlock.paragraphNumber || "1"}
                      onChange={(e) => updateSelectedBlockField("paragraphNumber", e.target.value)}
                      className="mt-1 h-9 text-xs"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-semibold">Alignment</Label>
                    <select
                      value={currentAdBlock.alignment || "Default"}
                      onChange={(e) => updateSelectedBlockField("alignment", e.target.value)}
                      className="w-full mt-1 h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-xs"
                    >
                      <option value="Default">Default</option>
                      <option value="Left">Left</option>
                      <option value="Center">Center</option>
                      <option value="Right">Right</option>
                      <option value="Float Left">Float Left</option>
                      <option value="Float Right">Float Right</option>
                    </select>
                  </div>
                </div>

                {/* Visibility Display Toggles */}
                <div className="pt-3 border-t border-border/40">
                  <Label className="text-xs font-semibold text-muted-foreground block mb-3">Display Locations</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="flex items-center justify-between p-2 rounded-lg border border-border/40 bg-background">
                      <span className="text-xs font-medium">Show in Posts</span>
                      <Switch
                        checked={currentAdBlock.showInPosts !== false}
                        onCheckedChange={(val) => updateSelectedBlockField("showInPosts", val)}
                      />
                    </div>
                    <div className="flex items-center justify-between p-2 rounded-lg border border-border/40 bg-background">
                      <span className="text-xs font-medium">Show in Pages</span>
                      <Switch
                        checked={Boolean(currentAdBlock.showInPages)}
                        onCheckedChange={(val) => updateSelectedBlockField("showInPages", val)}
                      />
                    </div>
                    <div className="flex items-center justify-between p-2 rounded-lg border border-border/40 bg-background">
                      <span className="text-xs font-medium">Show in Homepage</span>
                      <Switch
                        checked={Boolean(currentAdBlock.showInHomepage)}
                        onCheckedChange={(val) => updateSelectedBlockField("showInHomepage", val)}
                      />
                    </div>
                    <div className="flex items-center justify-between p-2 rounded-lg border border-border/40 bg-background">
                      <span className="text-xs font-medium">Show in Search</span>
                      <Switch
                        checked={Boolean(currentAdBlock.showInSearch)}
                        onCheckedChange={(val) => updateSelectedBlockField("showInSearch", val)}
                      />
                    </div>
                    <div className="flex items-center justify-between p-2 rounded-lg border border-border/40 bg-background">
                      <span className="text-xs font-medium">Show in Categories</span>
                      <Switch
                        checked={Boolean(currentAdBlock.showInCategories)}
                        onCheckedChange={(val) => updateSelectedBlockField("showInCategories", val)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
            <CardFooter className="border-t border-border/40 pt-4 flex justify-end">
              <Button onClick={handleSave} className="gap-2 rounded-xl">
                <Save className="h-4 w-4" /> Save Ad Settings
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        {/* ── PAGE SEO MANAGER TAB ───────────────────────── */}
        <TabsContent value="page-seo" className="space-y-6 focus-visible:outline-none">
          <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Search className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base font-semibold">Page-by-Page SEO Metadata Manager</CardTitle>
                </div>
                <Button onClick={handleSave} size="sm" className="gap-1.5 rounded-lg text-xs">
                  <Save className="h-3.5 w-3.5" /> Save All SEO Settings
                </Button>
              </div>
              <CardDescription>
                Customize dynamic title tags, meta descriptions, and keywords for every individual page across your site.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {pageSeoSections.map((sec) => {
                const IconComponent = sec.icon;
                const isExpanded = expandedSection === sec.category;

                return (
                  <div key={sec.category} className="border border-border/60 rounded-xl overflow-hidden bg-card/40">
                    <button
                      type="button"
                      onClick={() => setExpandedSection(isExpanded ? "" : sec.category)}
                      className="w-full flex items-center justify-between p-4 bg-muted/30 hover:bg-muted/60 transition-colors text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-primary/10 text-primary">
                          <IconComponent className="h-4 w-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-foreground">{sec.category}</h3>
                          <span className="text-xs text-muted-foreground">{sec.pages.length} Pages Configurable</span>
                        </div>
                      </div>
                      {isExpanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                    </button>

                    {isExpanded && (
                      <div className="p-4 space-y-6 border-t border-border/40 divide-y divide-border/30">
                        {sec.pages.map((p) => {
                          const currentMeta = pageSeo[p.key] || {};
                          return (
                            <div key={p.key} className="pt-4 first:pt-0 space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-foreground flex items-center gap-2">
                                  <FileText className="h-3.5 w-3.5 text-primary" />
                                  {p.label}
                                </span>
                                <span className="text-[11px] font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded">
                                  {p.path}
                                </span>
                              </div>

                              <div className="space-y-2">
                                <Label className="text-xs">Meta Title</Label>
                                <Input
                                  value={currentMeta.title !== undefined ? currentMeta.title : p.defaultTitle}
                                  onChange={(e) => updatePageSeoField(p.key, "title", e.target.value)}
                                  className="text-xs h-9"
                                  placeholder={p.defaultTitle}
                                />
                              </div>

                              <div className="space-y-2">
                                <Label className="text-xs">Meta Description</Label>
                                <Textarea
                                  value={currentMeta.description !== undefined ? currentMeta.description : p.defaultDesc}
                                  onChange={(e) => updatePageSeoField(p.key, "description", e.target.value)}
                                  className="text-xs"
                                  rows={2}
                                  placeholder={p.defaultDesc}
                                />
                              </div>

                              <div className="space-y-2">
                                <Label className="text-xs">Keywords (Comma Separated)</Label>
                                <Input
                                  value={currentMeta.keywords || ""}
                                  onChange={(e) => updatePageSeoField(p.key, "keywords", e.target.value)}
                                  className="text-xs h-9"
                                  placeholder="e.g. Sarkari Result, Govt Jobs, Exam Date"
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </CardContent>
            <CardFooter className="border-t border-border/40 pt-4 flex justify-end">
              <Button onClick={handleSave} className="gap-2 rounded-xl">
                <Save className="h-4 w-4" /> Save Page SEO Settings
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>

        {/* ── NOTIFICATIONS TAB ───────────────────────────── */}
        <TabsContent value="notifications" className="space-y-6 focus-visible:outline-none">
          <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-primary" />
                <CardTitle className="text-base font-semibold">Notification Preferences</CardTitle>
              </div>
              <CardDescription>Configure system notifications and alerts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg border border-border/40">
                <div>
                  <Label>Email Notifications</Label>
                  <p className="text-xs text-muted-foreground">Receive system alerts via email</p>
                </div>
                <Switch checked={emailNotifications} onCheckedChange={setEmailNotifications} />
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg border border-border/40">
                <div>
                  <Label>New Job Alerts</Label>
                  <p className="text-xs text-muted-foreground">Notify subscribers when a job post is published</p>
                </div>
                <Switch checked={newJobAlerts} onCheckedChange={setNewJobAlerts} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── SECURITY TAB ────────────────────────────────── */}
        <TabsContent value="security" className="space-y-6 focus-visible:outline-none">
          {/* User Registration Controls */}
          <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" />
                <CardTitle className="text-base font-semibold">Security Settings</CardTitle>
              </div>
              <CardDescription>Manage user registration controls</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg border border-border/40">
                <div>
                  <Label>Allow New User Registration</Label>
                  <p className="text-xs text-muted-foreground">Enable or disable self-registration on the login page</p>
                </div>
                <Switch checked={allowUserRegistration} onCheckedChange={setAllowUserRegistration} />
              </div>
            </CardContent>
            <CardFooter className="border-t border-border/40 pt-4 flex justify-end">
              <Button onClick={handleSave} className="gap-2 rounded-xl">
                <Save className="h-4 w-4" /> Save Security Settings
              </Button>
            </CardFooter>
          </Card>

          {/* Google Authenticator (Two-Factor Authentication / 2FA) Card */}
          <GoogleAuthenticatorCard user={session?.user} />
        </TabsContent>

        {/* ── ACTIVE SESSIONS TAB ─────────────────────────── */}
        <TabsContent value="sessions" className="space-y-6 focus-visible:outline-none">
          <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Monitor className="h-4 w-4 text-primary" />
                  <CardTitle className="text-base font-semibold">Active Sessions</CardTitle>
                </div>
                <Button variant="outline" size="sm" onClick={loadSessions} disabled={sessionsLoading} className="rounded-lg text-xs">
                  Refresh List
                </Button>
              </div>
              <CardDescription>View and manage all active login sessions on your account</CardDescription>
            </CardHeader>
            <CardContent>
              {sessionsLoading ? (
                <div className="flex py-8 items-center justify-center">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                </div>
              ) : sessions.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center">No active sessions found.</p>
              ) : (
                <div className="space-y-3">
                  {sessions.map((s) => {
                    const isCurrent = s.id === currentSessionId;
                    return (
                      <div key={s.id} className="flex items-center justify-between p-3 rounded-xl border border-border/50 bg-muted/20">
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-primary/10 text-primary">
                            <Monitor className="h-4 w-4" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-foreground block">
                              {s.userAgent || "Web Browser"} {isCurrent && <span className="text-[10px] bg-green-500/10 text-green-500 px-1.5 py-0.5 rounded ml-1 font-extrabold">Current</span>}
                            </span>
                            <span className="text-[11px] text-muted-foreground block">IP: {s.ipAddress || "Unknown"}</span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRevokeClick(s.id)}
                          className="text-red-500 hover:text-red-600 hover:bg-red-500/10 rounded-xl text-xs font-bold transition-all"
                        >
                          Revoke
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ── Revoke Session Confirmation Dialog ── */}
      <Dialog open={revokeDialogOpen} onOpenChange={setRevokeDialogOpen}>
        <DialogContent className="max-w-md rounded-xl border border-border bg-card p-6">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div>
                <DialogTitle className="text-base font-semibold text-foreground">
                  {sessionToRevoke === currentSessionId
                    ? "Revoke Current Active Session?"
                    : "Terminate Device Session?"}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  {sessionToRevoke === currentSessionId
                    ? "Warning: You are revoking your active session. You will be signed out immediately."
                    : "This will immediately sign out this device from your account."}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <p className="text-xs text-muted-foreground leading-relaxed pt-2">
            {sessionToRevoke === currentSessionId
              ? "Are you sure you want to log out of your current administrative session? You will be redirected to the login screen."
              : "Are you sure you want to terminate this remote session? The user on that device will lose access immediately."}
          </p>

          <DialogFooter className="pt-4 border-t border-border gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setRevokeDialogOpen(false);
                setSessionToRevoke(null);
              }}
              disabled={revokeLoading}
              className="h-8 rounded-lg text-xs font-medium"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => confirmRevokeSession()}
              disabled={revokeLoading}
              className="h-8 rounded-lg text-xs font-medium gap-1.5"
            >
              {revokeLoading ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" /> Revoking...
                </>
              ) : (
                "Confirm Revoke"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const GoogleAuthenticatorCard = ({ user }: { user?: any }) => {
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [qrCodeUri, setQrCodeUri] = useState<string | null>(null);
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"initial" | "password" | "scan" | "disable_password">("initial");

  const is2FAEnabled = Boolean(user && (user.twoFactorEnabled || (user as any).twoFactorEnabled));

  const handleStartEnable = () => {
    setPassword("");
    setStep("password");
  };

  const handleEnable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      toast.error("Please enter your current account password");
      return;
    }
    setLoading(true);
    try {
      const res = await authClient.twoFactor.enable({ password });
      if ((res as any)?.error) {
        toast.error((res as any).error.message || "Failed to enable 2FA");
      } else if (res.data) {
        setTotpSecret((res.data as any).totpURI || (res.data as any).secret || null);
        setQrCodeUri((res.data as any).totpURI ? `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent((res.data as any).totpURI)}` : null);
        if (Array.isArray((res.data as any).backupCodes)) {
          setBackupCodes((res.data as any).backupCodes);
        }
        setStep("scan");
        toast.success("Scan the QR code with your Google Authenticator app");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to enable Two-Factor Authentication");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!totpCode || totpCode.trim().length !== 6) {
      toast.error("Please enter a valid 6-digit code from Google Authenticator");
      return;
    }
    setLoading(true);
    try {
      const res = await authClient.twoFactor.verifyTotp({ code: totpCode.trim() });
      if ((res as any)?.error) {
        toast.error((res as any).error.message || "Invalid authentication code");
      } else {
        toast.success("Google Authenticator (2FA) successfully activated!");
        setStep("initial");
        window.location.reload();
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to verify code");
    } finally {
      setLoading(false);
    }
  };

  const handleStartDisable = () => {
    setPassword("");
    setStep("disable_password");
  };

  const handleDisable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) {
      toast.error("Please enter your current account password");
      return;
    }
    setLoading(true);
    try {
      const res = await authClient.twoFactor.disable({ password });
      if ((res as any)?.error) {
        toast.error((res as any).error.message || "Failed to disable 2FA");
      } else {
        toast.success("Google Authenticator (2FA) has been disabled");
        setStep("initial");
        window.location.reload();
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to disable 2FA");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="rounded-xl border border-border bg-card overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-primary" />
            <CardTitle className="text-base font-semibold">Google Authenticator (2FA)</CardTitle>
          </div>
          <span className={`text-[11px] font-medium px-2 py-0.5 rounded ${is2FAEnabled ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20" : "bg-muted text-muted-foreground border border-border"}`}>
            {is2FAEnabled ? "Active" : "Disabled"}
          </span>
        </div>
        <CardDescription>
          Protect your account with Two-Factor Authentication using Google Authenticator, Authy, or Microsoft Authenticator
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {step === "initial" && (
          <div className="p-3.5 rounded-lg border border-border bg-muted/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-medium text-foreground">
                {is2FAEnabled ? "Two-Factor Authentication is Enabled" : "Add Extra Account Security"}
              </h4>
              <p className="text-xs text-muted-foreground mt-0.5 max-w-md">
                {is2FAEnabled
                  ? "Your account is secured with Google Authenticator TOTP verification codes on every login."
                  : "Require a 6-digit code from your phone's Google Authenticator app whenever signing into the admin dashboard."}
              </p>
            </div>
            {is2FAEnabled ? (
              <Button variant="outline" size="sm" onClick={handleStartDisable} className="text-rose-500 border-rose-500/30 hover:bg-rose-500/10 rounded-lg text-xs shrink-0">
                Disable 2FA
              </Button>
            ) : (
              <Button size="sm" onClick={handleStartEnable} className="gap-1.5 rounded-lg text-xs shrink-0">
                <QrCode className="h-3.5 w-3.5" /> Enable Google Authenticator
              </Button>
            )}
          </div>
        )}

        {step === "password" && (
          <form onSubmit={handleEnable2FA} className="space-y-4 p-4 rounded-xl border border-border/50 bg-background">
            <h4 className="text-sm font-bold text-foreground">Step 1: Verify Password</h4>
            <p className="text-xs text-muted-foreground">Enter your current password to setup Google Authenticator</p>
            <div>
              <Label>Current Password</Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1"
                required
              />
            </div>
            <div className="flex items-center gap-2 justify-end pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setStep("initial")} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={loading} className="text-xs rounded-lg">
                {loading ? "Verifying..." : "Continue to QR Code →"}
              </Button>
            </div>
          </form>
        )}

        {step === "scan" && (
          <div className="space-y-4 p-4 rounded-xl border border-border/50 bg-background">
            <h4 className="text-sm font-bold text-foreground">Step 2: Scan QR Code with Google Authenticator</h4>
            <p className="text-xs text-muted-foreground">Open your Google Authenticator app on your mobile phone and scan the QR code below.</p>

            {qrCodeUri && (
              <div className="flex flex-col items-center justify-center p-4 bg-white rounded-xl border border-slate-200 max-w-xs mx-auto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrCodeUri} alt="Google Authenticator QR Code" className="w-48 h-48" />
                <p className="text-[10px] text-slate-500 font-mono mt-2 text-center break-all">{totpSecret}</p>
              </div>
            )}

            {backupCodes.length > 0 && (
              <div className="p-3 bg-muted/40 rounded-lg border border-border/30">
                <span className="text-xs font-bold text-foreground block mb-1">Save Backup Recovery Codes:</span>
                <div className="grid grid-cols-2 gap-1 text-[11px] font-mono text-muted-foreground">
                  {backupCodes.map((code, idx) => (
                    <span key={idx}>{code}</span>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleVerifyTotp} className="space-y-3 pt-2">
              <div>
                <Label>Step 3: Enter 6-Digit Code from App</Label>
                <Input
                  type="text"
                  maxLength={6}
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="123456"
                  className="mt-1 font-mono tracking-widest text-center text-lg"
                  required
                />
              </div>
              <div className="flex items-center gap-2 justify-end pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setStep("initial")} className="text-xs">
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={loading} className="text-xs rounded-lg gap-1.5">
                  <CheckCircle2 className="h-4 w-4" /> {loading ? "Verifying..." : "Activate 2FA"}
                </Button>
              </div>
            </form>
          </div>
        )}

        {step === "disable_password" && (
          <form onSubmit={handleDisable2FA} className="space-y-4 p-4 rounded-xl border border-red-500/30 bg-red-500/5">
            <h4 className="text-sm font-bold text-red-500">Disable Google Authenticator (2FA)</h4>
            <p className="text-xs text-muted-foreground">Enter your current account password to confirm disabling 2FA protection</p>
            <div>
              <Label>Current Password</Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1"
                required
              />
            </div>
            <div className="flex items-center gap-2 justify-end pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setStep("initial")} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" variant="destructive" size="sm" disabled={loading} className="text-xs rounded-lg">
                {loading ? "Disabling..." : "Confirm Disable 2FA"}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
};

export default SettingsPage;
