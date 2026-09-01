"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Building2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PublishWidget } from "@/components/ui/PublishWidget";
import { SeoSettings } from "@/components/ui/SeoSettings";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { FaqBuilder, type FaqItem } from "@/components/ui/FaqBuilder";
import { getFrontendUrl } from "@/lib/utils";
import { WordPressDragDropContainer } from "@/components/ui/WordPressDragDropContainer";
import { toast } from "sonner";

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

const CreateUniversityUpdatePage = () => {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDraft, setIsDraft] = useState(false);
  const [visibility, setVisibility] = useState("public");
  const [publishedAt, setPublishedAt] = useState<Date>(new Date());


  // Form State
  const [title, setTitle] = useState("");
  const [slugField, setSlugField] = useState("");
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [university, setUniversity] = useState("");
  const [status, setStatus] = useState("NEW");
  const [category, setCategory] = useState("current-job");
  const [state, setState] = useState("all-india");
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [statesList, setStatesList] = useState<any[]>([]);
  const [link, setLink] = useState<{ label: string; url: string }[]>([]);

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
  const [officialWebsite, setOfficialWebsite] = useState("");
  const [telegramLink, setTelegramLink] = useState("");
  const [whatsappLink, setWhatsappLink] = useState("");

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedTelegram = localStorage.getItem('telegramLink');
      if (savedTelegram) setTelegramLink(savedTelegram);
      const savedWhatsapp = localStorage.getItem('whatsappLink');
      if (savedWhatsapp) setWhatsappLink(savedWhatsapp);
    }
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

  const [notificationPdf, setNotificationPdf] = useState("");
  const [downloadAdmitCard, setDownloadAdmitCard] = useState("");
  const [downloadTimeTable, setDownloadTimeTable] = useState("");
  const [downloadResult, setDownloadResult] = useState<{ label: string; url: string }[]>([]);
  const [downloadHallTicket, setDownloadHallTicket] = useState("");
  const [downloadDateSheet, setDownloadDateSheet] = useState("");
  const [examCityDetails, setExamCityDetails] = useState("");
  const [examDateNotice, setExamDateNotice] = useState("");
  const [customLinks, setCustomLinks] = useState<{ label: string; url: string }[]>([]);

  const addLink = () => {
    setLink([...link, { label: "", url: "" }]);
  };
  const removeLink = (index: number) => {
    setLink(link.filter((_, i) => i !== index));
  };
  const updateLink = (index: number, field: "label" | "url", value: string) => {
    const updated = [...link];
    updated[index] = { ...updated[index], [field]: value };
    setLink(updated);
  };

  const addDownloadResult = () => {
    setDownloadResult([...downloadResult, { label: "", url: "" }]);
  };
  const removeDownloadResult = (index: number) => {
    setDownloadResult(downloadResult.filter((_, i) => i !== index));
  };
  const updateDownloadResult = (index: number, field: "label" | "url", value: string) => {
    const updated = [...downloadResult];
    updated[index] = { ...updated[index], [field]: value };
    setDownloadResult(updated);
  };

  const [faqs, setFaqs] = useState<FaqItem[]>([]);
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

  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [focusKeyword, setFocusKeyword] = useState("");
  const [secondaryKeywords, setSecondaryKeywords] = useState("");
  const [tags, setTags] = useState("");
  const [schema, setSchema] = useState("");
  const [description, setDescription] = useState("");

  const handleSubmit = async (e?: React.FormEvent, draftMode?: boolean) => {
    if (e) e.preventDefault();
    const targetDraft = draftMode !== undefined ? draftMode : isDraft;
    if (draftMode !== undefined) setIsDraft(draftMode);

    const finalTitle = (title || "").trim() || (targetDraft ? "Untitled Draft" : "");
    if (!finalTitle) {
      toast.error("Title is required to publish");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/university-updates", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          isDraft: targetDraft,
          visibility,
          publishedAt: publishedAt.toISOString(),
          title: finalTitle,
          category,
          state,
          university,
          status,
          link,
          description,
          officialWebsite,
          telegramLink,
          whatsappLink,
          notificationPdf,
          downloadAdmitCard,
          downloadTimeTable,
          downloadResult,
          downloadHallTicket,
          downloadDateSheet,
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
        throw new Error(data.error || "Failed to create university update");
      }

      const createdSlug = data.slug || slugify(slugField || title);
      toast.success(targetDraft ? "Draft saved successfully!" : "University update created successfully!");
      router.push(`/university-updates/${createdSlug}/edit`);
    } catch (error: any) {
      toast.error(error.message || "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => router.push("/university-updates")}
            className="hover:bg-muted shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Building2 className="h-5 w-5 sm:h-6 sm:w-6 text-sky-500 shrink-0" />
              Add New University Update
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Publish university exam updates, results notification, or syllabus
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Button type="button" variant="outline" onClick={() => router.push("/university-updates")} className="flex-1 sm:flex-initial">
            Cancel
          </Button>
          
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <WordPressDragDropContainer
          storageKey="university_updates_create"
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
                        <Label htmlFor="title">Update Title *</Label>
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
                          placeholder="e.g., BRABU UG Admission 2026 Online Form"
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
                          placeholder="e.g., brabu-ug-admission-2026"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="space-y-2">
                        <Label htmlFor="universityName">University Name *</Label>
                        <Input
                          id="universityName"
                          value={university}
                          onChange={(e) => setUniversity(e.target.value)}
                          placeholder="e.g., BRABU Muzaffarpur, Patliputra University..."
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="updateType">Category / Type *</Label>
                        <Input
                          id="updateType"
                          value={category}
                          onChange={(e) => setCategory(e.target.value)}
                          placeholder="e.g., Admission, Exam Form, Result, Time Table..."
                          required
                        />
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
              id: "update-description",
              title: "Update Details (Rich HTML)",
              defaultColumn: "main",
              isDraggable: false,
              component: (
                <Card className="border-border/60">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold">Update Details (Rich HTML) *</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <RichTextEditor
                      value={description}
                      onChange={setDescription}
                      placeholder="Draft detailed exam details, fee structures, download schedules, tables..."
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
                    window.open(`${frontendUrl}/post/${slugField || (title ? slugify(title) : "")}?preview=true`, "_blank", "noopener,noreferrer");
                  }}
                  isSubmitting={isSubmitting}
                  isEditMode={false}
                  slug={slugField || (title ? slugify(title) : "")}
                />
              ),
            },
            {
              id: "status-widget",
              title: "Status & Options",
              defaultColumn: "sidebar",
              component: (
                <Card className="border-border/60">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold">Status & Options</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="status">Status</Label>
                      <Select value={status} onValueChange={setStatus}>
                        <SelectTrigger id="status">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NEW">New</SelectItem>
                          <SelectItem value="OUT">Out / Released</SelectItem>
                          <SelectItem value="SOON">Soon / Upcoming</SelectItem>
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
                <Card className="border-border/60">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold">Important Links</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Direct Update Link (Multiple Links Builder) */}
                    <div className="space-y-3 pb-3 border-b border-border/40">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold text-muted-foreground uppercase">Direct Update Link</Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={addLink}
                          className="h-7 text-xs px-2"
                        >
                          + Add Update Link
                        </Button>
                      </div>
                      {link.length === 0 ? (
                        <p className="text-xs text-muted-foreground italic text-center py-1">No direct update links added.</p>
                      ) : (
                        <div className="space-y-2.5">
                          {link.map((lnk, idx) => (
                            <div key={idx} className="flex gap-2 items-end border border-border/40 p-2 rounded-lg bg-muted/5 relative">
                              <div className="grid grid-cols-2 gap-1.5 flex-1">
                                <div className="space-y-0.5">
                                  <Label className="text-[9px] text-muted-foreground">Link Label</Label>
                                  <Input
                                    value={lnk.label}
                                    onChange={(e) => updateLink(idx, "label", e.target.value)}
                                    placeholder="e.g. Apply Online"
                                    className="h-7 text-xs"
                                    required
                                  />
                                </div>
                                <div className="space-y-0.5">
                                  <Label className="text-[9px] text-muted-foreground">Link URL</Label>
                                  <Input
                                    value={lnk.url}
                                    onChange={(e) => updateLink(idx, "url", e.target.value)}
                                    placeholder="https://..."
                                    className="h-7 text-xs"
                                    required
                                  />
                                </div>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeLink(idx)}
                                className="h-7 w-7 text-red-500 hover:text-red-600 shrink-0"
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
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
                      <Label htmlFor="downloadAdmitCard">Download Admit Card</Label>
                      <Input
                        id="downloadAdmitCard"
                        value={downloadAdmitCard}
                        onChange={(e) => setDownloadAdmitCard(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="downloadTimeTable">Download Time Table</Label>
                      <Input
                        id="downloadTimeTable"
                        value={downloadTimeTable}
                        onChange={(e) => setDownloadTimeTable(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>

                    {/* Download Result (Multiple Link) */}
                    <div className="pt-2 border-t border-border/40 space-y-3">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold text-muted-foreground uppercase">Download Result</Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={addDownloadResult}
                          className="h-7 text-xs px-2"
                        >
                          + Add Result Link
                        </Button>
                      </div>
                      {downloadResult.length === 0 ? (
                        <p className="text-xs text-muted-foreground italic text-center py-1">No result links added.</p>
                      ) : (
                        <div className="space-y-2.5">
                          {downloadResult.map((res, idx) => (
                            <div key={idx} className="flex gap-2 items-end border border-border/40 p-2 rounded-lg bg-muted/5 relative">
                              <div className="grid grid-cols-2 gap-1.5 flex-1">
                                <div className="space-y-0.5">
                                  <Label className="text-[9px] text-muted-foreground">Result Label</Label>
                                  <Input
                                    value={res.label}
                                    onChange={(e) => updateDownloadResult(idx, "label", e.target.value)}
                                    placeholder="e.g. B.A Part 1 Result"
                                    className="h-7 text-xs"
                                    required
                                  />
                                </div>
                                <div className="space-y-0.5">
                                  <Label className="text-[9px] text-muted-foreground">Result URL</Label>
                                  <Input
                                    value={res.url}
                                    onChange={(e) => updateDownloadResult(idx, "url", e.target.value)}
                                    placeholder="https://..."
                                    className="h-7 text-xs"
                                    required
                                  />
                                </div>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeDownloadResult(idx)}
                                className="h-7 w-7 text-red-500 hover:text-red-600 shrink-0"
                              >
                                <X className="h-3 w-3" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2 pt-2 border-t border-border/40">
                      <Label htmlFor="downloadHallTicket">Download Hall Ticket</Label>
                      <Input
                        id="downloadHallTicket"
                        value={downloadHallTicket}
                        onChange={(e) => setDownloadHallTicket(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="downloadDateSheet">Download Date Sheet</Label>
                      <Input
                        id="downloadDateSheet"
                        value={downloadDateSheet}
                        onChange={(e) => setDownloadDateSheet(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="officialWebsite">Official Website</Label>
                      <Input
                        id="officialWebsite"
                        value={officialWebsite}
                        onChange={(e) => setOfficialWebsite(e.target.value)}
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
          ]}
        />
      </form>
    </div>
  );
};

export default CreateUniversityUpdatePage;
