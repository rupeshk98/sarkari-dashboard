"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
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

const CreateAdmitCardPage = () => {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDraft, setIsDraft] = useState(false);
  const [visibility, setVisibility] = useState("public");
  const [publishedAt, setPublishedAt] = useState<Date>(new Date());


  // Form State Hooks
  const [title, setTitle] = useState("");
  const [slugField, setSlugField] = useState("");
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [category, setCategory] = useState("current-job");
  const [state, setState] = useState("all-india");
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [statesList, setStatesList] = useState<any[]>([]);
  const [status, setStatus] = useState("NEW");
  const [releaseDate, setReleaseDate] = useState("");

  // Search filter query states
  const [categorySearch, setCategorySearch] = useState("");
  const [stateSearch, setStateSearch] = useState("");

  // Inline quick-add states
  const [showAddCategoryInline, setShowAddCategoryInline] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isCreatingCategoryInline, setIsCreatingCategoryInline] = useState(false);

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
        let list = category ? category.split(",").map(c => c.trim().toLowerCase()).filter(Boolean) : [];
        if (!list.includes(data.slug.toLowerCase())) {
          list = [...list, data.slug.toLowerCase()];
        }
        setCategory(list.join(", "));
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

  const [applyLink, setApplyLink] = useState("");
  const [applicantLogin, setApplicantLogin] = useState("");
  const [notificationLink, setNotificationLink] = useState("");
  const [officialWebsiteLink, setOfficialWebsiteLink] = useState("");
  const [ageRelaxationNotice, setAgeRelaxationNotice] = useState("");
  const [correctionNotice, setCorrectionNotice] = useState("");
  const [correctionEditForm, setCorrectionEditForm] = useState("");
  const [examDateNotice, setExamDateNotice] = useState("");
  const [examCityDetails, setExamCityDetails] = useState("");
  const [examCityNotice, setExamCityNotice] = useState("");
  const [downloadLink, setDownloadLink] = useState(""); // Download Admit Card Link
  const [telegramLink, setTelegramLink] = useState("https://t.me/fastsarkarialert");
  const [whatsappLink, setWhatsappLink] = useState("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [focusKeyword, setFocusKeyword] = useState("");
  const [secondaryKeywords, setSecondaryKeywords] = useState("");
  const [tags, setTags] = useState("");
  const [schema, setSchema] = useState("");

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

  const [customLinks, setCustomLinks] = useState<{ label: string; url: string }[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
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
      const response = await fetch("/api/admit-cards", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          isDraft: targetDraft,
          visibility,
          publishedAt: publishedAt.toISOString(),

          title: finalTitle,
          slug: slugify(slugField),
          category,
          state,
          status,
          releaseDate,
          applyLink,
          applicantLogin,
          notificationLink,
          officialWebsiteLink,
          ageRelaxationNotice,
          correctionNotice,
          correctionEditForm,
          examDateNotice,
          examCityDetails,
          examCityNotice,
          downloadLink,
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
        throw new Error(data.error || "Failed to create admit card");
      }

      const createdSlug = data.slug || slugify(slugField || title);
      toast.success(targetDraft ? "Draft saved successfully!" : "Admit card created successfully!");
      router.push(`/admit-cards/${createdSlug}/edit`);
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
            onClick={() => router.push("/admit-cards")}
            className="hover:bg-muted shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <FileCheck className="h-5 w-5 sm:h-6 sm:w-6 text-emerald-500 shrink-0" />
              Add New Admit Card
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Create a detailed admit card announcement article
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Button type="button" variant="outline" onClick={() => router.push("/admit-cards")} className="flex-1 sm:flex-initial">
            Cancel
          </Button>

        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <WordPressDragDropContainer
          storageKey="admit_cards_create"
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
                        <Label htmlFor="title">Post Title *</Label>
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
                          placeholder="e.g. UP Police Constable Admit Card 2026"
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
                          placeholder="up-police-constable-admit-card-2026"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="category">Category *</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              id="category"
                              type="button"
                              variant="outline"
                              className="w-full justify-between text-left font-normal h-10 px-3 border-input bg-background hover:bg-background"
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
                              <span className="text-muted-foreground text-xs ml-2 shrink-0">▼</span>
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[300px] p-3 space-y-3" align="start">
                            <div className="font-semibold text-xs text-muted-foreground pb-1 border-b">
                              Select Categories
                            </div>
                            <Input
                              placeholder="Search category..."
                              value={categorySearch}
                              onChange={(e) => setCategorySearch(e.target.value)}
                              className="h-8 text-xs"
                            />
                            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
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
                                        className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer hover:bg-muted/50 p-1.5 rounded transition-colors"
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
                        <Label htmlFor="state">State *</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              id="state"
                              type="button"
                              variant="outline"
                              className="w-full justify-between text-left font-normal h-10 px-3 border-input bg-background hover:bg-background"
                            >
                              <span className="truncate">
                                {statesList.find(s => s.slug === state || s.name.toLowerCase() === state.toLowerCase())?.name || (state === 'all-india' ? 'All India' : state || "Select State")}
                              </span>
                              <span className="text-muted-foreground text-xs ml-2 shrink-0">▼</span>
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[300px] p-3 space-y-3" align="start">
                            <div className="font-semibold text-xs text-muted-foreground pb-1 border-b">
                              Select State
                            </div>
                            <Input
                              placeholder="Search state..."
                              value={stateSearch}
                              onChange={(e) => setStateSearch(e.target.value)}
                              className="h-8 text-xs"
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
                                      className={`w-full text-left px-2.5 py-1.5 rounded text-xs transition-colors flex items-center justify-between ${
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

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="releaseDate">Release Date</Label>
                        <Input
                          id="releaseDate"
                          value={releaseDate}
                          onChange={(e) => setReleaseDate(e.target.value)}
                          placeholder="e.g. 15 Aug 2026"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ),
            },
            {
              id: "admit-card-description",
              title: "Admit Card Details (Rich HTML)",
              defaultColumn: "main",
              isDraggable: false,
              component: (
                <Card className="border-border/60">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold">Admit Card Details (Rich HTML)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <RichTextEditor
                      value={description}
                      onChange={setDescription}
                      placeholder="Enter detailed admit card news, instructions, exam dates..."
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
                  onPublish={() => handleSubmit(undefined, false)}
                  onPreview={() => handleSubmit(undefined, true)}
                  isSubmitting={isSubmitting}
                  slug={slugField || (title ? slugify(title) : "")}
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
                      <Label htmlFor="examCityDetails">Download Exam City Slip</Label>
                      <Input
                        id="examCityDetails"
                        value={examCityDetails}
                        onChange={(e) => setExamCityDetails(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="examCityNotice">Exam City Slip Notice</Label>
                      <Input
                        id="examCityNotice"
                        value={examCityNotice}
                        onChange={(e) => setExamCityNotice(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="downloadAdmitCardLink">Download Admit Card *</Label>
                      <Input
                        id="downloadAdmitCardLink"
                        value={downloadLink}
                        onChange={(e) => setDownloadLink(e.target.value)}
                        placeholder="https://..."
                        required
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
                      <Label htmlFor="applicantLogin">Applicant Login Link</Label>
                      <Input
                        id="applicantLogin"
                        value={applicantLogin}
                        onChange={(e) => setApplicantLogin(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="correctionEditForm">Correction / Edit Form Link</Label>
                      <Input
                        id="correctionEditForm"
                        value={correctionEditForm}
                        onChange={(e) => setCorrectionEditForm(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="correctionNotice">Correction Notice Link</Label>
                      <Input
                        id="correctionNotice"
                        value={correctionNotice}
                        onChange={(e) => setCorrectionNotice(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="ageRelaxationNotice">Age Relaxation Notice Link</Label>
                      <Input
                        id="ageRelaxationNotice"
                        value={ageRelaxationNotice}
                        onChange={(e) => setAgeRelaxationNotice(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="notificationLink">Download Notification</Label>
                      <Input
                        id="notificationLink"
                        value={notificationLink}
                        onChange={(e) => setNotificationLink(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="officialWebsiteLink">Official Website Link</Label>
                      <Input
                        id="officialWebsiteLink"
                        value={officialWebsiteLink}
                        onChange={(e) => setOfficialWebsiteLink(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="telegramLink">Join Telegram Channel Link *</Label>
                      <Input
                        id="telegramLink"
                        value={telegramLink}
                        onChange={(e) => setTelegramLink(e.target.value)}
                        placeholder="https://t.me/..."
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="whatsappLink">Join WhatsApp Channel Link *</Label>
                      <Input
                        id="whatsappLink"
                        value={whatsappLink}
                        onChange={(e) => setWhatsappLink(e.target.value)}
                        placeholder="https://chat.whatsapp.com/..."
                        required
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
                                  placeholder="e.g. Server 2"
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

export default CreateAdmitCardPage;
