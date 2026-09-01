"use client";

import { useState, use, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Scroll, X } from "lucide-react";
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

interface EditYojanaPageProps {
  params: Promise<{
    slug: string;
  }>;
}

const EditYojanaPage = ({ params }: EditYojanaPageProps) => {
  const { data: session } = authClient.useSession();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const { slug } = use(params);
  const router = useRouter();
  const [yojana, setYojana] = useState<any>(null);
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
  const [authority, setAuthority] = useState("");
  const [status, setStatus] = useState("NEW");
  const [category, setCategory] = useState("current-job");
  const [state, setState] = useState("all-india");
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [statesList, setStatesList] = useState<any[]>([]);
  const [applyLink, setApplyLink] = useState("");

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
  const [notificationPdf, setNotificationPdf] = useState("");
  const [examCityDetails, setExamCityDetails] = useState("");
  const [examDateNotice, setExamDateNotice] = useState("");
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
    const loadYojana = async () => {
      try {
        const response = await fetch(`/api/yojanas?slug=${slug}`);
        if (!response.ok) {
          throw new Error("Sarkari Yojana not found");
        }
        const data = await response.json();

        const currentUser = session?.user;
        const userRole = (currentUser as any)?.role;
        if (userRole === "author" && data.authorId !== currentUser?.id) {
          toast.error("Authors can only edit or delete their own created posts.");
          router.push("/yojanas");
          return;
        }

        setYojana(data);
        setIsDraft(data.isDraft ?? false);
        setVisibility(data.visibility ?? "public");
        setPublishedAt(data.publishedAt ? new Date(data.publishedAt) : new Date());

        // Populate fields
        setTitle(data.title || "");
        setSlugField(data.slug || "");
        setIsSlugManual(!!data.slug);
        setAuthority(data.authority || "");
        setStatus(data.status || "NEW");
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
        setExamCityDetails(data.examCityDetails || "");
        setExamDateNotice(data.examDateNotice || "");
        setMetaTitle(data.metaTitle || "");
        setMetaDescription(data.metaDescription || "");
        setFocusKeyword(data.focusKeyword || "");
        setSecondaryKeywords(data.secondaryKeywords || "");
        setTags(data.tags || "");
        setSchema(data.schema || "");
        setDescription(data.description || "");

        let parsedLinks = [];
        if (data.customLinks) {
          try {
            parsedLinks = typeof data.customLinks === "string" ? JSON.parse(data.customLinks) : data.customLinks;
          } catch (e) {
            console.error("Failed to parse customLinks:", e);
          }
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
        toast.error("Failed to load Yojana details");
      } finally {
        setIsLoading(false);
      }
    };
    loadYojana();
  }, [slug]);

  useEffect(() => {
    if (yojana && session?.user) {
      const userRole = (session.user as any)?.role;
      if (userRole === "author" && yojana.authorId !== session.user.id) {
        toast.error("Authors can only edit or delete their own created posts.");
        router.push("/yojanas");
      }
    }
  }, [yojana, session, router]);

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
    if (!yojana) return;

    setIsDeleting(true);
    try {
      const response = await fetch(`/api/yojanas?id=${yojana.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to delete Yojana");
      }

      toast.success("Sarkari Yojana deleted successfully!");
      router.push("/yojanas");
    } catch (error: any) {
      toast.error(error.message || "Failed to delete Yojana");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSubmit = async (e?: React.FormEvent, draftMode?: boolean) => {
    if (e) e.preventDefault();
    const targetDraft = draftMode !== undefined ? draftMode : isDraft;
    if (draftMode !== undefined) setIsDraft(draftMode);
    if (!yojana) return;
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/yojanas", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          
          isDraft: targetDraft,
          visibility,
          publishedAt: publishedAt.toISOString(),
          id: yojana.id,
          title,
          category,
          state,
          authority,
          status,
          applyLink,
          description,
          officialWebsite,
          telegramLink,
          whatsappLink,
          notificationPdf,
          examCityDetails,
          examDateNotice,
          customLinks: JSON.stringify(customLinks),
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
        throw new Error(data.error || "Failed to update Yojana");
      }

      const updatedSlug = data.slug || slugify(slugField || title);
      toast.success(targetDraft ? "Draft updated successfully!" : "Sarkari Yojana updated successfully!");
      if (updatedSlug && updatedSlug !== slug) {
        router.push(`/yojanas/${updatedSlug}/edit`);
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
        <p className="text-lg text-muted-foreground animate-pulse">Loading Yojana details...</p>
      </div>
    );
  }

  if (!yojana) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] space-y-4">
        <p className="text-lg text-muted-foreground">Sarkari Yojana not found</p>
        <Button type="button" onClick={() => router.push("/yojanas")}>Back to Yojanas</Button>
      </div>
    );
  }

  const userRole = (session?.user as any)?.role;
  if (userRole === "author" && yojana.authorId !== session?.user?.id) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] space-y-4 text-center px-4">
        <p className="text-xl font-bold text-destructive">Access Restricted</p>
        <p className="text-sm text-muted-foreground max-w-md">Authors can only edit or delete their own created posts. This post was created by another user or administrator.</p>
        <Button type="button" onClick={() => router.push("/yojanas")}>Back to Yojanas</Button>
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
            onClick={() => router.push("/yojanas")}
            className="hover:bg-muted shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Scroll className="h-5 w-5 sm:h-6 sm:w-6 text-sky-500 shrink-0" />
              Edit Sarkari Yojana
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Editing: {yojana.title}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Button type="button" variant="outline" onClick={() => router.push("/yojanas")} className="flex-1 sm:flex-initial">
            Cancel
          </Button>
          
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <WordPressDragDropContainer
          storageKey="yojanas_edit"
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
                        <Label htmlFor="title">Yojana Title *</Label>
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
                      <Label htmlFor="authority">Issuing Authority / State *</Label>
                      <Input
                        id="authority"
                        value={authority}
                        onChange={(e) => setAuthority(e.target.value)}
                        required
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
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
              id: "yojana-description",
              title: "Yojana Details (Rich HTML)",
              defaultColumn: "main",
              isDraggable: false,
              component: (
                <Card className="border-border/60">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold">Yojana Details (Rich HTML) *</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <RichTextEditor
                      value={description}
                      onChange={setDescription}
                      placeholder="Draft detailed benefits, eligibility criteria, mandatory document checklist, apply guide tables..."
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
                <Card className="border-border/60">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg font-semibold">Status & Options</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="status">Status</Label>
                      <Select value={status} onValueChange={(val: any) => setStatus(val)}>
                        <SelectTrigger id="status">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NEW">New</SelectItem>
                          <SelectItem value="OUT">Out / Released</SelectItem>
                          <SelectItem value="UPDATE">Update</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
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
                      <Label htmlFor="applyLink">Apply Online Link *</Label>
                      <Input
                        id="applyLink"
                        value={applyLink}
                        onChange={(e) => setApplyLink(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="notificationPdf">Guidelines / PDF Link</Label>
                      <Input
                        id="notificationPdf"
                        value={notificationPdf}
                        onChange={(e) => setNotificationPdf(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="officialWebsite">Official Website Link</Label>
                      <Input
                        id="officialWebsite"
                        value={officialWebsite}
                        onChange={(e) => setOfficialWebsite(e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="telegramLink" className="flex flex-col gap-1">
                        <span>Telegram Channel Link</span>
                        <span className="text-xs text-muted-foreground font-normal">(Auto-fill)</span>
                      </Label>
                      <Input
                        id="telegramLink"
                        value={telegramLink}
                        onChange={(e) => setTelegramLink(e.target.value)}
                        placeholder="https://t.me/..."
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="whatsappLink" className="flex flex-col gap-1">
                        <span>WhatsApp Channel Link</span>
                        <span className="text-xs text-muted-foreground font-normal">(Auto-fill)</span>
                      </Label>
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
                          + Add Link
                        </Button>
                      </div>

                      {customLinks.length === 0 ? (
                        <p className="text-xs text-muted-foreground italic text-center py-2">No custom links added.</p>
                      ) : (
                        <div className="space-y-3">
                          {customLinks.map((link, index) => (
                            <div key={index} className="flex gap-2 items-start border border-border/60 p-2.5 rounded-lg bg-muted/20 relative group">
                              <div className="flex-1 space-y-2">
                                <div>
                                  <Label className="text-[10px] text-muted-foreground font-medium">Link Title</Label>
                                  <Input
                                    value={link.label}
                                    onChange={(e) => updateCustomLink(index, "label", e.target.value)}
                                    placeholder="e.g. Official Notification PDF"
                                    className="h-8 text-xs"
                                    required
                                  />
                                </div>
                                <div>
                                  <Label className="text-[10px] text-muted-foreground font-medium">URL</Label>
                                  <Input
                                    value={link.url}
                                    onChange={(e) => updateCustomLink(index, "url", e.target.value)}
                                    placeholder="https://..."
                                    className="h-8 text-xs"
                                    required
                                  />
                                </div>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => removeCustomLink(index)}
                                className="h-8 w-8 text-destructive hover:bg-destructive/10 shrink-0 mt-3"
                              >
                                <X className="h-4 w-4" />
                              </Button>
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
                      className="w-full text-xs font-bold"
                      onClick={() => setShowDeleteConfirm(true)}
                      disabled={isDeleting}
                    >
                      {isDeleting ? "Deleting..." : "Delete Yojana"}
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

export default EditYojanaPage;
