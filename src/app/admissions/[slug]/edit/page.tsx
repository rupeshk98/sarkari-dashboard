"use client";

import { useState, use, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, GraduationCap, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { PublishWidget } from "@/components/ui/PublishWidget";
import { SeoSettings } from "@/components/ui/SeoSettings";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { FaqBuilder, type FaqItem } from "@/components/ui/FaqBuilder";
import { WordPressDragDropContainer } from "@/components/ui/WordPressDragDropContainer";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { getFrontendUrl } from "@/lib/utils";

interface EditAdmissionPageProps {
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

const EditAdmissionPage = ({ params }: EditAdmissionPageProps) => {
  const { data: session } = authClient.useSession();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const { slug } = use(params);
  const router = useRouter();
  const [admission, setAdmission] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDraft, setIsDraft] = useState(false);
  const [visibility, setVisibility] = useState("public");
  const [publishedAt, setPublishedAt] = useState<Date>(new Date());

  const [isDeleting, setIsDeleting] = useState(false);

  // States
  const [title, setTitle] = useState("");
  const [slugField, setSlugField] = useState("");
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [lastDate, setLastDate] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("current-job");
  const [state, setState] = useState("all-india");
  const [, setCategoriesList] = useState<any[]>([]);
  const [statesList, setStatesList] = useState<any[]>([]);
  const [applyLink, setApplyLink] = useState("");
  const [officialWebsite, setOfficialWebsite] = useState("");
  const [telegramLink, setTelegramLink] = useState("");
  const [whatsappLink, setWhatsappLink] = useState("");
  const [notificationPdf, setNotificationPdf] = useState("");
  const [examCityDetails, setExamCityDetails] = useState("");
  const [examDateNotice, setExamDateNotice] = useState("");
  const [applicantLogin, setApplicantLogin] = useState("");
  const [admissionSchedule, setAdmissionSchedule] = useState("");
  const [guidelines, setGuidelines] = useState("");
  const [prospectus, setProspectus] = useState("");
  const [dateExtendNotice, setDateExtendNotice] = useState("");
  const [collegeInfo, setCollegeInfo] = useState("");
  const [customLinks, setCustomLinks] = useState<{ label: string; url: string }[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [focusKeyword, setFocusKeyword] = useState("");
  const [secondaryKeywords, setSecondaryKeywords] = useState("");
  const [tags, setTags] = useState("");
  const [schema, setSchema] = useState("");
  const [description, setDescription] = useState("");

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
    const loadAdmission = async () => {
      try {
        const response = await fetch(`/api/admissions?slug=${slug}`);
        if (!response.ok) {
          throw new Error("Admission post not found");
        }
        const data = await response.json();

        const currentUser = session?.user;
        const userRole = (currentUser as any)?.role;
        if (userRole === "author" && data.authorId !== currentUser?.id) {
          toast.error("Authors can only edit or delete their own created posts.");
          router.push("/admissions");
          return;
        }

        setAdmission(data);
        setIsDraft(data.isDraft ?? false);
        setVisibility(data.visibility ?? "public");
        setPublishedAt(data.publishedAt ? new Date(data.publishedAt) : new Date());

        // Populate fields
        setTitle(data.title || "");
        setSlugField(data.slug || "");
        setIsSlugManual(true);
        setLastDate(data.lastDate || "");
        setStatus(data.status || "");
        const rawCats = (data.category || "")
          .split(",")
          .map((c: string) => c.trim())
          .filter((c: string) => Boolean(c) && c.toLowerCase() !== "other");
        setCategory(rawCats.length > 0 ? rawCats.join(", ") : "current-job");
        setState(data.state || "all-india");
        setApplyLink(data.applyLink || "");
        setOfficialWebsite(data.officialWebsite || "");
        setTelegramLink(data.telegramLink || (typeof window !== 'undefined' ? localStorage.getItem('telegramLink') : null) || "");
        setWhatsappLink(data.whatsappLink || (typeof window !== 'undefined' ? localStorage.getItem('whatsappLink') : null) || "");
        setNotificationPdf(data.notificationPdf || "");
        setApplicantLogin(data.applicantLogin || "");
        setAdmissionSchedule(data.admissionSchedule || "");
        setGuidelines(data.guidelines || "");
        setProspectus(data.prospectus || "");
        setExamCityDetails(data.examCityDetails || "");
        setExamDateNotice(data.examDateNotice || "");
        setDateExtendNotice(data.dateExtendNotice || "");
        setCollegeInfo(data.collegeInfo || "");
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
        toast.error("Failed to load admission details");
      } finally {
        setIsLoading(false);
      }
    };
    loadAdmission();
  }, [slug]);

  useEffect(() => {
    if (admission && session?.user) {
      const userRole = (session.user as any)?.role;
      if (userRole === "author" && admission.authorId !== session.user.id) {
        toast.error("Authors can only edit or delete their own created posts.");
        router.push("/admissions");
      }
    }
  }, [admission, session, router]);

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

  const handleDelete = async () => {
    if (!admission) return;

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/admissions?id=${admission.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to delete admission post");
      }

      toast.success("Admission post deleted successfully!");
      router.push("/admissions");
    } catch (error: any) {
      toast.error(error.message || "Failed to delete admission post");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSubmit = async (e?: React.FormEvent, draftMode?: boolean) => {
    if (e) e.preventDefault();
    const targetDraft = draftMode !== undefined ? draftMode : isDraft;
    if (draftMode !== undefined) setIsDraft(draftMode);
    if (!admission) return;
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/admissions", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({

          isDraft: targetDraft,
          visibility,
          publishedAt: publishedAt.toISOString(),
          id: admission.id,
          title,
          category,
          state,
          lastDate,
          status,
          applyLink,
          description,
          officialWebsite,
          telegramLink,
          whatsappLink,
          notificationPdf,
          applicantLogin,
          admissionSchedule,
          guidelines,
          prospectus,
          dateExtendNotice,
          collegeInfo,
          examCityDetails,
          examDateNotice,
          customLinks,
          faqs: JSON.stringify(faqs),
          slug: slugify(slugField),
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
        throw new Error(data.error || "Failed to update admission post");
      }

      const updatedSlug = data.slug || slugify(slugField || title);
      toast.success(targetDraft ? "Draft updated successfully!" : "Admission post updated successfully!");
      if (updatedSlug && updatedSlug !== slug) {
        router.push(`/admissions/${updatedSlug}/edit`);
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
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
        <div className="flex items-center gap-3 px-5 py-3 rounded-2xl border border-sky-500/20 bg-sky-500/10 backdrop-blur-md">
          <Loader2 className="h-5 w-5 animate-spin text-sky-500" />
          <p className="text-sm font-medium text-sky-600 dark:text-sky-400">Loading admission details...</p>
        </div>
      </div>
    );
  }

  if (!admission) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
        <div className="p-6 rounded-2xl border border-border/60 bg-card shadow-sm text-center max-w-sm space-y-3">
          <p className="text-base font-semibold text-foreground">Admission post not found</p>
          <Button type="button" onClick={() => router.push("/admissions")} className="h-9 px-4 rounded-xl text-xs">Back to Admissions</Button>
        </div>
      </div>
    );
  }

  const userRole = (session?.user as any)?.role;
  if (userRole === "author" && admission.authorId !== session?.user?.id) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4 text-center px-4">
        <div className="p-6 rounded-2xl border border-destructive/20 bg-destructive/5 text-center max-w-md space-y-3">
          <p className="text-lg font-bold text-destructive">Access Restricted</p>
          <p className="text-xs text-muted-foreground">Authors can only edit or delete their own created posts. This post was created by another user or administrator.</p>
          <Button type="button" onClick={() => router.push("/admissions")} className="h-9 px-4 rounded-xl text-xs">Back to Admissions</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-card via-card/95 to-muted/30 p-5 sm:p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] backdrop-blur-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-sky-500/10 blur-3xl" />
        <div className="flex items-center gap-4">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => router.push("/admissions")}
            className="h-10 w-10 rounded-2xl border border-border/60 bg-background/80 hover:bg-muted shadow-sm shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500/20 to-blue-500/10 text-sky-500 ring-1 ring-sky-500/25 shadow-md">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                Edit Admission
              </h1>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 font-semibold">
                ID: {admission.id || slug}
              </span>
            </div>
            <p className="text-xs sm:text-sm font-medium text-muted-foreground mt-0.5 truncate max-w-xl">
              Editing: {admission.title}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/admissions")}
            className="h-10 px-4 rounded-xl border-border/70 font-semibold hover:bg-muted text-xs shadow-sm flex-1 sm:flex-initial"
          >
            Cancel
          </Button>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <WordPressDragDropContainer
          storageKey="admissions_edit"
          boxes={[
            {
              id: "basic-details",
              title: "Basic Details",
              defaultColumn: "main",
              component: (
                <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
                  <CardHeader className="pb-4 border-b border-border/40 bg-muted/15">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-sky-500" />
                      <CardTitle className="text-base font-bold">Basic Details</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-6 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="title" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Admission Notification Title *</Label>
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
                          className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20"
                          required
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
                          className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="space-y-2">
                        <Label htmlFor="lastDate" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Last Date to Apply</Label>
                        <Input
                          id="lastDate"
                          value={lastDate}
                          onChange={(e) => setLastDate(e.target.value)}
                          className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="state" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">State *</Label>
                        <Select value={state} onValueChange={setState} required>
                          <SelectTrigger id="state" className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20">
                            <SelectValue placeholder="Select state" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all-india">All India</SelectItem>
                            {statesList.filter(s => s.slug !== 'all-india').map((s) => (
                              <SelectItem key={s.id} value={s.slug}>
                                {s.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ),
            },
            {
              id: "admission-description",
              title: "Admission Details (Rich HTML)",
              defaultColumn: "main",
              isDraggable: false,
              component: (
                <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
                  <CardHeader className="pb-4 border-b border-border/40 bg-muted/15">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-blue-500" />
                      <CardTitle className="text-base font-bold">Admission Details (Rich HTML) *</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-6 space-y-4">
                    <RichTextEditor
                      value={description}
                      onChange={setDescription}
                      placeholder="Draft detailed admission information, fee details, eligibility, lists, and reference tables..."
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
              id: "status-widget",
              title: "Status & Options",
              defaultColumn: "sidebar",
              component: (
                <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
                  <CardHeader className="pb-4 border-b border-border/40 bg-muted/15">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-amber-500" />
                      <CardTitle className="text-base font-bold">Status & Options</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-6 space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="status" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</Label>
                      <Select value={status || "NONE"} onValueChange={(val) => setStatus(val === "NONE" ? "" : val)}>
                        <SelectTrigger id="status" className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NONE">Blank (No Badge)</SelectItem>
                          <SelectItem value="NEW">New</SelectItem>
                          <SelectItem value="ONLINE">Online</SelectItem>
                          <SelectItem value="EXTEND">Extend</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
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
                  <CardHeader className="pb-4 border-b border-border/40 bg-muted/15">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-indigo-500" />
                      <CardTitle className="text-base font-bold">Important Links</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-6 space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="examCityDetails" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Exam City Notice</Label>
                      <Input
                        id="examCityDetails"
                        value={examCityDetails}
                        onChange={(e) => setExamCityDetails(e.target.value)}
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
                      <Label htmlFor="applyLink" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Apply Online Link</Label>
                      <Input
                        id="applyLink"
                        value={applyLink}
                        onChange={(e) => setApplyLink(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="applicantLogin" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Applicant Login</Label>
                      <Input
                        id="applicantLogin"
                        value={applicantLogin}
                        onChange={(e) => setApplicantLogin(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="officialWebsite" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Official Website</Label>
                      <Input
                        id="officialWebsite"
                        value={officialWebsite}
                        onChange={(e) => setOfficialWebsite(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="notificationPdf" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Download Notification</Label>
                      <Input
                        id="notificationPdf"
                        value={notificationPdf}
                        onChange={(e) => setNotificationPdf(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="admissionSchedule" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Download Admission Schedule</Label>
                      <Input
                        id="admissionSchedule"
                        value={admissionSchedule}
                        onChange={(e) => setAdmissionSchedule(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="guidelines" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Download Guidelines</Label>
                      <Input
                        id="guidelines"
                        value={guidelines}
                        onChange={(e) => setGuidelines(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="prospectus" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Download Prospectus</Label>
                      <Input
                        id="prospectus"
                        value={prospectus}
                        onChange={(e) => setProspectus(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="dateExtendNotice" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Date Extend Notice</Label>
                      <Input
                        id="dateExtendNotice"
                        value={dateExtendNotice}
                        onChange={(e) => setDateExtendNotice(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="collegeInfo" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">View College Information</Label>
                      <Input
                        id="collegeInfo"
                        value={collegeInfo}
                        onChange={(e) => setCollegeInfo(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="telegramLink" className="flex flex-col gap-1">
                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Join Telegram Channel Link *</span>
                        <span className="text-[10px] text-muted-foreground font-normal">(Auto-fill)</span>
                      </Label>
                      <Input
                        id="telegramLink"
                        value={telegramLink}
                        onChange={(e) => setTelegramLink(e.target.value)}
                        placeholder="https://t.me/..."
                        className="h-10 rounded-xl border-input/80 bg-background/60 focus-visible:ring-primary/20 text-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="whatsappLink" className="flex flex-col gap-1">
                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Join WhatsApp Channel Link *</span>
                        <span className="text-[10px] text-muted-foreground font-normal">(Auto-fill)</span>
                      </Label>
                      <Input
                        id="whatsappLink"
                        value={whatsappLink}
                        onChange={(e) => setWhatsappLink(e.target.value)}
                        placeholder="https://chat.whatsapp.com/..."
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
                                  placeholder="e.g. detail"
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
            {
              id: "danger-zone",
              title: "Danger Zone",
              defaultColumn: "sidebar",
              component: (
                <Card className="rounded-2xl border border-destructive/30 bg-destructive/5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
                  <CardHeader className="pb-4 border-b border-destructive/20 bg-destructive/10">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-destructive animate-pulse" />
                      <CardTitle className="text-base font-bold text-destructive">Danger Zone</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-6 space-y-4">
                    <Button
                      type="button"
                      variant="destructive"
                      className="w-full h-10 rounded-xl font-semibold shadow-sm hover:shadow-md transition-all text-xs"
                      onClick={() => setShowDeleteConfirm(true)}
                      disabled={isDeleting}
                    >
                      {isDeleting ? "Deleting..." : "Delete Admission Post"}
                    </Button>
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
            <AlertDialogDescription className="text-sm text-muted-foreground">
              This action cannot be undone. This will permanently delete the post and remove all its data from our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel className="h-10 rounded-xl border-border/70 font-semibold hover:bg-muted text-xs">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setShowDeleteConfirm(false);
                handleDelete();
              }}
              className="h-10 rounded-xl bg-destructive hover:bg-destructive/90 text-destructive-foreground font-semibold text-xs shadow-sm"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default EditAdmissionPage;
