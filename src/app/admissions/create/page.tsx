"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, GraduationCap, X } from "lucide-react";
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

const CreateAdmissionPage = () => {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDraft, setIsDraft] = useState(false);
  const [visibility, setVisibility] = useState("public");
  const [publishedAt, setPublishedAt] = useState<Date>(new Date());


  // Form State
  const [title, setTitle] = useState("");
  const [slugField, setSlugField] = useState("");
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [lastDate, setLastDate] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("current-job");
  const [state, setState] = useState("all-india");
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [statesList, setStatesList] = useState<any[]>([]);
  const [applyLink, setApplyLink] = useState("");
  const [officialWebsite, setOfficialWebsite] = useState("");
  const [telegramLink, setTelegramLink] = useState("");
  const [whatsappLink, setWhatsappLink] = useState("");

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
      const response = await fetch("/api/admissions", {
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
        throw new Error(data.error || "Failed to create admission post");
      }

      const createdSlug = data.slug || slugify(slugField || title);
      toast.success(targetDraft ? "Draft saved successfully!" : "Admission post created successfully!");
      router.push(`/admissions/${createdSlug}/edit`);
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
            onClick={() => router.push("/admissions")}
            className="hover:bg-muted shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <GraduationCap className="h-5 w-5 sm:h-6 sm:w-6 text-sky-500 shrink-0" />
              Add New Admission
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Draft a new university or college admission notification
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Button type="button" variant="outline" onClick={() => router.push("/admissions")} className="flex-1 sm:flex-initial">
            Cancel
          </Button>

        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <WordPressDragDropContainer
          storageKey="admissions_create"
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
                        <Label htmlFor="title">Admission Notification Title *</Label>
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
                          placeholder="e.g., NTA CUET UG 2026 Online Application Form"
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
                          placeholder="e.g., nta-cuet-ug-2026-online-application"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <div className="space-y-2">
                        <Label htmlFor="lastDate">Last Date to Apply</Label>
                        <Input
                          id="lastDate"
                          value={lastDate}
                          onChange={(e) => setLastDate(e.target.value)}
                          placeholder="e.g., 30 June 2026 or N/A"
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
              id: "admission-description",
              title: "Admission Details (Rich HTML)",
              defaultColumn: "main",
              isDraggable: false,
              component: (
                <Card className="border-border/60">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold">Admission Details (Rich HTML) *</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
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
                      <Select value={status || "NONE"} onValueChange={(val) => setStatus(val === "NONE" ? "" : val)}>
                        <SelectTrigger id="status">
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
                <Card className="border-border/60">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold">Important Links</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="examCityDetails">Exam City Notice</Label>
                      <Input
                        id="examCityDetails"
                        value={examCityDetails}
                        onChange={(e) => setExamCityDetails(e.target.value)}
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
                      <Label htmlFor="applyLink">Apply Online Link</Label>
                      <Input
                        id="applyLink"
                        value={applyLink}
                        onChange={(e) => setApplyLink(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="applicantLogin">Applicant Login</Label>
                      <Input
                        id="applicantLogin"
                        value={applicantLogin}
                        onChange={(e) => setApplicantLogin(e.target.value)}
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
                      <Label htmlFor="notificationPdf">Download Notification</Label>
                      <Input
                        id="notificationPdf"
                        value={notificationPdf}
                        onChange={(e) => setNotificationPdf(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="admissionSchedule">Download Admission Schedule</Label>
                      <Input
                        id="admissionSchedule"
                        value={admissionSchedule}
                        onChange={(e) => setAdmissionSchedule(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="guidelines">Download Guidelines</Label>
                      <Input
                        id="guidelines"
                        value={guidelines}
                        onChange={(e) => setGuidelines(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="prospectus">Download Prospectus</Label>
                      <Input
                        id="prospectus"
                        value={prospectus}
                        onChange={(e) => setProspectus(e.target.value)}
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
                      <Label htmlFor="collegeInfo">View College Information</Label>
                      <Input
                        id="collegeInfo"
                        value={collegeInfo}
                        onChange={(e) => setCollegeInfo(e.target.value)}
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

export default CreateAdmissionPage;
