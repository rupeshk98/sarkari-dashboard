"use client";

import { useState, use, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, KeyRound, X } from "lucide-react";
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

interface EditAnswerKeyPageProps {
  params: Promise<{
    slug: string;
  }>;
}

const EditAnswerKeyPage = ({ params }: EditAnswerKeyPageProps) => {
  const { data: session } = authClient.useSession();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const { slug } = use(params);
  const router = useRouter();
  const [answerKey, setAnswerKey] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDraft, setIsDraft] = useState(false);
  const [visibility, setVisibility] = useState("public");
  const [publishedAt, setPublishedAt] = useState<Date>(new Date());


  // States
  const [title, setTitle] = useState("");
  const [slugField, setSlugField] = useState("");
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [examDate, setExamDate] = useState("");
  const [status, setStatus] = useState<"OUT" | "">("");
  const [category, setCategory] = useState("current-job");
  const [state, setState] = useState("all-india");
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [statesList, setStatesList] = useState<any[]>([]);

  // Inline quick-add states
  const [showAddCategoryInline, setShowAddCategoryInline] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isCreatingCategoryInline, setIsCreatingCategoryInline] = useState(false);

  const handleCreateCategoryInline = async () => {
    if (!newCategoryName.trim()) {
      toast.error("Category name cannot be empty");
      return;
    }
    setIsCreatingCategoryInline(true);
    try {
      const slug = newCategoryName.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-");
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCategoryName.trim(), slug, description: "" }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("Category created successfully");
        setCategoriesList((prev) => [...prev, data]);
        setCategory(data.slug);
        setNewCategoryName("");
        setShowAddCategoryInline(false);
      } else {
        toast.error(data.error || "Failed to create category");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to create category");
    } finally {
      setIsCreatingCategoryInline(false);
    }
  };

  const [downloadLink, setDownloadLink] = useState("");
  const [notificationLink, setNotificationLink] = useState("");
  const [officialWebsiteLink, setOfficialWebsiteLink] = useState("");
  const [applyLink, setApplyLink] = useState("");
  const [applicantLogin, setApplicantLogin] = useState("");
  const [prospectus, setProspectus] = useState("");
  const [dateExtendNotice, setDateExtendNotice] = useState("");
  const [writtenExamFinalAnswerKey, setWrittenExamFinalAnswerKey] = useState("");
  const [writtenExamFinalAnswerKeyNotice, setWrittenExamFinalAnswerKeyNotice] = useState("");
  const [writtenExamAnswerKey, setWrittenExamAnswerKey] = useState("");
  const [writtenExamAnswerKeyNotice, setWrittenExamAnswerKeyNotice] = useState("");
  const [answerKeyNotice, setAnswerKeyNotice] = useState("");
  const [examCityDetails, setExamCityDetails] = useState("");
  const [examDateNotice, setExamDateNotice] = useState("");
  const [telegramLink, setTelegramLink] = useState("");
  const [whatsappLink, setWhatsappLink] = useState("");
  const [customLinks, setCustomLinks] = useState<{ label: string; url: string }[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [description, setDescription] = useState("");

  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [focusKeyword, setFocusKeyword] = useState("");
  const [secondaryKeywords, setSecondaryKeywords] = useState("");
  const [tags, setTags] = useState("");
  const [schema, setSchema] = useState("");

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
    const loadAnswerKey = async () => {
      try {
        const response = await fetch(`/api/answer-keys?slug=${slug}`);
        if (!response.ok) {
          throw new Error("Answer Key not found");
        }
        const data = await response.json();

        const currentUser = session?.user;
        const userRole = (currentUser as any)?.role;
        if (userRole === "author" && data.authorId !== currentUser?.id) {
          toast.error("Authors can only edit or delete their own created posts.");
          router.push("/answer-keys");
          return;
        }

        setAnswerKey(data);
        setIsDraft(data.isDraft ?? false);
        setVisibility(data.visibility ?? "public");
        setPublishedAt(data.publishedAt ? new Date(data.publishedAt) : new Date());

        // Populate fields
        setTitle(data.title || "");
        setSlugField(data.slug || "");
        setIsSlugManual(true);
        setExamDate(data.examDate ? data.examDate.split("T")[0] : "");
        setStatus(data.status ? data.status.toUpperCase() as any : "");
        const rawCats = (data.category || "")
          .split(",")
          .map((c: string) => c.trim())
          .filter((c: string) => Boolean(c) && c.toLowerCase() !== "other");
        setCategory(rawCats.length > 0 ? rawCats.join(", ") : "current-job");
        setState(data.state || "all-india");
        setDownloadLink(data.downloadLink || "");
        setNotificationLink(data.notificationPdf || "");
        setOfficialWebsiteLink(data.officialWebsite || "");
        setApplyLink(data.applyLink || "");
        setApplicantLogin(data.applicantLogin || "");
        setProspectus(data.prospectus || "");
        setDateExtendNotice(data.dateExtendNotice || "");
        setWrittenExamFinalAnswerKey(data.writtenExamFinalAnswerKey || "");
        setWrittenExamFinalAnswerKeyNotice(data.writtenExamFinalAnswerKeyNotice || "");
        setWrittenExamAnswerKey(data.writtenExamAnswerKey || "");
        setWrittenExamAnswerKeyNotice(data.writtenExamAnswerKeyNotice || "");
        setAnswerKeyNotice(data.answerKeyNotice || "");
        setExamCityDetails(data.examCityDetails || "");
        setExamDateNotice(data.examDateNotice || "");
        setTelegramLink(data.telegramLink || (typeof window !== 'undefined' ? localStorage.getItem('telegramLink') : null) || "");
        setWhatsappLink(data.whatsappLink || (typeof window !== 'undefined' ? localStorage.getItem('whatsappLink') : null) || "");
        setDescription(data.description || "");

        setMetaTitle(data.metaTitle || "");
        setMetaDescription(data.metaDescription || "");
        setFocusKeyword(data.focusKeyword || "");
        setSecondaryKeywords(data.secondaryKeywords || "");
        setTags(data.tags || "");
        setSchema(data.schema || "");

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
        toast.error("Failed to load answer key details");
      } finally {
        setIsLoading(false);
      }
    };
    loadAnswerKey();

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
  }, [slug]);

  useEffect(() => {
    if (answerKey && session?.user) {
      const userRole = (session.user as any)?.role;
      if (userRole === "author" && answerKey.authorId !== session.user.id) {
        toast.error("Authors can only edit or delete their own created posts.");
        router.push("/answer-keys");
      }
    }
  }, [answerKey, session, router]);

  const handleDelete = async () => {
    if (!answerKey) return;

    try {
      const response = await fetch(`/api/answer-keys?id=${answerKey.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to delete answer key");
      }

      toast.success("Answer Key deleted successfully!");
      router.push("/answer-keys");
    } catch (error: any) {
      toast.error(error.message || "Failed to delete answer key");
    }
  };

  const handleSubmit = async (e?: React.FormEvent, draftMode?: boolean) => {
    if (e) e.preventDefault();
    const targetDraft = draftMode !== undefined ? draftMode : isDraft;
    if (draftMode !== undefined) setIsDraft(draftMode);
    if (!answerKey) return;
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/answer-keys", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          isDraft: targetDraft,
          visibility,
          publishedAt: publishedAt.toISOString(),

          id: answerKey.id,
          title,
          category,
          state,
          examDate,
          status,
          downloadLink,
          description,
          officialWebsiteLink,
          telegramLink,
          whatsappLink,
          notificationLink,
          applyLink,
          applicantLogin,
          prospectus,
          dateExtendNotice,
          writtenExamFinalAnswerKey,
          writtenExamFinalAnswerKeyNotice,
          writtenExamAnswerKey,
          writtenExamAnswerKeyNotice,
          answerKeyNotice,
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
        throw new Error(data.error || "Failed to update answer key");
      }

      const updatedSlug = data.slug || slugify(slugField || title);
      toast.success(targetDraft ? "Draft updated successfully!" : "Answer Key updated successfully!");
      if (updatedSlug && updatedSlug !== slug) {
        router.push(`/answer-keys/${updatedSlug}/edit`);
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
      <div className="flex flex-col items-center justify-center h-[50vh] space-y-4">
        <p className="text-lg text-muted-foreground animate-pulse">Loading answer key details...</p>
      </div>
    );
  }

  if (!answerKey) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] space-y-4">
        <p className="text-lg text-muted-foreground">Answer Key not found</p>
        <Button type="button" onClick={() => router.push("/answer-keys")}>Back to Answer Keys</Button>
      </div>
    );
  }

  const userRole = (session?.user as any)?.role;
  if (userRole === "author" && answerKey.authorId !== session?.user?.id) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] space-y-4 text-center px-4">
        <p className="text-xl font-bold text-destructive">Access Restricted</p>
        <p className="text-sm text-muted-foreground max-w-md">Authors can only edit or delete their own created posts. This post was created by another user or administrator.</p>
        <Button type="button" onClick={() => router.push("/answer-keys")}>Back to Answer Keys</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => router.push("/answer-keys")}
            className="hover:bg-muted shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <KeyRound className="h-5 w-5 sm:h-6 sm:w-6 text-rose-500 shrink-0" />
              Edit Answer Key
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Editing: {answerKey.title}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Button type="button" variant="outline" onClick={() => router.push("/answer-keys")} className="flex-1 sm:flex-initial">
            Cancel
          </Button>

        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <WordPressDragDropContainer
          storageKey="answer_keys_edit"
          boxes={[
            {
              id: "basic-details",
              title: "Basic Details",
              defaultColumn: "main",
              component: (
                <Card className="border-border/60">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold">Basic Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="title">Answer Key Title *</Label>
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
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="slugField">URL Slug *</Label>
                        <Input
                          id="slugField"
                          value={slugField}
                          onChange={(e) => {
                            setSlugField(slugifyKeystroke(e.target.value));
                            setIsSlugManual(true);
                          }}
                          required
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-4">
                      <div className="space-y-2">
                        <Label htmlFor="examDate">Exam Date</Label>
                        <Input
                          id="examDate"
                          type="date"
                          value={examDate}
                          onChange={(e) => setExamDate(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="status">Status</Label>
                        <Select value={status || "NONE"} onValueChange={(val: any) => setStatus(val === "NONE" ? "" : val)}>
                          <SelectTrigger id="status">
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="OUT">Out</SelectItem>
                            <SelectItem value="NONE">Blank (Nothing)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="state">State *</Label>
                        <Select value={state} onValueChange={setState} required>
                          <SelectTrigger id="state">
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
              id: "answer-key-description",
              title: "Answer Key Article Content (Rich HTML)",
              defaultColumn: "main",
              isDraggable: false,
              component: (
                <Card className="border-border/60">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold">Answer Key Article Content (Rich HTML) *</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <RichTextEditor
                      value={description}
                      onChange={setDescription}
                      placeholder="Enter detailed answer key description, steps to check, objection dates, tables..."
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
                <Card className="border-border/60">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold">Important Links</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="downloadLink">Download Answer Key *</Label>
                      <Input
                        id="downloadLink"
                        value={downloadLink}
                        onChange={(e) => setDownloadLink(e.target.value)}
                        placeholder="https://..."
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="answerKeyNotice">Download Answer Key Notice</Label>
                      <Input
                        id="answerKeyNotice"
                        value={answerKeyNotice}
                        onChange={(e) => setAnswerKeyNotice(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="writtenExamAnswerKey">Online Objection Form / Challenge Link</Label>
                      <Input
                        id="writtenExamAnswerKey"
                        value={writtenExamAnswerKey}
                        onChange={(e) => setWrittenExamAnswerKey(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="writtenExamAnswerKeyNotice">Download Objection Notice</Label>
                      <Input
                        id="writtenExamAnswerKeyNotice"
                        value={writtenExamAnswerKeyNotice}
                        onChange={(e) => setWrittenExamAnswerKeyNotice(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="writtenExamFinalAnswerKey">Download Written Exam Final Answer Key</Label>
                      <Input
                        id="writtenExamFinalAnswerKey"
                        value={writtenExamFinalAnswerKey}
                        onChange={(e) => setWrittenExamFinalAnswerKey(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="writtenExamFinalAnswerKeyNotice">Download Written Exam Final Answer Key Notice</Label>
                      <Input
                        id="writtenExamFinalAnswerKeyNotice"
                        value={writtenExamFinalAnswerKeyNotice}
                        onChange={(e) => setWrittenExamFinalAnswerKeyNotice(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="dateExtendNotice">Date Extend Notice</Label>
                      <Input
                        id="dateExtendNotice"
                        value={dateExtendNotice}
                        onChange={(e) => setDateExtendNotice(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="prospectus">Download Question Paper / Prospectus</Label>
                      <Input
                        id="prospectus"
                        value={prospectus}
                        onChange={(e) => setProspectus(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="notificationLink">Download Notification Link</Label>
                      <Input
                        id="notificationLink"
                        value={notificationLink}
                        onChange={(e) => setNotificationLink(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="examDateNotice">Exam Notice</Label>
                      <Input
                        id="examDateNotice"
                        value={examDateNotice}
                        onChange={(e) => setExamDateNotice(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="officialWebsiteLink">Official Website</Label>
                      <Input
                        id="officialWebsiteLink"
                        value={officialWebsiteLink}
                        onChange={(e) => setOfficialWebsiteLink(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="telegramLink" className="flex flex-col gap-1">
                        <span>Join Telegram Channel Link *</span>
                        <span className="text-xs text-muted-foreground font-normal">(Auto-fill)</span>
                      </Label>
                      <Input
                        id="telegramLink"
                        value={telegramLink}
                        onChange={(e) => setTelegramLink(e.target.value)}
                        placeholder="https://t.me/..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="whatsappLink" className="flex flex-col gap-1">
                        <span>Join WhatsApp Channel Link *</span>
                        <span className="text-xs text-muted-foreground font-normal">(Auto-fill)</span>
                      </Label>
                      <Input
                        id="whatsappLink"
                        value={whatsappLink}
                        onChange={(e) => setWhatsappLink(e.target.value)}
                        placeholder="https://chat.whatsapp.com/..."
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
                          className="h-7 text-xs px-2"
                        >
                          + Add New Link
                        </Button>
                      </div>

                      {customLinks.length === 0 ? (
                        <p className="text-xs text-muted-foreground italic text-center py-2">No custom links added yet.</p>
                      ) : (
                        <div className="space-y-3">
                          {customLinks.map((link, idx) => (
                            <div key={idx} className="border border-border/40 p-2.5 rounded-lg bg-muted/10 space-y-2 relative group">
                              <div className="space-y-1">
                                <Label className="text-[10px] text-muted-foreground">Link Label</Label>
                                <Input
                                  value={link.label}
                                  onChange={(e) => updateCustomLink(idx, "label", e.target.value)}
                                  placeholder="e.g. detail"
                                  className="h-8 text-xs bg-background"
                                  required
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-[10px] text-muted-foreground">Link URL</Label>
                                <div className="flex gap-2 items-center">
                                  <Input
                                    value={link.url}
                                    onChange={(e) => updateCustomLink(idx, "url", e.target.value)}
                                    placeholder="https://..."
                                    className="h-8 text-xs bg-background flex-1"
                                    required
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => removeCustomLink(idx)}
                                    className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50/10 shrink-0"
                                  >
                                    <X className="h-3.5 w-3.5" />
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
                <Card className="border-border/60 border-red-200">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold text-red-600">Danger Zone</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Button
                      type="button"
                      variant="destructive"
                      className="w-full"
                      onClick={() => setShowDeleteConfirm(true)}
                    >
                      Delete Answer Key
                    </Button>
                  </CardContent>
                </Card>
              ),
            },
          ]}
        />
      </form>
    
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to delete this?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the post and remove all its data from our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setShowDeleteConfirm(false);
                handleDelete();
              }}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default EditAnswerKeyPage;
