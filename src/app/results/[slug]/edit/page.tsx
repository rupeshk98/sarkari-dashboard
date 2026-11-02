"use client";

import { useState, use, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Award, ChevronDown, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { PublishWidget } from "@/components/ui/PublishWidget";
import { SeoSettings } from "@/components/ui/SeoSettings";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { FaqBuilder, type FaqItem } from "@/components/ui/FaqBuilder";
import { getFrontendUrl } from "@/lib/utils";
import { WordPressDragDropContainer } from "@/components/ui/WordPressDragDropContainer";
import { authClient } from "@/lib/auth-client";
import { toast } from "sonner";

interface EditResultPageProps {
  params: Promise<{
    slug: string;
  }>;
}

// Helper function to convert title to slug
const slugify = (text: string) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "");
};

const slugifyKeystroke = (text: string) => {
  return text
    .toString()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-");
};

const EditResultPage = ({ params }: EditResultPageProps) => {
  const { data: session } = authClient.useSession();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const { slug } = use(params);
  const router = useRouter();
  const [result, setResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDraft, setIsDraft] = useState(false);
  const [visibility, setVisibility] = useState("public");
  const [publishedAt, setPublishedAt] = useState<Date>(new Date());


  // States
  const [title, setTitle] = useState("");
  const [slugField, setSlugField] = useState("");
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [resultDate, setResultDate] = useState("");
  const [category, setCategory] = useState("current-job");
  const [state, setState] = useState("all-india");
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [statesList, setStatesList] = useState<any[]>([]);

  const [status, setStatus] = useState<"OUT" | "">("");
  const [cutOffMarks, setCutOffMarks] = useState("");
  const [applyLink, setApplyLink] = useState("");
  const [applicantLogin, setApplicantLogin] = useState("");
  const [notificationLink, setNotificationLink] = useState("");
  const [officialWebsiteLink, setOfficialWebsiteLink] = useState("");
  const [examDateNotice, setExamDateNotice] = useState("");
  const [examCityDetails, setExamCityDetails] = useState("");
  const [admitCardLink, setAdmitCardLink] = useState("");
  const [answerKeyNotice, setAnswerKeyNotice] = useState("");
  const [answerKey, setAnswerKey] = useState("");
  const [resultNotice, setResultNotice] = useState("");
  const [resultLink, setResultLink] = useState("");
  const [rankCard, setRankCard] = useState("");
  const [telegramLink, setTelegramLink] = useState("");
  const [whatsappLink, setWhatsappLink] = useState("");
  const [customLinks, setCustomLinks] = useState<{ label: string; url: string }[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [focusKeyword, setFocusKeyword] = useState("");
  const [secondaryKeywords, setSecondaryKeywords] = useState("");
  const [tags, setTags] = useState("");
  const [schema, setSchema] = useState("");
  const [description, setDescription] = useState("");

  // Search filter query states
  const [categorySearch, setCategorySearch] = useState("");
  const [stateSearch, setStateSearch] = useState("");

  const addCustomLink = () => {
    setCustomLinks([...customLinks, { label: "", url: "" }]);
  };

  const removeCustomLink = (index: number) => {
    setCustomLinks(customLinks.filter((_, i) => i !== index));
  };

  const updateCustomLink = (index: number, field: "label" | "url", value: string) => {
    const updated = [...customLinks];
    updated[index] = { ...updated[index], [field]: value };
    setCustomLinks(updated);
  };

  useEffect(() => {
    const loadResult = async () => {
      try {
        const response = await fetch(`/api/results?slug=${slug}`);
        if (!response.ok) {
          throw new Error("Result not found");
        }
        const data = await response.json();

        const currentUser = session?.user;
        const userRole = (currentUser as any)?.role;
        if (userRole === "author" && data.authorId !== currentUser?.id) {
          toast.error("Authors can only edit or delete their own created posts.");
          router.push("/results");
          return;
        }

        setResult(data);
        setIsDraft(data.isDraft ?? false);
        setVisibility(data.visibility ?? "public");
        setPublishedAt(data.publishedAt ? new Date(data.publishedAt) : new Date());

        // Populate fields
        setTitle(data.title || "");
        setSlugField(data.slug || "");
        setIsSlugManual(true);
        setResultDate(data.resultDate ? data.resultDate.split("T")[0] : "");
        setStatus(data.status ? data.status.toUpperCase() as any : "");
        const rawCats = (data.category || "")
          .split(",")
          .map((c: string) => c.trim())
          .filter((c: string) => Boolean(c) && c.toLowerCase() !== "other");
        setCategory(rawCats.length > 0 ? rawCats.join(", ") : "current-job");
        setState(data.state || "all-india");
        setCutOffMarks(data.cutOffMarks || "");
        setApplyLink(data.applyLink || "");
        setApplicantLogin(data.applicantLogin || "");
        setNotificationLink(data.notificationPdf || "");
        setOfficialWebsiteLink(data.officialWebsite || "");
        setExamDateNotice(data.examDateNotice || "");
        setExamCityDetails(data.examCityDetails || "");
        setAdmitCardLink(data.admitCardLink || "");
        setAnswerKeyNotice(data.answerKeyNotice || "");
        setAnswerKey(data.answerKey || "");
        setResultNotice(data.resultNotice || "");
        setResultLink(data.resultLink || "");
        setRankCard(data.rankCard || "");
        setTelegramLink(data.telegramLink || (typeof window !== 'undefined' ? localStorage.getItem('telegramLink') : null) || "");
        setWhatsappLink(data.whatsappLink || (typeof window !== 'undefined' ? localStorage.getItem('whatsappLink') : null) || "");
        setMetaTitle(data.metaTitle || "");
        setMetaDescription(data.metaDescription || "");
        setFocusKeyword(data.focusKeyword || "");
        setSecondaryKeywords(data.secondaryKeywords || "");
        setTags(data.tags || "");
        setSchema(data.schema || "");
        setDescription(data.description || "");

        let parsedLinks: any = [];
        try {
          if (data.customLinks) {
            parsedLinks = typeof data.customLinks === "string" ? JSON.parse(data.customLinks) : data.customLinks;
          }
        } catch (e) {
          console.error("Failed to parse customLinks:", e);
        }
        setCustomLinks(parsedLinks || []);

        if (data.faqs) {
          try {
            const parsedFaqs = typeof data.faqs === "string" ? JSON.parse(data.faqs) : data.faqs;
            if (Array.isArray(parsedFaqs)) setFaqs(parsedFaqs);
          } catch (e) {
            console.error("Failed to parse faqs:", e);
          }
        }
      } catch (err: any) {
        toast.error("Failed to load result details");
      } finally {
        setIsLoading(false);
      }
    };
    loadResult();
  }, [slug]);

  useEffect(() => {
    if (result && session?.user) {
      const userRole = (session.user as any)?.role;
      if (userRole === "author" && result.authorId !== session.user.id) {
        toast.error("Authors can only edit or delete their own created posts.");
        router.push("/results");
      }
    }
  }, [result, session, router]);

  useEffect(() => {
    const fetchCategoriesAndStates = async () => {
      try {
        const [catRes, stateRes] = await Promise.all([
          fetch("/api/categories"),
          fetch("/api/states"),
        ]);
        if (catRes.ok) {
          const catData = await catRes.json();
          setCategoriesList(catData);
        }
        if (stateRes.ok) {
          const stateData = await stateRes.json();
          setStatesList(stateData);
        }
      } catch (err) {
        console.error("Failed to load categories/states", err);
      }
    };
    fetchCategoriesAndStates();
  }, []);

  const handleToggleCategory = (catSlug: string) => {
    let list = category ? category.split(",").map(c => c.trim().toLowerCase()).filter(Boolean) : [];
    const target = catSlug.toLowerCase();
    if (list.includes(target)) {
      list = list.filter(c => c !== target);
    } else {
      list = [...list, target];
    }
    setCategory(list.join(", "));
  };

  const handleDelete = async () => {
    if (!result) return;

    try {
      const response = await fetch(`/api/results?id=${result.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to delete result");
      }

      toast.success("Result deleted successfully!");
      router.push("/results");
    } catch (error: any) {
      toast.error(error.message || "Failed to delete result");
    }
  };

  const handleSubmit = async (e?: React.FormEvent, draftMode?: boolean) => {
    if (e) e.preventDefault();
    const targetDraft = draftMode !== undefined ? draftMode : isDraft;
    if (draftMode !== undefined) setIsDraft(draftMode);
    if (!result) return;
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/results", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          isDraft: targetDraft,
          visibility,
          publishedAt: publishedAt.toISOString(),

          id: result.id,
          title,
          slug: slugify(slugField),
          category,
          state,
          resultDate,
          status,
          cutOffMarks,
          applyLink,
          applicantLogin,
          notificationLink,
          officialWebsiteLink,
          examDateNotice,
          examCityDetails,
          admitCardLink,
          answerKeyNotice,
          answerKey,
          resultNotice,
          resultLink,
          rankCard,
          telegramLink,
          whatsappLink,
          customLinks,
          faqs: JSON.stringify(faqs),
          description,
          metaTitle,
          metaDescription,
          focusKeyword,
          secondaryKeywords,
          tags,
          schema,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update result");
      }

      const updatedSlug = data.slug || slugify(slugField || title);
      toast.success(targetDraft ? "Draft updated successfully!" : "Result updated successfully!");
      if (updatedSlug && updatedSlug !== slug) {
        router.push(`/results/${updatedSlug}/edit`);
      } else {
        router.refresh();
      }
    } catch (error: any) {
      toast.error(error.message || "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[55vh] space-y-4">
        <div className="h-12 w-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shadow-lg shadow-amber-500/5">
          <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
        </div>
        <p className="text-sm font-medium text-muted-foreground animate-pulse">Loading result details...</p>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center h-[55vh] space-y-4 text-center px-4">
        <div className="h-14 w-14 rounded-2xl bg-muted/60 border border-border/80 flex items-center justify-center text-muted-foreground">
          <Award className="h-7 w-7" />
        </div>
        <p className="text-lg font-semibold text-foreground">Result not found</p>
        <Button type="button" onClick={() => router.push("/results")} className="h-10 px-5 rounded-xl font-medium">Back to Results</Button>
      </div>
    );
  }

  const userRole = (session?.user as any)?.role;
  if (userRole === "author" && result.authorId !== session?.user?.id) {
    return (
      <div className="flex flex-col items-center justify-center h-[55vh] space-y-4 text-center px-4">
        <div className="h-14 w-14 rounded-2xl bg-destructive/10 border border-destructive/20 flex items-center justify-center text-destructive">
          <Award className="h-7 w-7" />
        </div>
        <p className="text-xl font-bold text-destructive">Access Restricted</p>
        <p className="text-sm text-muted-foreground max-w-md">Authors can only edit or delete their own created posts. This post was created by another user or administrator.</p>
        <Button type="button" onClick={() => router.push("/results")} className="h-10 px-5 rounded-xl font-medium">Back to Results</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-card via-card/95 to-amber-500/5 p-6 md:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] backdrop-blur-xl flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <div className="flex items-center gap-4 relative z-10">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => router.push("/results")}
            className="h-10 w-10 rounded-2xl border border-border/60 bg-background/80 hover:bg-muted shadow-sm shrink-0 transition-all"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500/20 to-orange-500/10 text-amber-500 ring-1 ring-amber-500/25 shadow-md">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Edit Result
              </h1>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-semibold">
                ID: {result.id || slug}
              </span>
            </div>
            <p className="text-xs sm:text-sm font-medium text-muted-foreground mt-0.5 truncate max-w-xl">
              Editing: {result.title}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end relative z-10">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/results")}
            className="h-10 px-4 rounded-xl border-border/70 font-semibold hover:bg-muted text-xs shadow-sm flex-1 sm:flex-initial"
          >
            Cancel
          </Button>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <WordPressDragDropContainer
          storageKey="results_edit"
          boxes={[
            {
              id: "basic-details",
              title: "Basic Details",
              defaultColumn: "main",
              component: (
                <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
                  <CardHeader className="border-b border-border/50 bg-muted/15 px-6 py-4">
                    <div className="flex items-center gap-2.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]" />
                      <CardTitle className="text-base font-bold tracking-tight">Basic Details</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6 space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="title" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Result Title *</Label>
                        <Input
                          id="title"
                          value={title}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTitle(val);
                            if (!isSlugManual) {
                              setSlugField(slugify(val));
                            }
                          }}
                          required
                          className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="slugField" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">URL Slug *</Label>
                        <Input
                          id="slugField"
                          value={slugField}
                          onChange={(e) => {
                            setSlugField(slugifyKeystroke(e.target.value));
                            setIsSlugManual(true);
                          }}
                          required
                          className="h-10 rounded-xl border-input/80 bg-background/60 font-mono text-xs focus-visible:ring-primary/20"
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-4">
                      <div className="space-y-2">
                        <Label htmlFor="resultDate" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Result Date</Label>
                        <Input
                          id="resultDate"
                          type="date"
                          value={resultDate}
                          onChange={(e) => setResultDate(e.target.value)}
                          className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="status" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</Label>
                        <Select value={status || "OUT"} onValueChange={(val: any) => setStatus(val)}>
                          <SelectTrigger id="status" className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs">
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl border-border/70 shadow-xl">
                            <SelectItem value="OUT">Out</SelectItem>
                            <SelectItem value="DECLARED">Declared</SelectItem>
                            <SelectItem value="COMING_SOON">Coming Soon</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="category" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Category *</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              id="category"
                              type="button"
                              variant="outline"
                              className="w-full justify-between text-left font-normal h-10 px-3.5 rounded-xl border border-input/80 bg-background/60 hover:bg-muted/50 hover:border-primary/40 focus:ring-2 focus:ring-primary/20 transition-all text-xs font-medium"
                            >
                              <span className="truncate">
                                {category
                                  ? category
                                      .split(",")
                                      .map((c) => {
                                        const cTrim = c.trim().toLowerCase();
                                        const found = categoriesList.find(
                                          (cat) => cat.slug.toLowerCase() === cTrim || cat.name.toLowerCase() === cTrim
                                        );
                                        return found ? found.name : (cTrim === "current-job" ? "All India Govt Jobs" : c.trim());
                                      })
                                      .join(", ")
                                  : "All India Govt Jobs"}
                              </span>
                              <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[320px] p-3 space-y-3 rounded-2xl border-border/70 bg-card/95 backdrop-blur-xl shadow-2xl" align="start">
                            <div className="font-semibold text-xs text-muted-foreground pb-1 border-b">
                              Select Categories
                            </div>
                            <Input
                              placeholder="Search category..."
                              value={categorySearch}
                              onChange={(e) => setCategorySearch(e.target.value)}
                              className="h-9 text-xs rounded-xl border-input/80 bg-background/60"
                            />
                            <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
                              {categoriesList.filter(cat => cat.name.toLowerCase().includes(categorySearch.toLowerCase()) || cat.slug.toLowerCase().includes(categorySearch.toLowerCase())).length > 0 ? (
                                categoriesList
                                  .filter(cat => cat.name.toLowerCase().includes(categorySearch.toLowerCase()) || cat.slug.toLowerCase().includes(categorySearch.toLowerCase()))
                                  .map((cat) => {
                                    const selectedCategories = category
                                      ? category.split(",").map((c) => c.trim().toLowerCase())
                                      : [];
                                    const isChecked =
                                      selectedCategories.includes(cat.slug.toLowerCase()) ||
                                      selectedCategories.includes(cat.name.toLowerCase());
                                    return (
                                      <label
                                        key={cat.id}
                                        className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer hover:bg-muted/60 p-2 rounded-lg transition-colors"
                                      >
                                        <Checkbox
                                          checked={isChecked}
                                          onCheckedChange={() => handleToggleCategory(cat.slug)}
                                        />
                                        <span>{cat.name}</span>
                                      </label>
                                    );
                                  })
                              ) : (
                                <p className="text-xs text-muted-foreground py-2 text-center">No matching category found</p>
                              )}
                            </div>
                          </PopoverContent>
                        </Popover>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="state" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">State *</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              id="state"
                              type="button"
                              variant="outline"
                              className="w-full justify-between text-left font-normal h-10 px-3.5 rounded-xl border border-input/80 bg-background/60 hover:bg-muted/50 hover:border-primary/40 focus:ring-2 focus:ring-primary/20 transition-all text-xs font-medium"
                            >
                              <span className="truncate">
                                {statesList.find(s => s.slug === state || s.name.toLowerCase() === state.toLowerCase())?.name || (state === 'all-india' ? 'All India' : state || "Select State")}
                              </span>
                              <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[320px] p-3 space-y-3 rounded-2xl border-border/70 bg-card/95 backdrop-blur-xl shadow-2xl" align="start">
                            <div className="font-semibold text-xs text-muted-foreground pb-1 border-b">
                              Select State
                            </div>
                            <Input
                              placeholder="Search state..."
                              value={stateSearch}
                              onChange={(e) => setStateSearch(e.target.value)}
                              className="h-9 text-xs rounded-xl border-input/80 bg-background/60"
                            />
                            <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
                              {statesList.filter(st => st.name.toLowerCase().includes(stateSearch.toLowerCase()) || st.slug.toLowerCase().includes(stateSearch.toLowerCase())).length > 0 ? (
                                statesList
                                  .filter(st => st.name.toLowerCase().includes(stateSearch.toLowerCase()) || st.slug.toLowerCase().includes(stateSearch.toLowerCase()))
                                  .map((st) => (
                                    <button
                                      key={st.id || st.slug}
                                      type="button"
                                      onClick={() => setState(st.slug)}
                                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between ${
                                        state === st.slug ? "bg-primary text-primary-foreground font-semibold" : "hover:bg-muted text-foreground"
                                      }`}
                                    >
                                      <span>{st.name}</span>
                                      {state === st.slug && <span>✓</span>}
                                    </button>
                                  ))
                              ) : (
                                <p className="text-xs text-muted-foreground py-2 text-center">No matching state found</p>
                              )}
                            </div>
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ),
            },
            {
              id: "result-description",
              title: "Result Article Content (Rich HTML)",
              defaultColumn: "main",
              isDraggable: false,
              component: (
                <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
                  <CardHeader className="border-b border-border/50 bg-muted/15 px-6 py-4">
                    <div className="flex items-center gap-2.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.5)]" />
                      <CardTitle className="text-base font-bold tracking-tight">Result Article Content (Rich HTML) *</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6 space-y-4">
                    <RichTextEditor
                      value={description}
                      onChange={setDescription}
                      placeholder="Enter detailed result announcement description, steps to check result, statistics, topper list..."
                      telegramLink={telegramLink}
                      whatsappLink={whatsappLink}
                    />
                  </CardContent>
                </Card>
              ),
            },
            {
              id: "faq-builder",
              title: "Frequently Asked Questions (FAQs)",
              defaultColumn: "main",
              component: <FaqBuilder faqs={faqs} onChange={setFaqs} />,
            },
            {
              id: "publish-widget",
              title: "Publish",
              defaultColumn: "sidebar",
              component: (
                <PublishWidget
                  isDraft={isDraft}
                  setIsDraft={setIsDraft}
                  visibility={visibility}
                  setVisibility={setVisibility}
                  publishedAt={publishedAt}
                  setPublishedAt={setPublishedAt}
                  onSaveDraft={() => handleSubmit(undefined, true)}
                  onPublish={() => handleSubmit(undefined, undefined)}
                  onPreview={() => {
                    const frontendUrl = getFrontendUrl();
                    window.open(`${frontendUrl}/post/${slug}?preview=true`, "_blank", "noopener,noreferrer");
                  }}
                  isSubmitting={isSubmitting}
                  isEditMode={true}
                  slug={slug}
                  onDelete={() => setShowDeleteConfirm(true)}
                />
              ),
            },
            {
              id: "seo-settings",
              title: "Rank Math SEO Plugin Suite",
              defaultColumn: "sidebar",
              component: (
                <SeoSettings
                  metaTitle={metaTitle}
                  setMetaTitle={setMetaTitle}
                  focusKeyword={focusKeyword}
                  setFocusKeyword={setFocusKeyword}
                  secondaryKeywords={secondaryKeywords}
                  setSecondaryKeywords={setSecondaryKeywords}
                  tags={tags}
                  setTags={setTags}
                  metaDescription={metaDescription}
                  setMetaDescription={setMetaDescription}
                  schema={schema}
                  setSchema={setSchema}
                  title={title}
                  slug={slugField}
                  content={description}
                  faqs={faqs}
                />
              ),
            },
            {
              id: "important-links",
              title: "Important Links",
              defaultColumn: "sidebar",
              component: (
                <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
                  <CardHeader className="border-b border-border/50 bg-muted/15 px-6 py-4">
                    <div className="flex items-center gap-2.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.5)]" />
                      <CardTitle className="text-base font-bold tracking-tight">Important Links</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6 space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="resultLink" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Download Result Link *</Label>
                      <Input
                        id="resultLink"
                        value={resultLink}
                        onChange={(e) => setResultLink(e.target.value)}
                        placeholder="https://..."
                        required
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="resultNotice" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Download Result Notice</Label>
                      <Input
                        id="resultNotice"
                        value={resultNotice}
                        onChange={(e) => setResultNotice(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="rankCard" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Download Score Card / Rank Card</Label>
                      <Input
                        id="rankCard"
                        value={rankCard}
                        onChange={(e) => setRankCard(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="cutOffMarks" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Download Cutoff Marks</Label>
                      <Input
                        id="cutOffMarks"
                        value={cutOffMarks}
                        onChange={(e) => setCutOffMarks(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="answerKey" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Download Answer Key</Label>
                      <Input
                        id="answerKey"
                        value={answerKey}
                        onChange={(e) => setAnswerKey(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="answerKeyNotice" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Download Answer Key Notice</Label>
                      <Input
                        id="answerKeyNotice"
                        value={answerKeyNotice}
                        onChange={(e) => setAnswerKeyNotice(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="admitCardLink" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Download Stage 2 Admit Card Link</Label>
                      <Input
                        id="admitCardLink"
                        value={admitCardLink}
                        onChange={(e) => setAdmitCardLink(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="examDateNotice" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Exam Notice</Label>
                      <Input
                        id="examDateNotice"
                        value={examDateNotice}
                        onChange={(e) => setExamDateNotice(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="notificationLink" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Download Notification Link</Label>
                      <Input
                        id="notificationLink"
                        value={notificationLink}
                        onChange={(e) => setNotificationLink(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="officialWebsiteLink" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Official Website Link</Label>
                      <Input
                        id="officialWebsiteLink"
                        value={officialWebsiteLink}
                        onChange={(e) => setOfficialWebsiteLink(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="telegramLink" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Join Telegram Channel Link *</Label>
                      <Input
                        id="telegramLink"
                        value={telegramLink}
                        onChange={(e) => setTelegramLink(e.target.value)}
                        placeholder="https://t.me/..."
                        required
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="whatsappLink" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Join WhatsApp Channel Link *</Label>
                      <Input
                        id="whatsappLink"
                        value={whatsappLink}
                        onChange={(e) => setWhatsappLink(e.target.value)}
                        placeholder="https://chat.whatsapp.com/..."
                        required
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>

                    {/* Custom Links Section */}
                    <div className="pt-4 border-t border-border/60 space-y-4">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Custom / Additional Links</Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={addCustomLink}
                          className="h-7 text-xs px-2.5 rounded-lg border-border/70 hover:bg-muted font-medium"
                        >
                          + Add New Link
                        </Button>
                      </div>

                      {customLinks.length === 0 ? (
                        <p className="text-xs text-muted-foreground italic text-center py-2">No custom links added yet.</p>
                      ) : (
                        <div className="space-y-3">
                          {customLinks.map((link, idx) => (
                            <div key={idx} className="border border-border/50 p-3 rounded-xl bg-muted/20 space-y-2 relative group hover:border-border/80 transition-all">
                              <div className="space-y-1">
                                <Label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Link Label</Label>
                                <Input
                                  value={link.label}
                                  onChange={(e) => updateCustomLink(idx, "label", e.target.value)}
                                  placeholder="e.g. Server 2"
                                  className="h-9 text-xs rounded-lg bg-background/80"
                                  required
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Link URL</Label>
                                <div className="flex gap-2 items-center">
                                  <Input
                                    value={link.url}
                                    onChange={(e) => updateCustomLink(idx, "url", e.target.value)}
                                    placeholder="https://..."
                                    className="h-9 text-xs rounded-lg bg-background/80 flex-1"
                                    required
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => removeCustomLink(idx)}
                                    className="h-9 w-9 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors shrink-0"
                                  >
                                    <X className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ),
            },
          ]}
        />
      </form>

      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent className="rounded-2xl border-border/70 bg-card/95 backdrop-blur-xl shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-bold">Are you sure you want to delete this?</AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground">
              This action cannot be undone. This will permanently delete the post and remove all its data from our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="rounded-xl border-border/70 text-xs">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setShowDeleteConfirm(false);
                handleDelete();
              }}
              className="rounded-xl bg-destructive hover:bg-destructive/90 text-destructive-foreground text-xs font-semibold shadow-sm"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default EditResultPage;
