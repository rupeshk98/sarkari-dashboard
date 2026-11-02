"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Briefcase, ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PublishWidget } from "@/components/ui/PublishWidget";
import { SeoSettings } from "@/components/ui/SeoSettings";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { FaqBuilder, type FaqItem } from "@/components/ui/FaqBuilder";
import { getFrontendUrl } from "@/lib/utils";
import { WordPressDragDropContainer } from "@/components/ui/WordPressDragDropContainer";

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

const CreateJobPage = () => {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDraft, setIsDraft] = useState(false);
  const [visibility, setVisibility] = useState("public");
  const [publishedAt, setPublishedAt] = useState<Date>(new Date());

  // Form states
  const [title, setTitle] = useState("");
  const [slugField, setSlugField] = useState("");
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [education, setEducation] = useState("graduate");
  const [category, setCategory] = useState("latest-jobs");
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [stateName, setStateName] = useState("all-india");
  const [statesList, setStatesList] = useState<any[]>([]);
  const [status, setStatus] = useState("Apply Online");
  const [totalPosts] = useState("0");
  const [ageLimit] = useState("");
  const [qualification] = useState("");
  const [applicationFee] = useState("");
  const [salary] = useState("");
  const [lastDate, setLastDate] = useState("As per Rules");
  const [designation, setDesignation] = useState("");
  const [educationsList, setEducationsList] = useState<any[]>([]);
  const [designationsList, setDesignationsList] = useState<any[]>([]);

  // Search filter query states
  const [educationSearch, setEducationSearch] = useState("");
  const [categorySearch, setCategorySearch] = useState("");
  const [stateSearch, setStateSearch] = useState("");
  const [designationSearch, setDesignationSearch] = useState("");

  // Inline quick-add states
  const [showAddCategoryInline, setShowAddCategoryInline] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [isCreatingCategoryInline, setIsCreatingCategoryInline] = useState(false);

  const [showAddEducationInline, setShowAddEducationInline] = useState(false);
  const [newEducationName, setNewEducationName] = useState("");
  const [isCreatingEducationInline, setIsCreatingEducationInline] = useState(false);

  const [showAddDesignationInline, setShowAddDesignationInline] = useState(false);
  const [newDesignationName, setNewDesignationName] = useState("");
  const [isCreatingDesignationInline, setIsCreatingDesignationInline] = useState(false);
  const [notificationDate] = useState("");
  const [onlineFormStart] = useState("");
  const [admitCardDate] = useState("");
  const [examDate] = useState("");
  const [resultDate] = useState("");
  const [selectionProcess] = useState("");
  const [howToApply] = useState("");
  const [applyLink, setApplyLink] = useState("");
  const [applicantLogin, setApplicantLogin] = useState("");
  const [notificationLink, setNotificationLink] = useState("");
  const [notificationPdf] = useState("");
  const [officialWebsite, setOfficialWebsite] = useState("");
  const [telegramLink, setTelegramLink] = useState("");
  const [whatsappLink, setWhatsappLink] = useState("");
  const [checkEligibility, setCheckEligibility] = useState("");
  const [customLinks, setCustomLinks] = useState<{ label: string; url: string }[]>([]);
  const [description, setDescription] = useState("");

  const addCustomLink = () => {
    setCustomLinks([...customLinks, { label: "", url: "" }]);
  };

  const removeCustomLink = (index: number) => {
    setCustomLinks(customLinks.filter((_, idx) => idx !== index));
  };

  const updateCustomLink = (index: number, field: "label" | "url", value: string) => {
    const updated = [...customLinks];
    updated[index][field] = value;
    setCustomLinks(updated);
  };

  // SEO states
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [focusKeyword, setFocusKeyword] = useState("");
  const [secondaryKeywords, setSecondaryKeywords] = useState("");
  const [tags, setTags] = useState("");
  const [schema, setSchema] = useState("");
  const [faqs, setFaqs] = useState<FaqItem[]>([]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedTelegram = localStorage.getItem("telegramLink");
      if (savedTelegram) setTelegramLink(savedTelegram);
      const savedWhatsapp = localStorage.getItem("whatsappLink");
      if (savedWhatsapp) setWhatsappLink(savedWhatsapp);
    }

    const fetchLookups = async () => {
      try {
        const [catRes, stateRes, eduRes, desgRes, settingsRes] = await Promise.all([
          fetch("/api/categories"),
          fetch("/api/states"),
          fetch("/api/educations"),
          fetch("/api/designations"),
          fetch("/api/settings"),
        ]);
        if (settingsRes.ok) {
          const sData = await settingsRes.json();
          if (sData.telegramLink) setTelegramLink(sData.telegramLink);
          if (sData.whatsappLink) setWhatsappLink(sData.whatsappLink);
        }
        if (catRes.ok) {
          const catData = await catRes.json();
          setCategoriesList(catData);
        }
        if (stateRes.ok) {
          const stateData = await stateRes.json();
          setStatesList(stateData);
        }
        if (eduRes.ok) {
          const eduData = await eduRes.json();
          setEducationsList(eduData);
        }
        if (desgRes.ok) {
          const desgData = await desgRes.json();
          setDesignationsList(desgData);
        }
      } catch (err) {
        console.error("Failed to load lookup data", err);
      }
    };
    fetchLookups();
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

  const handleToggleEducation = (eduName: string) => {
    let list = education ? education.split(",").map(e => e.trim()).filter(Boolean) : [];
    if (list.includes(eduName)) {
      list = list.filter(e => e !== eduName);
    } else {
      list = [...list, eduName];
    }
    setEducation(list.join(", "));
  };

  const handleCreateEducationInline = async () => {
    if (!newEducationName.trim()) {
      toast.error("Education name cannot be empty");
      return;
    }
    setIsCreatingEducationInline(true);
    try {
      const slug = newEducationName.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-");
      const res = await fetch("/api/educations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newEducationName.trim(), slug }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("Education created successfully");
        setEducationsList((prev) => [...prev, data]);
        let list = education ? education.split(",").map(e => e.trim()).filter(Boolean) : [];
        if (!list.includes(data.name)) {
          list = [...list, data.name];
        }
        setEducation(list.join(", "));
        setNewEducationName("");
        setShowAddEducationInline(false);
      } else {
        toast.error(data.error || "Failed to create education");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to create education");
    } finally {
      setIsCreatingEducationInline(false);
    }
  };

  const handleToggleDesignation = (desgName: string) => {
    let list = designation ? designation.split(",").map(d => d.trim()).filter(Boolean) : [];
    if (list.includes(desgName)) {
      list = list.filter(d => d !== desgName);
    } else {
      list = [...list, desgName];
    }
    setDesignation(list.join(", "));
  };

  const handleCreateDesignationInline = async () => {
    if (!newDesignationName.trim()) {
      toast.error("Designation name cannot be empty");
      return;
    }
    setIsCreatingDesignationInline(true);
    try {
      const slug = newDesignationName.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-");
      const res = await fetch("/api/designations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newDesignationName.trim(), slug }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("Designation created successfully");
        setDesignationsList((prev) => [...prev, data]);
        let list = designation ? designation.split(",").map(d => d.trim()).filter(Boolean) : [];
        if (!list.includes(data.name)) {
          list = [...list, data.name];
        }
        setDesignation(list.join(", "));
        setNewDesignationName("");
        setShowAddDesignationInline(false);
      } else {
        toast.error(data.error || "Failed to create designation");
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to create designation");
    } finally {
      setIsCreatingDesignationInline(false);
    }
  };
  const handleSubmit = async (e?: React.FormEvent, draftMode?: boolean, isPreviewClick?: boolean) => {
    if (e) e.preventDefault();
    const targetDraft = isPreviewClick ? true : (draftMode !== undefined ? draftMode : isDraft);
    if (draftMode !== undefined || isPreviewClick) setIsDraft(targetDraft);

    const finalTitle = (title || "").trim() || (targetDraft ? "Untitled Draft" : "");
    if (!finalTitle) {
      toast.error("Job post title is required to publish");
      return;
    }

    setIsSubmitting(true);

    try {
      const finalSlug = slugify(slugField || finalTitle);
      const response = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: finalTitle,
          slug: finalSlug,
          education: education || "graduate",
          category: category || "latest-jobs",
          state: stateName || "all-india",
          totalPosts: parseInt(totalPosts) || 0,
          ageLimit,
          qualification,
          applicationFee,
          salary,
          lastDate: lastDate || "As per Rules",
          designation,
          status,
          notificationDate,
          onlineFormStart,
          admitCard: admitCardDate,
          examDate,
          resultDate,
          selectionProcess,
          howToApply,
          applyLink,
          applicantLogin,
          notificationLink,
          notificationPdf: notificationLink || notificationPdf,
          syllabusPdf: "",
          description,
          officialWebsite,
          telegramLink,
          whatsappLink,
          checkEligibility,
          customLinks: JSON.stringify(customLinks),
          metaTitle,
          metaDescription,
          focusKeyword,
          secondaryKeywords,
          tags,
          schema,
          faqs: JSON.stringify(faqs),
          isDraft: targetDraft,
          publishedAt: publishedAt.toISOString(),
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to create job post");

      const createdSlug = data.slug || finalSlug;

      if (isPreviewClick) {
        const frontendUrl = getFrontendUrl();
        window.open(`${frontendUrl}/post/${createdSlug}?preview=true`, "_blank", "noopener,noreferrer");
        toast.success("Draft saved! Opening frontend preview...");
        router.push(`/jobs/${createdSlug}/edit`);
      } else if (targetDraft) {
        toast.success("Draft saved successfully!");
        router.push(`/jobs/${createdSlug}/edit`);
      } else {
        toast.success("Job post created successfully!");
        router.push(`/jobs/${createdSlug}/edit`);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to create job post");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-card via-card/95 to-muted/30 p-5 sm:p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] backdrop-blur-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-sky-500/10 blur-3xl" />
        <div className="flex items-center gap-4">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => router.push("/jobs")}
            className="h-10 w-10 rounded-2xl border border-border/60 bg-background/80 hover:bg-muted shadow-sm shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500/20 to-blue-500/10 text-sky-500 ring-1 ring-sky-500/25 shadow-md">
            <Briefcase className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Add New Job Post
            </h1>
            <p className="text-xs sm:text-sm font-medium text-muted-foreground mt-0.5">
              Create a new recruitment vacancy notification with Rank Math SEO optimization
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <WordPressDragDropContainer
          storageKey="job_post_editor"
          boxes={[
            {
              id: "basic-details",
              title: "Basic Details",
              defaultColumn: "main",
              component: (
                <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
                  <CardHeader className="pb-3.5 border-b border-border/40 bg-muted/15">
                    <CardTitle className="text-base font-bold flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-sky-500 shadow-sm" />
                      Basic Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="title" className="text-xs font-semibold">Job Title *</Label>
                        <Input
                          id="title"
                          value={title}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTitle(val);
                            if (!isSlugManual) setSlugField(slugify(val));
                          }}
                          placeholder="e.g. UP Police Constable Recruitment 2026"
                          className="h-10 rounded-xl border border-border/70 bg-background/80 focus:bg-background transition-all shadow-xs"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="slug" className="text-xs font-semibold">URL Slug *</Label>
                        <Input
                          id="slug"
                          value={slugField}
                          onChange={(e) => {
                            setSlugField(slugifyKeystroke(e.target.value));
                            setIsSlugManual(true);
                          }}
                          placeholder="up-police-constable-recruitment-2026"
                          className="h-10 rounded-xl border border-border/70 bg-background/80 font-mono text-xs focus:bg-background transition-all shadow-xs"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="education" className="text-xs font-semibold">Education *</Label>
                        <button
                          type="button"
                          onClick={() => setShowAddEducationInline(!showAddEducationInline)}
                          className="text-xs font-semibold text-primary hover:text-primary/80 transition-colors cursor-pointer"
                        >
                          + Add Education
                        </button>
                      </div>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            id="education"
                            type="button"
                            variant="outline"
                            className="w-full justify-between text-left font-normal h-10 px-3.5 rounded-xl border border-border/70 bg-background hover:bg-muted/40 shadow-xs transition-all flex items-center"
                          >
                            <span className="truncate">
                              {education || "Select Education(s)"}
                            </span>
                            <ChevronDown className="h-4 w-4 text-muted-foreground/70 shrink-0" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[320px] p-3.5 space-y-3 rounded-2xl border border-border/70 bg-card/95 backdrop-blur-xl shadow-2xl" align="start">
                          <div className="font-semibold text-xs text-muted-foreground pb-1.5 border-b border-border/50">
                            Select Educations
                          </div>
                          <Input
                            placeholder="Search education..."
                            value={educationSearch}
                            onChange={(e) => setEducationSearch(e.target.value)}
                            className="h-8 text-xs rounded-lg border-border/60 bg-muted/20 focus:bg-background"
                          />
                          <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                            {educationsList.filter(edu => edu.name.toLowerCase().includes(educationSearch.toLowerCase())).length > 0 ? (
                              educationsList
                                .filter(edu => edu.name.toLowerCase().includes(educationSearch.toLowerCase()))
                                .map((edu) => {
                                  const selectedEducations = education
                                    ? education.split(",").map((e) => e.trim().toLowerCase())
                                    : [];
                                  const isChecked = selectedEducations.includes(edu.name.toLowerCase());
                                  return (
                                    <label
                                      key={edu.id}
                                      className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer hover:bg-primary/10 hover:text-primary p-2 rounded-lg transition-colors select-none"
                                    >
                                      <Checkbox
                                        checked={isChecked}
                                        onCheckedChange={() => handleToggleEducation(edu.name)}
                                      />
                                      <span>{edu.name}</span>
                                    </label>
                                  );
                                })
                            ) : (
                              <p className="text-xs text-muted-foreground py-2 text-center">No matching education found</p>
                            )}
                          </div>
                        </PopoverContent>
                      </Popover>

                      {showAddEducationInline && (
                        <div className="flex items-center gap-2 p-2.5 rounded-xl border border-border/60 bg-muted/30 shadow-xs mt-2">
                          <Input
                            placeholder="New education name (e.g. B.Tech)"
                            value={newEducationName}
                            onChange={(e) => setNewEducationName(e.target.value)}
                            className="h-8 text-xs flex-1 rounded-lg border-border/60 bg-background"
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={handleCreateEducationInline}
                            disabled={isCreatingEducationInline}
                            className="h-8 text-xs px-3 rounded-lg font-semibold shadow-xs"
                          >
                            {isCreatingEducationInline ? "Adding..." : "Add"}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowAddEducationInline(false)}
                            className="h-8 text-xs px-2 text-muted-foreground hover:text-foreground rounded-lg"
                          >
                            Cancel
                          </Button>
                        </div>
                      )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="category" className="text-xs font-semibold">Category *</Label>
                          <button
                            type="button"
                            onClick={() => setShowAddCategoryInline(!showAddCategoryInline)}
                            className="text-xs font-semibold text-primary hover:text-primary/80 transition-colors cursor-pointer"
                          >
                            + Add Category
                          </button>
                        </div>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              id="category"
                              type="button"
                              variant="outline"
                              className="w-full justify-between text-left font-normal h-10 px-3.5 rounded-xl border border-border/70 bg-background hover:bg-muted/40 shadow-xs transition-all flex items-center"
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
                                      return found ? found.name : (cTrim === "current-job" || cTrim === "latest-jobs" ? "Latest Jobs" : c.trim());
                                    })
                                    .join(", ")
                                  : "Latest Jobs"}
                              </span>
                              <ChevronDown className="h-4 w-4 text-muted-foreground/70 shrink-0" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[320px] p-3.5 space-y-3 rounded-2xl border border-border/70 bg-card/95 backdrop-blur-xl shadow-2xl" align="start">
                            <div className="font-semibold text-xs text-muted-foreground pb-1.5 border-b border-border/50">
                              Select Categories
                            </div>
                            <Input
                              placeholder="Search category..."
                              value={categorySearch}
                              onChange={(e) => setCategorySearch(e.target.value)}
                              className="h-8 text-xs rounded-lg border-border/60 bg-muted/20 focus:bg-background"
                            />
                            <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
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
                                        className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer hover:bg-primary/10 hover:text-primary p-2 rounded-lg transition-colors select-none"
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

                        {showAddCategoryInline && (
                          <div className="flex items-center gap-2 p-2.5 rounded-xl border border-border/60 bg-muted/30 shadow-xs mt-2">
                            <Input
                              placeholder="New category name"
                              value={newCategoryName}
                              onChange={(e) => setNewCategoryName(e.target.value)}
                              className="h-8 text-xs flex-1 rounded-lg border-border/60 bg-background"
                            />
                            <Button
                              type="button"
                              size="sm"
                              onClick={handleCreateCategoryInline}
                              disabled={isCreatingCategoryInline}
                              className="h-8 text-xs px-3 rounded-lg font-semibold shadow-xs"
                            >
                              {isCreatingCategoryInline ? "Adding..." : "Add"}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setShowAddCategoryInline(false)}
                              className="h-8 text-xs px-2 text-muted-foreground hover:text-foreground rounded-lg"
                            >
                              Cancel
                            </Button>
                          </div>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="state" className="text-xs font-semibold">State *</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              id="state"
                              type="button"
                              variant="outline"
                              className="w-full justify-between text-left font-normal h-10 px-3.5 rounded-xl border border-border/70 bg-background hover:bg-muted/40 shadow-xs transition-all flex items-center"
                            >
                              <span className="truncate">
                                {statesList.find(s => s.slug === stateName || s.name.toLowerCase() === stateName.toLowerCase())?.name || (stateName === 'all-india' ? 'All India' : stateName || "Select State")}
                              </span>
                              <ChevronDown className="h-4 w-4 text-muted-foreground/70 shrink-0" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[320px] p-3.5 space-y-3 rounded-2xl border border-border/70 bg-card/95 backdrop-blur-xl shadow-2xl" align="start">
                            <div className="font-semibold text-xs text-muted-foreground pb-1.5 border-b border-border/50">
                              Select State
                            </div>
                            <Input
                              placeholder="Search state..."
                              value={stateSearch}
                              onChange={(e) => setStateSearch(e.target.value)}
                              className="h-8 text-xs rounded-lg border-border/60 bg-muted/20 focus:bg-background"
                            />
                            <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
                              {statesList.filter(st => st.name.toLowerCase().includes(stateSearch.toLowerCase()) || st.slug.toLowerCase().includes(stateSearch.toLowerCase())).length > 0 ? (
                                statesList
                                  .filter(st => st.name.toLowerCase().includes(stateSearch.toLowerCase()) || st.slug.toLowerCase().includes(stateSearch.toLowerCase()))
                                  .map((st) => (
                                    <button
                                      key={st.id || st.slug}
                                      type="button"
                                      onClick={() => setStateName(st.slug)}
                                      className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors flex items-center justify-between ${
                                        stateName === st.slug ? "bg-primary text-primary-foreground font-semibold shadow-xs" : "hover:bg-muted text-foreground"
                                      }`}
                                    >
                                      <span>{st.name}</span>
                                      {stateName === st.slug && <span>✓</span>}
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
                        <Label htmlFor="lastDate" className="text-xs font-semibold">Last Date to Apply</Label>
                        <Input
                          id="lastDate"
                          value={lastDate}
                          onChange={(e) => setLastDate(e.target.value)}
                          placeholder="As per Rules"
                          className="h-10 rounded-xl border border-border/70 bg-background/80 focus:bg-background transition-all shadow-xs"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="designation" className="text-xs font-semibold">Designation</Label>
                          <button
                            type="button"
                            onClick={() => setShowAddDesignationInline(!showAddDesignationInline)}
                            className="text-xs font-semibold text-primary hover:text-primary/80 transition-colors cursor-pointer"
                          >
                            + Add Designation
                          </button>
                        </div>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              id="designation"
                              type="button"
                              variant="outline"
                              className="w-full justify-between text-left font-normal h-10 px-3.5 rounded-xl border border-border/70 bg-background hover:bg-muted/40 shadow-xs transition-all flex items-center"
                            >
                              <span className="truncate">
                                {designation || "Select Designation(s)"}
                              </span>
                              <ChevronDown className="h-4 w-4 text-muted-foreground/70 shrink-0" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[320px] p-3.5 space-y-3 rounded-2xl border border-border/70 bg-card/95 backdrop-blur-xl shadow-2xl" align="start">
                            <div className="font-semibold text-xs text-muted-foreground pb-1.5 border-b border-border/50">
                              Select Designations
                            </div>
                            <Input
                              placeholder="Search designation..."
                              value={designationSearch}
                              onChange={(e) => setDesignationSearch(e.target.value)}
                              className="h-8 text-xs rounded-lg border-border/60 bg-muted/20 focus:bg-background"
                            />
                            <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
                              {designationsList.filter(desg => desg.name.toLowerCase().includes(designationSearch.toLowerCase())).length > 0 ? (
                                designationsList
                                  .filter(desg => desg.name.toLowerCase().includes(designationSearch.toLowerCase()))
                                  .map((desg) => {
                                    const selectedList = designation
                                      ? designation.split(",").map((d) => d.trim().toLowerCase())
                                      : [];
                                    const isChecked = selectedList.includes(desg.name.toLowerCase());
                                    return (
                                      <label
                                        key={desg.id}
                                        className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer hover:bg-primary/10 hover:text-primary p-2 rounded-lg transition-colors select-none"
                                      >
                                        <Checkbox
                                          checked={isChecked}
                                          onCheckedChange={() => handleToggleDesignation(desg.name)}
                                        />
                                        <span>{desg.name}</span>
                                      </label>
                                    );
                                  })
                              ) : (
                                <p className="text-xs text-muted-foreground py-2 text-center">No matching designation found</p>
                              )}
                            </div>
                          </PopoverContent>
                        </Popover>

                        {showAddDesignationInline && (
                          <div className="flex items-center gap-2 p-2.5 rounded-xl border border-border/60 bg-muted/30 shadow-xs mt-2">
                            <Input
                              placeholder="New designation name"
                              value={newDesignationName}
                              onChange={(e) => setNewDesignationName(e.target.value)}
                              className="h-8 text-xs flex-1 rounded-lg border-border/60 bg-background"
                            />
                            <Button
                              type="button"
                              size="sm"
                              onClick={handleCreateDesignationInline}
                              disabled={isCreatingDesignationInline}
                              className="h-8 text-xs px-3 rounded-lg font-semibold shadow-xs"
                            >
                              {isCreatingDesignationInline ? "Adding..." : "Add"}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setShowAddDesignationInline(false)}
                              className="h-8 text-xs px-2 text-muted-foreground hover:text-foreground rounded-lg"
                            >
                              Cancel
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ),
            },
            {
              id: "job-description",
              title: "Job Description (Rich HTML)",
              defaultColumn: "main",
              isDraggable: false,
              component: (
                <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
                  <CardHeader className="pb-3.5 border-b border-border/40 bg-muted/15">
                    <CardTitle className="text-base font-bold flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-sm" />
                      Job Description (Rich HTML)
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <RichTextEditor
                      value={description}
                      onChange={setDescription}
                      placeholder="Enter complete job details, eligibility criteria, application fee, and process..."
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
                  onPreview={() => handleSubmit(undefined, true, true)}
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
                <Card className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
                  <CardHeader className="pb-3.5 border-b border-border/40 bg-muted/15">
                    <CardTitle className="text-base font-bold flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-violet-500 shadow-sm" />
                      Important Links
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-4">
                    <div className="space-y-2">
                      <Label htmlFor="applyLink" className="text-xs font-semibold">Apply Online *</Label>
                      <Input
                        id="applyLink"
                        value={applyLink}
                        onChange={(e) => setApplyLink(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border border-border/70 bg-background/80 focus:bg-background transition-all shadow-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="applicantLogin" className="text-xs font-semibold">Applicant Login</Label>
                      <Input
                        id="applicantLogin"
                        value={applicantLogin}
                        onChange={(e) => setApplicantLogin(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border border-border/70 bg-background/80 focus:bg-background transition-all shadow-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="notificationLink" className="text-xs font-semibold">Notification Link</Label>
                      <Input
                        id="notificationLink"
                        value={notificationLink}
                        onChange={(e) => setNotificationLink(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border border-border/70 bg-background/80 focus:bg-background transition-all shadow-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="officialWebsiteLink" className="text-xs font-semibold">Official Website</Label>
                      <Input
                        id="officialWebsiteLink"
                        value={officialWebsite}
                        onChange={(e) => setOfficialWebsite(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border border-border/70 bg-background/80 focus:bg-background transition-all shadow-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="telegramLink" className="flex flex-col gap-1 text-xs font-semibold">
                        <span>Join Telegram Channel Link</span>
                        <span className="text-[11px] text-muted-foreground font-normal">(Auto-fill)</span>
                      </Label>
                      <Input
                        id="telegramLink"
                        value={telegramLink}
                        onChange={(e) => setTelegramLink(e.target.value)}
                        placeholder="https://t.me/..."
                        className="h-10 rounded-xl border border-border/70 bg-background/80 focus:bg-background transition-all shadow-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="whatsappLink" className="flex flex-col gap-1 text-xs font-semibold">
                        <span>Join WhatsApp Channel Link</span>
                        <span className="text-[11px] text-muted-foreground font-normal">(Auto-fill)</span>
                      </Label>
                      <Input
                        id="whatsappLink"
                        value={whatsappLink}
                        onChange={(e) => setWhatsappLink(e.target.value)}
                        placeholder="https://chat.whatsapp.com/..."
                        className="h-10 rounded-xl border border-border/70 bg-background/80 focus:bg-background transition-all shadow-xs"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="checkEligibility" className="text-xs font-semibold">Check Eligibility</Label>
                      <Input
                        id="checkEligibility"
                        value={checkEligibility}
                        onChange={(e) => setCheckEligibility(e.target.value)}
                        placeholder="https://..."
                        className="h-10 rounded-xl border border-border/70 bg-background/80 focus:bg-background transition-all shadow-xs"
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
                          className="h-8 text-xs px-3 rounded-xl border-border/60 hover:bg-muted font-medium"
                        >
                          + Add New Link
                        </Button>
                      </div>

                      {customLinks.length === 0 ? (
                        <p className="text-xs text-muted-foreground italic text-center py-2">No custom links added yet.</p>
                      ) : (
                        <div className="space-y-3">
                          {customLinks.map((link, idx) => (
                            <div key={idx} className="border border-border/60 p-3 rounded-xl bg-muted/20 space-y-2.5 relative group hover:border-border transition-all shadow-xs">
                              <div className="space-y-1">
                                <Label className="text-[10px] text-muted-foreground font-medium">Link Label</Label>
                                <Input
                                  value={link.label}
                                  onChange={(e) => updateCustomLink(idx, "label", e.target.value)}
                                  placeholder="e.g. detail"
                                  className="h-8 text-xs bg-background rounded-lg border-border/60"
                                  required
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-[10px] text-muted-foreground font-medium">Link URL</Label>
                                <div className="flex gap-2 items-center">
                                  <Input
                                    value={link.url}
                                    onChange={(e) => updateCustomLink(idx, "url", e.target.value)}
                                    placeholder="https://..."
                                    className="h-8 text-xs bg-background flex-1 rounded-lg border-border/60"
                                    required
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => removeCustomLink(idx)}
                                    className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-lg shrink-0"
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

export default CreateJobPage;
