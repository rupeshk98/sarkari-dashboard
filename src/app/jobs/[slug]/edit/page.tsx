"use client";

import { useState, use, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Briefcase, X, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { PublishWidget } from "@/components/ui/PublishWidget";
import { SeoSettings } from "@/components/ui/SeoSettings";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { jobStatusOptions } from "@/data/constants";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { WordPressDragDropContainer } from "@/components/ui/WordPressDragDropContainer";
import { FaqBuilder, type FaqItem } from "@/components/ui/FaqBuilder";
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

interface EditJobPageProps {
  params: Promise<{
    slug: string;
  }>;
}

const EditJobPage = ({ params }: EditJobPageProps) => {
  const { data: session } = authClient.useSession();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const { slug } = use(params);
  const router = useRouter();
  const [job, setJob] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDraft, setIsDraft] = useState(false);
  const [visibility, setVisibility] = useState("public");
  const [publishedAt, setPublishedAt] = useState<Date>(new Date());


  // Declare hooks at the top level
  const [title, setTitle] = useState("");
  const [slugField, setSlugField] = useState("");
  const [isSlugManual, setIsSlugManual] = useState(false);
  const [education, setEducation] = useState("");
  const [category, setCategory] = useState("current-job");
  const [stateName, setStateName] = useState("");
  const [status, setStatus] = useState("NEW");
  const [featured, setFeatured] = useState("no");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [focusKeyword, setFocusKeyword] = useState("");
  const [secondaryKeywords, setSecondaryKeywords] = useState("");
  const [tags, setTags] = useState("");
  const [schema, setSchema] = useState("");
  const [description, setDescription] = useState("");
  const [lastDate, setLastDate] = useState("");
  const [designation, setDesignation] = useState("");
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [statesList, setStatesList] = useState<any[]>([]);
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

  // Link states
  const [applyLink, setApplyLink] = useState("");
  const [applicantLogin, setApplicantLogin] = useState("");
  const [notificationLink, setNotificationLink] = useState("");
  const [officialWebsiteLink, setOfficialWebsiteLink] = useState("");
  const [telegramLink, setTelegramLink] = useState("");
  const [whatsappLink, setWhatsappLink] = useState("");
  const [checkEligibility, setCheckEligibility] = useState("");
  const [customLinks, setCustomLinks] = useState<{ label: string; url: string }[]>([]);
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

  const addFaq = () => {
    setFaqs([...faqs, { question: "", answer: "" }]);
  };

  const removeFaq = (index: number) => {
    setFaqs(faqs.filter((_, i) => i !== index));
  };

  const updateFaq = (index: number, field: "question" | "answer", value: string) => {
    const updated = [...faqs];
    updated[index] = { ...updated[index], [field]: value };
    setFaqs(updated);
  };

  const handleSyncSettingsLinks = async () => {
    try {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const sData = await res.json();
        if (sData.telegramLink) {
          setTelegramLink(sData.telegramLink);
          if (typeof window !== "undefined") localStorage.setItem("telegramLink", sData.telegramLink);
        }
        if (sData.whatsappLink) {
          setWhatsappLink(sData.whatsappLink);
          if (typeof window !== "undefined") localStorage.setItem("whatsappLink", sData.whatsappLink);
        }
        toast.success("Synced Telegram & WhatsApp links from Settings!");
      }
    } catch {
      toast.error("Failed to sync settings links");
    }
  };

  useEffect(() => {
    const loadJobAndLookups = async () => {
      try {
        const [jobRes, catRes, stateRes, eduRes, desgRes, settingsRes] = await Promise.all([
          fetch(`/api/jobs?slug=${slug}`),
          fetch("/api/categories"),
          fetch("/api/states"),
          fetch("/api/educations"),
          fetch("/api/designations"),
          fetch("/api/settings"),
        ]);

        if (!jobRes.ok) {
          throw new Error("Job not found");
        }

        let settingsData: any = {};
        if (settingsRes && settingsRes.ok) {
          settingsData = await settingsRes.json();
        }

        let catData = [];
        if (catRes.ok) {
          catData = await catRes.json();
          setCategoriesList(catData);
        }

        let stateData = [];
        if (stateRes.ok) {
          stateData = await stateRes.json();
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

        const data = await jobRes.json();

        const currentUser = session?.user;
        const userRole = (currentUser as any)?.role;
        if (userRole === "author" && data.authorId !== currentUser?.id) {
          toast.error("Authors can only edit or delete their own created posts.");
          router.push("/jobs");
          return;
        }

        setJob(data);
        setIsDraft(data.isDraft ?? false);
        setVisibility(data.visibility ?? "public");
        setPublishedAt(data.publishedAt ? new Date(data.publishedAt) : new Date());

        // Populate fields
        setTitle(data.title || "");
        setEducation(data.education || "");
        setDesignation(data.designation || "");

        // Map database category/state to dropdown slugs robustly
        const rawCats = (data.category || "")
          .split(",")
          .map((c: string) => c.trim())
          .filter((c: string) => Boolean(c) && c.toLowerCase() !== "other");
        const mappedCats = rawCats.map((c: string) => {
          const cLower = c.toLowerCase();
          const matched = catData.find((cat: any) => cat.slug.toLowerCase() === cLower || cat.name.toLowerCase() === cLower);
          return matched ? matched.slug : (cLower === "latest-jobs" || cLower === "all india govt jobs" ? "current-job" : c);
        });
        setCategory(mappedCats.length > 0 ? mappedCats.join(", ") : "current-job");

        const stateLower = (data.state || "").toLowerCase().trim();
        const matchedState = stateData.find((s: any) => s.slug === stateLower || s.name.toLowerCase() === stateLower || s.code.toLowerCase() === stateLower);
        setStateName(matchedState ? matchedState.slug : (stateLower === 'all india' ? 'all-india' : stateLower));

        setFeatured(data.featured ? "yes" : "no");
        setSlugField(data.slug || "");
        setIsSlugManual(true);
        setMetaTitle(data.metaTitle || "");
        setMetaDescription(data.metaDescription || "");
        setFocusKeyword(data.focusKeyword || "");
        setSecondaryKeywords(data.secondaryKeywords || "");
        setTags(data.tags || "");
        setSchema(data.schema || "");
        setDescription(data.description || "");
        setLastDate(data.lastDate || "");
        setApplyLink(data.applyLink || "");
        setApplicantLogin(data.applicantLogin || "");
        setNotificationLink(data.notificationPdf || "");
        setOfficialWebsiteLink(data.officialWebsite || "");

        const isCustomTelegramValid = data.telegramLink && !data.telegramLink.includes("/...") && data.telegramLink.trim() !== "" && data.telegramLink !== "https://t.me/rupeshk";
        const isCustomWhatsappValid = data.whatsappLink && !data.whatsappLink.includes("/...") && data.whatsappLink.trim() !== "" && data.whatsappLink !== "https://chat.whatsapp.com/rupeshk";

        const sysTelegram = settingsData.telegramLink || (typeof window !== 'undefined' ? localStorage.getItem('telegramLink') : null) || "";
        const sysWhatsapp = settingsData.whatsappLink || (typeof window !== 'undefined' ? localStorage.getItem('whatsappLink') : null) || "";

        setTelegramLink(isCustomTelegramValid ? data.telegramLink : sysTelegram);
        setWhatsappLink(isCustomWhatsappValid ? data.whatsappLink : sysWhatsapp);
        setCheckEligibility(data.checkEligibility || "");

        let parsedLinks: any = [];
        try {
          if (data.customLinks) {
            parsedLinks = typeof data.customLinks === "string" ? JSON.parse(data.customLinks) : data.customLinks;
          }
        } catch (e) {
          console.error("Failed to parse customLinks:", e);
        }
        setCustomLinks(parsedLinks || []);

        let parsedFaqs: any = [];
        try {
          if (data.faqs) {
            parsedFaqs = typeof data.faqs === "string" ? JSON.parse(data.faqs) : data.faqs;
          }
        } catch (e) {
          console.error("Failed to parse faqs:", e);
        }
        setFaqs(parsedFaqs || []);
      } catch (err: any) {
        toast.error(err.message || "Failed to load job details");
      } finally {
        setIsLoading(false);
      }
    };
    loadJobAndLookups();
  }, [slug]);

  useEffect(() => {
    if (job && session?.user) {
      const userRole = (session.user as any)?.role;
      if (userRole === "author" && job.authorId !== session.user.id) {
        toast.error("Authors can only edit or delete their own created posts.");
        router.push("/jobs");
      }
    }
  }, [job, session, router]);

  const handleDelete = async () => {
    if (!job) return;

    try {
      const response = await fetch(`/api/jobs?id=${job.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to delete job post");
      }

      toast.success("Job post deleted successfully!");
      router.push("/jobs");
    } catch (error: any) {
      toast.error(error.message || "Failed to delete job post");
    }
  };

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
        // Append new education to comma-separated list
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

  const handleSubmit = async (e?: React.FormEvent, draftMode?: boolean) => {
    if (e) e.preventDefault();
    const targetDraft = draftMode !== undefined ? draftMode : isDraft;
    if (draftMode !== undefined) setIsDraft(draftMode);
    if (!job) return;

    const finalTitle = (title || "").trim() || (targetDraft ? "Untitled Draft" : "");
    if (!finalTitle) {
      toast.error("Job title is required to publish");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/jobs", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          isDraft: targetDraft,
          visibility,
          publishedAt: publishedAt.toISOString(),

          id: job.id,
          title: finalTitle,
          education: education || "graduate",
          category: category || "latest-jobs",
          stateName: stateName || "all-india",
          status,
          applyLink,
          applicantLogin,
          notificationLink,
          officialWebsiteLink,
          telegramLink,
          whatsappLink,
          checkEligibility,
          customLinks: JSON.stringify(customLinks),
          featured: featured === "yes",
          slug: slugify(slugField || finalTitle),
          metaTitle,
          metaDescription,
          focusKeyword,
          secondaryKeywords,
          tags,
          schema,
          description,
          lastDate: lastDate || "As per Rules",
          designation: designation.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update job post");
      }

      toast.success(targetDraft ? "Draft updated successfully!" : "Job post updated successfully!");
      const updatedSlug = data.slug || slugify(slugField || finalTitle);
      if (updatedSlug && updatedSlug !== slug) {
        router.push(`/jobs/${updatedSlug}/edit`);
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
        <p className="text-lg text-muted-foreground animate-pulse">Loading job details...</p>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] space-y-4">
        <p className="text-lg text-muted-foreground">Job not found</p>
        <Button type="button" onClick={() => router.push("/jobs")}>Back to Jobs</Button>
      </div>
    );
  }

  const userRole = (session?.user as any)?.role;
  if (userRole === "author" && job.authorId !== session?.user?.id) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] space-y-4 text-center px-4">
        <p className="text-xl font-bold text-destructive">Access Restricted</p>
        <p className="text-sm text-muted-foreground max-w-md">Authors can only edit or delete their own created posts. This post was created by another user or administrator.</p>
        <Button type="button" onClick={() => router.push("/jobs")}>Back to Jobs</Button>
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
            onClick={() => router.push("/jobs")}
            className="hover:bg-muted shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Briefcase className="h-5 w-5 sm:h-6 sm:w-6 text-blue-500 shrink-0" />
              Edit Job Post
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Editing: {job.title}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Button type="button" variant="outline" onClick={() => router.push("/jobs")} className="flex-1 sm:flex-initial">
            Cancel
          </Button>

        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <WordPressDragDropContainer
          storageKey="job_post_edit"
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
                        <Label htmlFor="title">Job Title *</Label>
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

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="education">Education *</Label>
                        <button
                          type="button"
                          onClick={() => setShowAddEducationInline(!showAddEducationInline)}
                          className="text-xs text-primary hover:underline cursor-pointer"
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
                            className="w-full justify-between text-left font-normal h-10 px-3 border-input bg-background hover:bg-background"
                          >
                            <span className="truncate">
                              {education || "Select Education(s)"}
                            </span>
                            <span className="text-muted-foreground text-xs ml-2 shrink-0">▼</span>
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[300px] p-3 space-y-3" align="start">
                          <div className="font-semibold text-xs text-muted-foreground pb-1 border-b">
                            Select Educations
                          </div>
                          <Input
                            placeholder="Search education..."
                            value={educationSearch}
                            onChange={(e) => setEducationSearch(e.target.value)}
                            className="h-8 text-xs"
                          />
                          <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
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
                                      className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer hover:bg-muted/50 p-1.5 rounded transition-colors"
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
                        <div className="flex items-center gap-2 pt-2 border-t border-border/40">
                          <Input
                            placeholder="New education name (e.g. B.Tech)"
                            value={newEducationName}
                            onChange={(e) => setNewEducationName(e.target.value)}
                            className="h-8 text-xs flex-1"
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={handleCreateEducationInline}
                            disabled={isCreatingEducationInline}
                            className="h-8 text-xs px-3"
                          >
                            {isCreatingEducationInline ? "Adding..." : "Add"}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setShowAddEducationInline(false)}
                            className="h-8 text-xs px-2 text-muted-foreground"
                          >
                            Cancel
                          </Button>
                        </div>
                      )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="category">Category *</Label>
                          <button
                            type="button"
                            onClick={() => setShowAddCategoryInline(!showAddCategoryInline)}
                            className="text-xs text-primary hover:underline cursor-pointer"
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
                                        return found ? found.name : (cTrim === "current-job" || cTrim === "latest-jobs" ? "All India Govt Jobs" : c.trim());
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

                        {showAddCategoryInline && (
                          <div className="flex items-center gap-2 pt-2 border-t border-border/40">
                            <Input
                              placeholder="New category name"
                              value={newCategoryName}
                              onChange={(e) => setNewCategoryName(e.target.value)}
                              className="h-8 text-xs flex-1"
                            />
                            <Button
                              type="button"
                              size="sm"
                              onClick={handleCreateCategoryInline}
                              disabled={isCreatingCategoryInline}
                              className="h-8 text-xs px-3"
                            >
                              {isCreatingCategoryInline ? "Adding..." : "Add"}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setShowAddCategoryInline(false)}
                              className="h-8 text-xs px-2 text-muted-foreground"
                            >
                              Cancel
                            </Button>
                          </div>
                        )}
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
                                {statesList.find(s => s.slug === stateName || s.name.toLowerCase() === stateName.toLowerCase())?.name || (stateName === 'all-india' ? 'All India' : stateName || "Select State")}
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
                                      onClick={() => setStateName(st.slug)}
                                      className={`w-full text-left px-2.5 py-1.5 rounded text-xs transition-colors flex items-center justify-between ${
                                        stateName === st.slug ? "bg-primary text-primary-foreground font-semibold" : "hover:bg-muted text-foreground"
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

                    <div className="grid gap-4 sm:grid-cols-2 pt-2">
                      <div className="space-y-2">
                        <Label htmlFor="lastDate">Last Date to Apply</Label>
                        <Input
                          id="lastDate"
                          value={lastDate}
                          onChange={(e) => setLastDate(e.target.value)}
                          placeholder="As per Rules"
                        />
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label htmlFor="designation">Designation</Label>
                          <button
                            type="button"
                            onClick={() => setShowAddDesignationInline(!showAddDesignationInline)}
                            className="text-xs text-primary hover:underline cursor-pointer"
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
                              className="w-full justify-between text-left font-normal h-10 px-3 border-input bg-background hover:bg-background"
                            >
                              <span className="truncate">
                                {designation || "Select Designation(s)"}
                              </span>
                              <span className="text-muted-foreground text-xs ml-2 shrink-0">▼</span>
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[300px] p-3 space-y-3" align="start">
                            <div className="font-semibold text-xs text-muted-foreground pb-1 border-b">
                              Select Designations
                            </div>
                            <Input
                              placeholder="Search designation..."
                              value={designationSearch}
                              onChange={(e) => setDesignationSearch(e.target.value)}
                              className="h-8 text-xs"
                            />
                            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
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
                                        className="flex items-center gap-2.5 text-xs text-foreground cursor-pointer hover:bg-muted/50 p-1.5 rounded transition-colors"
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
                          <div className="flex items-center gap-2 pt-2 border-t border-border/40">
                            <Input
                              placeholder="New designation name"
                              value={newDesignationName}
                              onChange={(e) => setNewDesignationName(e.target.value)}
                              className="h-8 text-xs flex-1"
                            />
                            <Button
                              type="button"
                              size="sm"
                              onClick={handleCreateDesignationInline}
                              disabled={isCreatingDesignationInline}
                              className="h-8 text-xs px-3"
                            >
                              {isCreatingDesignationInline ? "Adding..." : "Add"}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setShowAddDesignationInline(false)}
                              className="h-8 text-xs px-2 text-muted-foreground"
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
                <Card className="border-border/60">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold">Job Description (Rich HTML)</CardTitle>
                  </CardHeader>
                  <CardContent>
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
              title: "Status & Featured",
              defaultColumn: "sidebar",
              component: (
                <Card className="border-border/60">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold">Status</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="status">Job Status</Label>
                      <Select value={status} onValueChange={(val: any) => setStatus(val)}>
                        <SelectTrigger id="status">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          {jobStatusOptions.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="featured">Featured</Label>
                      <Select value={featured} onValueChange={setFeatured}>
                        <SelectTrigger id="featured">
                          <SelectValue placeholder="Select" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="yes">Yes - Show on Home</SelectItem>
                          <SelectItem value="no">No - Regular Post</SelectItem>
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
                      <Label htmlFor="notificationLink">Notification Link</Label>
                      <Input
                        id="notificationLink"
                        value={notificationLink}
                        onChange={(e) => setNotificationLink(e.target.value)}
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
                    <div className="pt-2 border-t border-border/40 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Social Channel Links</span>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleSyncSettingsLinks}
                          className="h-6 text-[11px] px-2 text-sky-600 border-sky-500/30 hover:bg-sky-500/10 gap-1 font-semibold"
                        >
                          <RefreshCw className="h-3 w-3" /> Sync Settings Links
                        </Button>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="telegramLink" className="flex flex-col gap-1">
                          <span>Join Telegram Channel Link</span>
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
                          <span>Join WhatsApp Channel Link</span>
                        </Label>
                        <Input
                          id="whatsappLink"
                          value={whatsappLink}
                          onChange={(e) => setWhatsappLink(e.target.value)}
                          placeholder="https://chat.whatsapp.com/..."
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="checkEligibility">Check Eligibility</Label>
                      <Input
                        id="checkEligibility"
                        value={checkEligibility}
                        onChange={(e) => setCheckEligibility(e.target.value)}
                        placeholder="https://..."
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
                      Delete Job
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

export default EditJobPage;