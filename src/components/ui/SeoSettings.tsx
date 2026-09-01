"use client";

import { useState, useMemo } from "react";
import {
  ChevronUp,
  ChevronDown,
  Sparkles,
  ArrowDownToLine,
  CheckCircle2,
  XCircle,
  Globe,
  FileText,
  Share2,
  Bot,
  Code2,
  Wand2,
  Search,
  Laptop,
  Smartphone,
  HelpCircle,
  Layers,
  ArrowRight,
  TrendingUp,
  Check,
  Loader2,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";

export interface SeoSettingsProps {
  metaTitle: string;
  setMetaTitle: (val: string) => void;
  focusKeyword: string;
  setFocusKeyword: (val: string) => void;
  secondaryKeywords: string;
  setSecondaryKeywords: (val: string) => void;
  tags: string;
  setTags: (val: string) => void;
  metaDescription: string;
  setMetaDescription: (val: string) => void;
  schema: string;
  setSchema: (val: string) => void;
  title?: string;
  slug?: string;
  content?: string;
  canonicalUrl?: string;
  setCanonicalUrl?: (val: string) => void;
  ogTitle?: string;
  setOgTitle?: (val: string) => void;
  ogDescription?: string;
  setOgDescription?: (val: string) => void;
  ogImage?: string;
  setOgImage?: (val: string) => void;
  robotsMeta?: string;
  setRobotsMeta?: (val: string) => void;
  isPillarContent?: boolean;
  setIsPillarContent?: (val: boolean) => void;
  faqs?: any[] | string;
}

// Exact Rank Math Power Words & Sentiment Dictionaries
const POWER_WORDS = [
  "official", "direct link", "apply online", "fast", "complete guide",
  "instant", "verified", "alert", "notification", "pdf", "results",
  "download", "syllabus", "admit card", "key", "cut off", "merit list",
  "selection", "eligibility", "form", "urgent", "must read", "latest"
];

const SENTIMENT_WORDS = [
  "best", "top", "official", "latest", "urgent", "new", "important",
  "complete", "free", "direct", "fast", "instant", "guaranteed",
  "easy", "simple", "proven", "breaking", "big", "great", "ultimate",
  "exclusive", "essential", "verified", "alert", "huge", "bonus"
];

const parseSeoData = (text: string) => {
  const data = {
    metaTitle: "",
    focusKeyword: "",
    secondaryKeywords: "",
    tags: "",
    metaDescription: "",
    schema: "",
  };

  const trimmedText = text.trim();

  try {
    let jsonText = trimmedText;
    if (jsonText.startsWith("```")) {
      const lines = jsonText.split("\n");
      if (lines[0].startsWith("```")) lines.shift();
      if (lines[lines.length - 1].startsWith("```")) lines.pop();
      jsonText = lines.join("\n").trim();
    }

    const parsed = JSON.parse(jsonText);
    const getJsonVal = (keys: string[]) => {
      for (const key of keys) {
        if (parsed[key] !== undefined && parsed[key] !== null) {
          return String(parsed[key]).trim();
        }
      }
      return "";
    };

    data.metaTitle = getJsonVal(["metaTitle", "meta_title", "title"]);
    data.focusKeyword = getJsonVal(["focusKeyword", "focus_keyword", "primaryKeyword", "primary_keyword", "focus", "keyword"]);
    data.secondaryKeywords = getJsonVal(["secondaryKeywords", "secondary_keywords", "lsiKeywords", "lsi_keywords", "keywords"]);
    data.tags = getJsonVal(["tags", "tag"]);
    data.metaDescription = getJsonVal(["metaDescription", "meta_description", "description", "desc"]);

    if (parsed.schema !== undefined && parsed.schema !== null) {
      data.schema = typeof parsed.schema === "object" ? JSON.stringify(parsed.schema, null, 2) : String(parsed.schema).trim();
    }

    if (Object.values(data).some(val => val !== "")) return data;
  } catch (e) {
    // Fallback text parsing
  }

  const lines = text.split("\n");
  let currentKey: keyof typeof data | null = null;
  const rawSections: Record<keyof typeof data, string[]> = {
    metaTitle: [], focusKeyword: [], secondaryKeywords: [], tags: [], metaDescription: [], schema: []
  };

  const keyMatchers = [
    { key: "metaTitle" as const, regex: /^\s*(?:meta\s+title|title)(?:\s*\([^)]*\))?\s*:/i },
    { key: "metaDescription" as const, regex: /^\s*(?:meta\s+description|description|desc)(?:\s*\([^)]*\))?\s*:/i },
    { key: "focusKeyword" as const, regex: /^\s*(?:focus\s+keyword|primary\s+keyword|focus|keyword)(?:\s*\([^)]*\))?\s*:/i },
    { key: "secondaryKeywords" as const, regex: /^\s*(?:secondary\s+keywords|lsi\s+keywords|keywords)(?:\s*\([^)]*\))?\s*:/i },
    { key: "tags" as const, regex: /^\s*tags?(?:\s*\([^)]*\))?\s*:/i },
    { key: "schema" as const, regex: /^\s*(?:advanced\s+json-ld\s+schema|schema\s+markup\s+suggestion|schema\s+markup|schema)(?:\s*\([^)]*\))?\s*:?/i }
  ];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let matchedKey: keyof typeof data | null = null;
    let contentAfterKey = "";

    for (const matcher of keyMatchers) {
      const match = line.match(matcher.regex);
      if (match) {
        matchedKey = matcher.key;
        contentAfterKey = line.substring(match[0].length).trim();
        break;
      }
    }

    if (matchedKey !== null) {
      currentKey = matchedKey;
      if (contentAfterKey) rawSections[currentKey].push(contentAfterKey);
    } else if (currentKey !== null) {
      rawSections[currentKey].push(line);
    }
  }

  data.metaTitle = rawSections.metaTitle.join(" ").replace(/\s+/g, " ").trim();
  data.focusKeyword = rawSections.focusKeyword.join(" ").replace(/\s+/g, " ").trim();
  data.secondaryKeywords = rawSections.secondaryKeywords.join(", ").replace(/\s+/g, " ").trim();
  data.tags = rawSections.tags.join(", ").replace(/\s+/g, " ").trim();
  data.metaDescription = rawSections.metaDescription.join(" ").replace(/\s+/g, " ").trim();
  data.schema = rawSections.schema.join("\n").trim();

  return data;
};

export const SeoSettings = ({
  metaTitle,
  setMetaTitle,
  focusKeyword,
  setFocusKeyword,
  secondaryKeywords,
  setSecondaryKeywords,
  tags,
  setTags,
  metaDescription,
  setMetaDescription,
  schema,
  setSchema,
  title = "",
  slug = "",
  content = "",
  canonicalUrl,
  setCanonicalUrl,
  ogTitle,
  setOgTitle,
  ogDescription,
  setOgDescription,
  ogImage,
  setOgImage,
  robotsMeta = "index, follow",
  setRobotsMeta,
  isPillarContent = false,
  setIsPillarContent,
  faqs,
}: SeoSettingsProps) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<"general" | "advanced" | "schema" | "social">("general");
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isEditSnippetOpen, setIsEditSnippetOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [devicePreview, setDevicePreview] = useState<"desktop" | "mobile">("desktop");
  const [schemaTemplate, setSchemaTemplate] = useState<string>("JobPosting");
  const [selectedSchemas, setSelectedSchemas] = useState<string[]>([
    "JobPosting",
    "Article",
    "FAQPage",
    "BreadcrumbList",
    "Organization",
  ]);
  const [isGeneratingAiSchema, setIsGeneratingAiSchema] = useState(false);

  // Accordion Expand/Collapse States for Rank Math Sections
  const [basicExpanded, setBasicExpanded] = useState(true);
  const [additionalExpanded, setAdditionalExpanded] = useState(true);
  const [titleReadabilityExpanded, setTitleReadabilityExpanded] = useState(true);
  const [contentReadabilityExpanded, setContentReadabilityExpanded] = useState(true);

  // Local state fallbacks
  const [localCanonical, setLocalCanonical] = useState(canonicalUrl || "");
  const [localOgTitle, setLocalOgTitle] = useState(ogTitle || "");
  const [localOgDescription, setLocalOgDescription] = useState(ogDescription || "");
  const [localOgImage, setLocalOgImage] = useState(ogImage || "");
  const [localRobots, setLocalRobots] = useState(robotsMeta);
  const [localPillar, setLocalPillar] = useState(isPillarContent);

  const effectiveCanonical = canonicalUrl !== undefined ? canonicalUrl : localCanonical;
  const updateCanonical = setCanonicalUrl || setLocalCanonical;

  const effectiveOgTitle = ogTitle !== undefined ? ogTitle : localOgTitle;
  const updateOgTitle = setOgTitle || setLocalOgTitle;

  const effectiveOgDescription = ogDescription !== undefined ? ogDescription : localOgDescription;
  const updateOgDescription = setOgDescription || setLocalOgDescription;

  const effectiveOgImage = ogImage !== undefined ? ogImage : localOgImage;
  const updateOgImage = setOgImage || setLocalOgImage;

  const effectiveRobots = robotsMeta !== undefined ? robotsMeta : localRobots;
  const updateRobots = setRobotsMeta || setLocalRobots;

  const effectivePillar = isPillarContent !== undefined ? isPillarContent : localPillar;
  const updatePillar = setIsPillarContent || setLocalPillar;

  const plainTextContent = useMemo(() => {
    return content.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  }, [content]);

  const effectiveTitle = metaTitle || title || "Sample Page - Move Sail";
  const effectiveSlug = slug || "sample-page";
  const effectiveDescription = metaDescription || plainTextContent.slice(0, 160) || "This is an example page. It's different from a blog post because it will stay in one place and show up in navigation.";
  const cleanKeyword = focusKeyword.trim().toLowerCase();

  // -------------------------------------------------------------
  // EXACT RANK MATH SEO AUDIT ENGINE
  // -------------------------------------------------------------
  const analysis = useMemo(() => {
    const titleLower = effectiveTitle.toLowerCase();
    const slugLower = effectiveSlug.toLowerCase();
    const descLower = effectiveDescription.toLowerCase();
    const contentLower = plainTextContent.toLowerCase();

    const hasFocusKeyword = cleanKeyword.length > 0;

    // 1. Basic SEO Checks (Exact Rank Math Phrasing & Logic)
    const kwInTitle = hasFocusKeyword && titleLower.includes(cleanKeyword);
    const kwInDesc = hasFocusKeyword && descLower.includes(cleanKeyword);
    const kwInSlug = hasFocusKeyword && slugLower.includes(cleanKeyword.replace(/\s+/g, "-"));

    const contentFirst10 = contentLower.slice(0, Math.max(120, Math.floor(contentLower.length * 0.1)));
    const kwInFirst10 = hasFocusKeyword && contentFirst10.includes(cleanKeyword);
    const kwInContent = hasFocusKeyword && contentLower.includes(cleanKeyword);

    const words = plainTextContent ? plainTextContent.split(/\s+/).filter(Boolean) : [];
    const wordCount = words.length;
    const wordCountPassed = wordCount >= 600;

    // 2. Additional SEO Checks
    const subheadings = (content.match(/<h[234][^>]*>(.*?)<\/h[234]>/gi) || []).map(h => h.replace(/<[^>]*>/g, "").toLowerCase());
    const kwInSubheadings = hasFocusKeyword && subheadings.some(h => h.includes(cleanKeyword));

    const altMatches = (content.match(/alt=["'](.*?)["']/gi) || []).map(a => a.toLowerCase());
    const kwInAlt = hasFocusKeyword && altMatches.some(alt => alt.includes(cleanKeyword));

    let kwCount = 0;
    if (hasFocusKeyword && wordCount > 0) {
      const regex = new RegExp(cleanKeyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
      kwCount = (contentLower.match(regex) || []).length;
    }
    const kwDensity = wordCount > 0 ? (kwCount / wordCount) * 100 : 0;
    const kwDensityPassed = hasFocusKeyword && kwDensity >= 0.6 && kwDensity <= 2.5;

    const urlLengthPassed = effectiveSlug.length <= 75;

    const externalLinks = (content.match(/href=["'](https?:\/\/(?!www\.fastsarkarialert\.com)[^"']+)["']/gi) || []).length;
    const hasOutboundLinks = externalLinks > 0;

    const internalLinks = (content.match(/href=["'](\/|https?:\/\/www\.fastsarkarialert\.com)[^"']*/gi) || []).length;
    const hasInternalLinks = internalLinks > 0 || content.includes("t.me/") || content.includes("whatsapp.com/");

    // 3. Title Readability
    const kwNearStart = hasFocusKeyword && titleLower.indexOf(cleanKeyword) <= 15;
    const hasSentiment = SENTIMENT_WORDS.some(w => titleLower.includes(w));
    const hasPowerWord = POWER_WORDS.some(w => titleLower.includes(w));
    const hasNumber = /\d+/.test(effectiveTitle);

    // 4. Content Readability
    const paragraphs = content.split(/<\/p>|<br\s*\/?>|\n\n/).filter(p => p.replace(/<[^>]*>/g, "").trim().length > 0);
    const avgParagraphWords = paragraphs.length > 0 ? wordCount / paragraphs.length : 0;
    const hasParagraphs = paragraphs.length > 0;
    const shortParagraphsPassed = hasParagraphs && avgParagraphWords <= 120;

    const hasTableOfContents = content.toLowerCase().includes("table of contents") || content.toLowerCase().includes("faq") || schema.includes("FAQPage");
    const hasRichMedia = content.includes("<img") || content.includes("<table") || content.includes("<iframe") || content.includes("<video");

    // SCORE CALCULATION (0-100)
    let score = 0;

    // Basic SEO (max 40)
    if (kwInTitle) score += 8;
    if (kwInDesc) score += 8;
    if (kwInSlug) score += 6;
    if (kwInFirst10) score += 6;
    if (kwInContent) score += 6;
    if (wordCountPassed) score += 6;

    // Additional (max 30)
    if (kwInSubheadings) score += 5;
    if (kwInAlt) score += 5;
    if (kwDensityPassed) score += 5;
    if (urlLengthPassed) score += 5;
    if (hasOutboundLinks) score += 5;
    if (hasInternalLinks) score += 5;

    // Title Readability (max 15)
    if (kwNearStart) score += 4;
    if (hasSentiment) score += 4;
    if (hasPowerWord) score += 4;
    if (hasNumber) score += 3;

    // Content Readability (max 15)
    if (shortParagraphsPassed) score += 5;
    if (hasTableOfContents) score += 5;
    if (hasRichMedia) score += 5;

    score = Math.min(100, Math.max(0, score));

    // Error Counters for Accordion Header Pills
    const basicErrors = [kwInTitle, kwInDesc, kwInSlug, kwInFirst10, kwInContent, wordCountPassed].filter(v => !v).length;
    const additionalErrors = [kwInSubheadings, kwInAlt, kwDensityPassed, urlLengthPassed, hasOutboundLinks, hasInternalLinks, hasFocusKeyword].filter(v => !v).length;
    const titleReadabilityErrors = [kwNearStart, hasSentiment, hasPowerWord, hasNumber].filter(v => !v).length;
    const contentReadabilityErrors = [shortParagraphsPassed, hasTableOfContents, hasRichMedia].filter(v => !v).length;

    return {
      score,
      wordCount,
      kwCount,
      kwDensity: kwDensity.toFixed(2),
      hasFocusKeyword,
      basicErrors,
      additionalErrors,
      titleReadabilityErrors,
      contentReadabilityErrors,
      basic: { kwInTitle, kwInDesc, kwInSlug, kwInFirst10, kwInContent, wordCountPassed },
      additional: { kwInSubheadings, kwInAlt, kwDensityPassed, urlLengthPassed, hasOutboundLinks, hasInternalLinks },
      titleReadability: { kwNearStart, hasSentiment, hasPowerWord, hasNumber },
      contentReadability: { shortParagraphsPassed, hasTableOfContents, hasRichMedia }
    };
  }, [cleanKeyword, effectiveTitle, effectiveSlug, effectiveDescription, plainTextContent, content, schema]);

  // Score Badge styling matching Rank Math Gutenberg button (light tint background, matching border & text color)
  const getScoreBadge = (score: number) => {
    if (score >= 80) return {
      bg: "bg-emerald-50 text-emerald-700 border-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-500",
      iconColor: "text-emerald-600 dark:text-emerald-400",
      label: "Good"
    };
    if (score >= 50) return {
      bg: "bg-amber-50 text-amber-700 border-amber-500 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-500",
      iconColor: "text-amber-500 dark:text-amber-400",
      label: "Fair"
    };
    return {
      bg: "bg-red-50 text-red-600 border-red-500 dark:bg-red-950/40 dark:text-red-400 dark:border-red-500",
      iconColor: "text-red-600 dark:text-red-400",
      label: "Needs Improvement"
    };
  };

  const badge = getScoreBadge(analysis.score);

  // Quick Import Handler
  const handleImport = () => {
    if (!importText.trim()) {
      toast.error("Please paste text or JSON before importing");
      return;
    }

    try {
      const parsedData = parseSeoData(importText);
      let importedCount = 0;
      if (parsedData.metaTitle) { setMetaTitle(parsedData.metaTitle); importedCount++; }
      if (parsedData.focusKeyword) { setFocusKeyword(parsedData.focusKeyword); importedCount++; }
      if (parsedData.secondaryKeywords) { setSecondaryKeywords(parsedData.secondaryKeywords); importedCount++; }
      if (parsedData.tags) { setTags(parsedData.tags); importedCount++; }
      if (parsedData.metaDescription) { setMetaDescription(parsedData.metaDescription); importedCount++; }
      if (parsedData.schema) { setSchema(parsedData.schema); importedCount++; }

      if (importedCount > 0) {
        toast.success(`Imported ${importedCount} Rank Math SEO fields!`);
        setIsImportModalOpen(false);
        setImportText("");
      } else {
        toast.error("Could not parse valid SEO fields.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to import SEO data");
    }
  };

  // AI Auto-Fixers
  const fixSentimentWord = () => {
    const newTitle = `${effectiveTitle} - Best & Official Update`;
    setMetaTitle(newTitle.slice(0, 60));
    toast.success("Added sentiment word 'Best & Official' to title!");
  };

  const fixPowerWord = () => {
    const newTitle = `${effectiveTitle} - Official Direct Link`;
    setMetaTitle(newTitle.slice(0, 60));
    toast.success("Added power word 'Official Direct Link' to title!");
  };

  const fixNumber = () => {
    const newTitle = `${effectiveTitle} 2026`;
    setMetaTitle(newTitle.slice(0, 60));
    toast.success("Added year '2026' number to title!");
  };

  const handleAutoOptimize = () => {
    const currentTitle = title || metaTitle || "Sarkari Result Notification 2026";
    const kw = focusKeyword || currentTitle.split(":")[0].split("-")[0].trim();

    const optimizedTitle = `${currentTitle} 2026: Official Direct Link`;
    const optimizedDesc = `Check official ${kw} 2026 details, online application form, admit card, syllabus and result date on Fast Sarkari Alert.`;

    setMetaTitle(optimizedTitle.slice(0, 60));
    setMetaDescription(optimizedDesc.slice(0, 160));
    if (!focusKeyword) setFocusKeyword(kw);
    if (!secondaryKeywords) setSecondaryKeywords(`${kw}, ${kw} 2026, sarkari result, official update`);
    if (!tags) setTags(`${kw.toLowerCase().replace(/\s+/g, ", ")}, sarkari, 2026`);

    toast.success("Rank Math SEO Fields Auto-Optimized with AI!");
  };

  // Generate Multi-Schema JSON-LD (@graph)
  const handleGenerateMultiSchemas = (schemasToGenerate?: string[]) => {
    const targetSchemas = schemasToGenerate || selectedSchemas;
    if (targetSchemas.length === 0) {
      toast.error("Please select at least one schema type to generate");
      return;
    }

    const graphNodes: any[] = [];
    const siteUrl = "https://www.fastsarkarialert.com";
    const postUrl = effectiveSlug ? `${siteUrl}/post/${effectiveSlug}` : siteUrl;

    if (targetSchemas.includes("JobPosting")) {
      const futureValidThrough = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
      const titleToTest = effectiveTitle || "";

      const STATE_CONFIGS = [
        { region: "Uttar Pradesh", locality: "Lucknow", postalCode: "226001", street: "Uttar Pradesh Government Administrative Complex / Recruitment Board, Lucknow", regex: /\b(up|uttar\s*pradesh|upprpb|uppsc|upsssc|lucknow|kanpur|varanasi|prayagraj|noida|ghaziabad|gorakhpur|meerut|bareilly|agra)\b/i },
        { region: "Bihar", locality: "Patna", postalCode: "800001", street: "Bihar State Recruitment Board / Secretariat, Patna", regex: /\b(bihar|bpsc|bssc|bpssc|csbc|btsc|patna|gaya|muzaffarpur|bhagalpur)\b/i },
        { region: "Rajasthan", locality: "Jaipur", postalCode: "302001", street: "Rajasthan Administrative Secretariat / Recruitment Commission, Jaipur", regex: /\b(rajasthan|rpsc|rsmssb|rssb|jaipur|jodhpur|udaipur|kota|bikaner|ajmer)\b/i },
        { region: "Madhya Pradesh", locality: "Bhopal", postalCode: "462001", street: "Madhya Pradesh Mantralaya / Staff Selection Board, Bhopal", regex: /\b(mp|madhya\s*pradesh|mppsc|mpeb|mpesb|vyapam|bhopal|indore|gwalior|jabalpur)\b/i },
        { region: "Haryana", locality: "Panchkula", postalCode: "134112", street: "Haryana Staff Selection Commission, Bays Building, Panchkula", regex: /\b(haryana|hssc|hpsc|panchkula|gurugram|gurgaon|faridabad|rohtak|hisar|karnal)\b/i },
        { region: "Uttarakhand", locality: "Dehradun", postalCode: "248001", street: "Uttarakhand Secretariat / Commission, Dehradun", regex: /\b(uttarakhand|ukpsc|uksssc|uk|uttaranchal|dehradun|haridwar|haldwani|roorkee)\b/i },
        { region: "Jharkhand", locality: "Ranchi", postalCode: "834001", street: "Jharkhand State Administrative Center, Ranchi", regex: /\b(jharkhand|jpsc|jssc|ranchi|jamshedpur|dhanbad|bokaro)\b/i },
        { region: "Maharashtra", locality: "Mumbai", postalCode: "400032", street: "Maharashtra Mantralaya / Public Service Commission, Mumbai", regex: /\b(maharashtra|mpsc|mumbai|pune|nagpur|nashik|thane)\b/i },
        { region: "West Bengal", locality: "Kolkata", postalCode: "700001", street: "Nabanna / West Bengal Recruitment Commission, Kolkata", regex: /\b(west\s*bengal|wb|wbpsc|wbprb|kolkata|howrah|siliguri)\b/i },
        { region: "Gujarat", locality: "Gandhinagar", postalCode: "382010", street: "Gujarat Sachivalaya / Commission, Gandhinagar", regex: /\b(gujarat|gpsc|gsssb|ahmedabad|surat|vadodara|rajkot|gandhinagar)\b/i },
        { region: "Punjab", locality: "Chandigarh", postalCode: "160017", street: "Punjab Civil Secretariat / Recruitment Board, Chandigarh", regex: /\b(punjab|ppsc|psssb|ludhiana|amritsar|jalandhar|patiala)\b/i },
        { region: "Himachal Pradesh", locality: "Shimla", postalCode: "171002", street: "Himachal Pradesh Secretariat, Shimla", regex: /\b(himachal\s*pradesh|hp|hppsc|hpssc|shimla|dharamshala|mandi)\b/i },
        { region: "Chhattisgarh", locality: "Raipur", postalCode: "492002", street: "Mahanadi Bhawan, Nava Raipur", regex: /\b(chhattisgarh|cg|cgpsc|cgvyapam|raipur|bilaspur|durg|bhilai)\b/i },
        { region: "Odisha", locality: "Bhubaneswar", postalCode: "751001", street: "Odisha Lok Seva Bhawan / OPSC, Bhubaneswar", regex: /\b(odisha|orissa|opsc|osssc|ossc|bhubaneswar|cuttack)\b/i },
        { region: "Assam", locality: "Guwahati", postalCode: "781006", street: "Assam Secretariat, Dispur, Guwahati", regex: /\b(assam|apsc|slprb|guwahati|dispur|silchar)\b/i },
        { region: "Tamil Nadu", locality: "Chennai", postalCode: "600009", street: "Fort St. George / TNPSC Road, Chennai", regex: /\b(tamil\s*nadu|tn|tnpsc|tnusrb|chennai|coimbatore|madurai)\b/i },
        { region: "Karnataka", locality: "Bengaluru", postalCode: "560001", street: "Vidhana Soudha / KPSC Udyoga Soudha, Bengaluru", regex: /\b(karnataka|kpsc|ksp|bengaluru|bangalore|mysuru)\b/i },
        { region: "Kerala", locality: "Thiruvananthapuram", postalCode: "695004", street: "Kerala PSC Office, Pattom, Thiruvananthapuram", regex: /\b(kerala|kpsc|thiruvananthapuram|trivandrum|kochi)\b/i },
        { region: "Andhra Pradesh", locality: "Vijayawada", postalCode: "520002", street: "AP State Secretariat / APPSC, Vijayawada", regex: /\b(andhra\s*pradesh|ap|appsc|amaravati|vijayawada|visakhapatnam)\b/i },
        { region: "Telangana", locality: "Hyderabad", postalCode: "500001", street: "BRKR Bhavan / TSPSC Office, Nampally, Hyderabad", regex: /\b(telangana|ts|tspsc|hyderabad|secunderabad|warangal)\b/i },
        { region: "Jammu and Kashmir", locality: "Srinagar", postalCode: "190001", street: "Civil Secretariat, Srinagar / Jammu", regex: /\b(jammu\s*and\s*kashmir|jammu|kashmir|jk|jkssb|jkpsc|srinagar)\b/i },
        { region: "Chandigarh", locality: "Chandigarh", postalCode: "160017", street: "Chandigarh Administration Secretariat, Sector 9, Chandigarh", regex: /\b(chandigarh)\b/i },
        { region: "Delhi", locality: "New Delhi", postalCode: "110001", street: "Central Secretariat / Government Recruitment Division, New Delhi", regex: /\b(delhi|dsssb|delhi\s*police|drdo|isro|ssc|upsc|nta|ibps|rbi|sbi|lic|central|all\s*india)\b/i },
      ];

      const matchedState = STATE_CONFIGS.find(cfg => cfg.regex.test(titleToTest));
      const jobLoc = matchedState ? {
        "@type": "Place",
        "address": {
          "@type": "PostalAddress",
          "streetAddress": matchedState.street,
          "addressLocality": matchedState.locality,
          "addressRegion": matchedState.region,
          "postalCode": matchedState.postalCode,
          "addressCountry": "IN"
        }
      } : {
        "@type": "Place",
        "address": {
          "@type": "PostalAddress",
          "streetAddress": "Central Secretariat / Government Recruitment Division, New Delhi",
          "addressLocality": "New Delhi",
          "addressRegion": "Delhi",
          "postalCode": "110001",
          "addressCountry": "IN"
        }
      };

      const hiringOrgName = matchedState
        ? `${matchedState.region} Government / Recruitment Department`
        : "Government of India / Recruitment Board";

      graphNodes.push({
        "@type": "JobPosting",
        "title": effectiveTitle || "Government Job Recruitment 2026",
        "description": effectiveDescription || "Latest sarkari job recruitment notification, eligibility criteria, age limit, application fee and online application details.",
        "identifier": {
          "@type": "PropertyValue",
          "name": "Fast Sarkari Alert",
          "value": effectiveSlug || "job-recruitment-2026"
        },
        "datePosted": new Date().toISOString().split("T")[0],
        "validThrough": futureValidThrough,
        "employmentType": "FULL_TIME",
        "directApply": true,
        "hiringOrganization": {
          "@type": "Organization",
          "name": hiringOrgName,
          "sameAs": siteUrl
        },
        "jobLocation": jobLoc,
        "baseSalary": {
          "@type": "MonetaryAmount",
          "currency": "INR",
          "value": {
            "@type": "QuantitativeValue",
            "minValue": 19900,
            "maxValue": 63200,
            "unitText": "MONTH"
          }
        },
        "url": postUrl
      });
    }

    if (targetSchemas.includes("Article")) {
      graphNodes.push({
        "@type": "NewsArticle",
        "headline": effectiveTitle || "Government Notification 2026",
        "description": effectiveDescription || "Get the latest official notification, key dates, eligibility, and direct links.",
        "mainEntityOfPage": postUrl,
        "datePublished": new Date().toISOString(),
        "dateModified": new Date().toISOString(),
        "author": {
          "@type": "Organization",
          "name": "Fast Sarkari Alert Team",
          "url": siteUrl
        },
        "publisher": {
          "@type": "Organization",
          "name": "Fast Sarkari Alert",
          "logo": {
            "@type": "ImageObject",
            "url": `${siteUrl}/logo.png`
          }
        }
      });
    }

    if (targetSchemas.includes("FAQPage")) {
      let activeFaqs: Array<{ question: string; answer: string }> = [];

      if (Array.isArray(faqs) && faqs.length > 0) {
        activeFaqs = faqs.filter((f) => f && f.question && f.answer);
      } else if (typeof faqs === "string" && faqs.trim()) {
        try {
          const parsed = JSON.parse(faqs);
          if (Array.isArray(parsed)) {
            activeFaqs = parsed.filter((f: any) => f && f.question && f.answer);
          }
        } catch {
          // ignore
        }
      }

      if (activeFaqs.length > 0) {
        graphNodes.push({
          "@type": "FAQPage",
          "mainEntity": activeFaqs.map((f) => ({
            "@type": "Question",
            "name": f.question.trim(),
            "acceptedAnswer": {
              "@type": "Answer",
              "text": f.answer.trim(),
            },
          })),
        });
      } else {
        graphNodes.push({
          "@type": "FAQPage",
          "mainEntity": [
            {
              "@type": "Question",
              "name": `What is the last date to apply for ${effectiveTitle || "this recruitment"}?`,
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Check the official key dates and notification summary table on Fast Sarkari Alert.",
              },
            },
            {
              "@type": "Question",
              "name": `How to apply online for ${effectiveTitle || "this post"}?`,
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Click the direct application link provided in the official links section on Fast Sarkari Alert.",
              },
            },
            {
              "@type": "Question",
              "name": `What is the eligibility criteria for ${effectiveTitle || "this vacancy"}?`,
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Check the detailed educational qualification, age limit, and category-wise relaxation criteria in the official notification table.",
              },
            },
          ],
        });
      }
    }

    if (targetSchemas.includes("BreadcrumbList")) {
      graphNodes.push({
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": siteUrl
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": effectiveTitle || "Notification Details",
            "item": postUrl
          }
        ]
      });
    }

    if (targetSchemas.includes("Organization")) {
      graphNodes.push({
        "@type": "Organization",
        "name": "Fast Sarkari Alert",
        "url": siteUrl,
        "logo": `${siteUrl}/logo.png`,
        "sameAs": [
          "https://t.me/fastsarkarialert",
          "https://www.facebook.com/Fastsarkarialert",
          "https://www.instagram.com/Fastsarkarialert"
        ]
      });
    }

    if (targetSchemas.includes("WebPage")) {
      graphNodes.push({
        "@type": "WebPage",
        "name": effectiveTitle || "Fast Sarkari Alert Portal",
        "url": postUrl,
        "description": effectiveDescription
      });
    }

    const multiSchemaPayload = JSON.stringify(
      {
        "@context": "https://schema.org",
        "@graph": graphNodes
      },
      null,
      2
    );

    setSchema(multiSchemaPayload);
    toast.success(`Generated ${targetSchemas.length} Multi-Schema JSON-LD Markup!`);
  };

  const handleGenerateWithGemini = async () => {
    if (selectedSchemas.length === 0) {
      toast.error("Please select at least one schema type to generate");
      return;
    }

    setIsGeneratingAiSchema(true);
    const toastId = toast.loading("Gemini AI is analyzing title & FAQ section...");

    try {
      let activeFaqs: Array<{ question: string; answer: string }> = [];
      if (Array.isArray(faqs) && faqs.length > 0) {
        activeFaqs = faqs.filter((f) => f && f.question && f.answer);
      } else if (typeof faqs === "string" && faqs.trim()) {
        try {
          const parsed = JSON.parse(faqs);
          if (Array.isArray(parsed)) {
            activeFaqs = parsed.filter((f: any) => f && f.question && f.answer);
          }
        } catch {
          // ignore
        }
      }

      const res = await fetch("/api/ai/generate-schema", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: effectiveTitle,
          slug: effectiveSlug,
          description: effectiveDescription,
          content: plainTextContent,
          selectedSchemas,
          faqs: activeFaqs.length > 0 ? activeFaqs : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data?.error || "Gemini API generation failed");
      }

      setSchema(data.schema);
      toast.success("✨ Schema generated with Gemini AI (Title-Tailored Location & FAQs)!", { id: toastId });
    } catch (err: any) {
      console.warn("Gemini API fallback to client generator:", err);
      handleGenerateMultiSchemas();
      toast.success("Generated schema with title-matched location (Offline Fallback)", { id: toastId });
    } finally {
      setIsGeneratingAiSchema(false);
    }
  };

  return (
    <Card className="border border-border/80 shadow-sm rounded-lg overflow-hidden bg-card">
      {/* Top Gutenberg Rank Math Header Bar */}
      {/* Quick Import Modal */}
      <Dialog open={isImportModalOpen} onOpenChange={setIsImportModalOpen}>
        <DialogTrigger asChild>
          <Button type="button" variant="outline" size="sm" className="h-6 text-[10px] gap-1 px-2">
            <ArrowDownToLine className="h-3 w-3 text-emerald-500" />
            Import
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-lg bg-card">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-bold text-sm">
              <ArrowDownToLine className="h-4 w-4 text-emerald-500" />
              Import SEO Fields
            </DialogTitle>
            <DialogDescription className="text-xs">
              Paste raw SEO text or JSON payload to auto-extract fields.
            </DialogDescription>
          </DialogHeader>

          <Textarea
            placeholder="Meta Title: ...&#10;Focus Keyword: ...&#10;Meta Description: ..."
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            className="h-[200px] font-mono text-xs"
          />

          <DialogFooter className="flex justify-between items-center">
            <button type="button" onClick={() => setImportText("")} className="text-xs text-muted-foreground hover:text-red-500">
              Clear
            </button>
            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsImportModalOpen(false)}>Cancel</Button>
              <Button type="button" size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={handleImport}>
                Apply
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <CardHeader className="flex flex-row items-center justify-between py-2.5 px-2.5 border-b border-border/60 bg-muted/20 gap-1.5">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-xs font-bold text-foreground whitespace-nowrap">Rank Math</span>
          {/* Gutenberg Style Score Pill Badge */}
          <div className={`px-2 py-0.5 rounded border text-[11px] font-bold ${badge.bg} flex items-center gap-1 shadow-2xs cursor-pointer whitespace-nowrap shrink-0`}>
            <TrendingUp className={`h-3.5 w-3.5 ${badge.iconColor} shrink-0`} />
            <span className="whitespace-nowrap">{analysis.score} / 100</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAutoOptimize}
            className="h-6 text-[10px] gap-1 px-2 text-amber-600 border-amber-500/30 hover:bg-amber-50"
          >
            <Wand2 className="h-3 w-3" />
            Content AI
          </Button>



          <button
            type="button"
            className="h-6 w-6 rounded hover:bg-muted flex items-center justify-center text-muted-foreground"
            onClick={() => setIsCollapsed(!isCollapsed)}
          >
            {isCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </button>
        </div>
      </CardHeader>

      {!isCollapsed && (
        <CardContent className="p-0">
          {/* Rank Math Icon Tabs Header */}
          <div className="flex items-center border-b border-border/60 bg-muted/10 px-2 justify-around">
            <button
              type="button"
              onClick={() => setActiveTab("general")}
              className={`py-2 px-3 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-all ${activeTab === "general" ? "border-sky-500 text-sky-600 bg-background" : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
            >
              <FileText className="h-3.5 w-3.5" />
              General
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("advanced")}
              className={`py-2 px-3 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-all ${activeTab === "advanced" ? "border-sky-500 text-sky-600 bg-background" : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
            >
              <Bot className="h-3.5 w-3.5" />
              Advanced
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("schema")}
              className={`py-2 px-3 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-all ${activeTab === "schema" ? "border-sky-500 text-sky-600 bg-background" : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
            >
              <Code2 className="h-3.5 w-3.5" />
              Schema
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("social")}
              className={`py-2 px-3 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-all ${activeTab === "social" ? "border-sky-500 text-sky-600 bg-background" : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
            >
              <Share2 className="h-3.5 w-3.5" />
              Social
            </button>
          </div>

          <div className="p-3 space-y-4">
            {/* ------------------------------------------------------------- */}
            {/* TAB 1: GENERAL (Matching Rank Math Screenshots 1, 2, 3, 4, 5) */}
            {/* ------------------------------------------------------------- */}
            {activeTab === "general" && (
              <div className="space-y-4 text-xs">
                {/* Preview Box */}
                <div className="border border-border/60 rounded-md p-3 space-y-2 bg-background">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Preview</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsEditSnippetOpen(true)}
                      className="h-6 text-[10px] px-2 bg-sky-500/10 text-sky-600 border-sky-500/20 hover:bg-sky-500/20"
                    >
                      Edit Snippet
                    </Button>
                  </div>

                  <div className="border rounded p-2.5 bg-white dark:bg-zinc-950 font-sans space-y-1">
                    <p className="text-[11px] text-zinc-500 truncate">
                      https://www.fastsarkarialert.com › {effectiveSlug}
                    </p>
                    <h3 className="text-sm font-semibold text-blue-700 dark:text-blue-400 truncate">
                      {effectiveTitle}
                    </h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2">
                      {effectiveDescription}
                    </p>
                  </div>
                </div>

                {/* Edit Snippet Dialog */}
                <Dialog open={isEditSnippetOpen} onOpenChange={setIsEditSnippetOpen}>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle className="text-sm font-bold">Edit Snippet</DialogTitle>
                      <DialogDescription className="text-xs">
                        Customize Title, Permalink URL, and Description snippet.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">SEO Title ({metaTitle.length}/60)</Label>
                        <Input value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} placeholder="Title..." />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs font-semibold">Meta Description ({metaDescription.length}/160)</Label>
                        <Textarea value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} placeholder="Description..." className="h-20" />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button type="button" size="sm" onClick={() => setIsEditSnippetOpen(false)}>Save Snippet</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                {/* Focus Keyword Input with Content AI button */}
                <div className="space-y-1.5 border border-border/60 rounded-md p-2.5 bg-card">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="focusKeyword" className="text-xs font-bold flex items-center gap-1">
                      Focus Keyword <HelpCircle className="h-3 w-3 text-muted-foreground" />
                    </Label>
                    <button
                      type="button"
                      onClick={handleAutoOptimize}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 font-semibold border border-purple-500/20 flex items-center gap-1"
                    >
                      <Wand2 className="h-2.5 w-2.5" /> Content AI
                    </button>
                  </div>
                  <Input
                    id="focusKeyword"
                    value={focusKeyword}
                    onChange={(e) => setFocusKeyword(e.target.value)}
                    placeholder="Example: Rank Math SEO"
                    className="h-8 text-xs"
                  />
                </div>

                {/* Pillar Content Checkbox */}
                <div className="flex items-center gap-2 px-1">
                  <input
                    type="checkbox"
                    id="pillar-content-check"
                    checked={effectivePillar}
                    onChange={(e) => updatePillar(e.target.checked)}
                    className="rounded border-gray-300 text-sky-600 focus:ring-sky-500 h-3.5 w-3.5"
                  />
                  <Label htmlFor="pillar-content-check" className="text-xs font-normal text-foreground flex items-center gap-1 cursor-pointer">
                    This post is Pillar Content <HelpCircle className="h-3 w-3 text-muted-foreground" />
                  </Label>
                </div>

                {/* ------------------------------------------------------------- */}
                {/* 1. BASIC SEO ACCORDION (Exact Rank Math Screenshot 2) */}
                {/* ------------------------------------------------------------- */}
                <div className="border border-border/60 rounded-md overflow-hidden bg-card">
                  <div
                    onClick={() => setBasicExpanded(!basicExpanded)}
                    className="flex items-center justify-between p-2.5 bg-muted/20 cursor-pointer select-none border-b border-border/40"
                  >
                    <span className="font-bold text-xs text-foreground">Basic SEO</span>
                    <div className="flex items-center gap-2">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${analysis.basicErrors === 0 ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" : "bg-red-500/10 text-red-600 border border-red-500/20"}`}>
                        {analysis.basicErrors === 0 ? "All Passed" : `${analysis.basicErrors} Errors`}
                      </span>
                      {basicExpanded ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />}
                    </div>
                  </div>

                  {basicExpanded && (
                    <div className="p-2.5 space-y-2 text-xs">
                      {/* Check 1 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {analysis.basic.kwInTitle ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <span className={analysis.basic.kwInTitle ? "text-foreground" : "text-muted-foreground"}>
                            Add Focus Keyword to the SEO title.
                          </span>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>

                      {/* Check 2 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {analysis.basic.kwInDesc ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <span className={analysis.basic.kwInDesc ? "text-foreground" : "text-muted-foreground"}>
                            Add Focus Keyword to your SEO Meta Description.
                          </span>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>

                      {/* Check 3 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {analysis.basic.kwInSlug ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <span className={analysis.basic.kwInSlug ? "text-foreground" : "text-muted-foreground"}>
                            Use Focus Keyword in the URL.
                          </span>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>

                      {/* Check 4 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {analysis.basic.kwInFirst10 ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <span className={analysis.basic.kwInFirst10 ? "text-foreground" : "text-muted-foreground"}>
                            Use Focus Keyword at the beginning of your content.
                          </span>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>

                      {/* Check 5 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {analysis.basic.kwInContent ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <span className={analysis.basic.kwInContent ? "text-foreground" : "text-muted-foreground"}>
                            Use Focus Keyword in the content.
                          </span>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>

                      {/* Check 6 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 flex-1">
                          {analysis.basic.wordCountPassed ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <div className="space-y-0.5">
                            <span className={analysis.basic.wordCountPassed ? "text-foreground" : "text-muted-foreground"}>
                              Content is {analysis.wordCount} words long. Consider using at least 600 words.
                            </span>
                            {!analysis.basic.wordCountPassed && (
                              <button type="button" onClick={handleAutoOptimize} className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 font-semibold border border-purple-500/20 flex items-center gap-1 mt-0.5">
                                <Wand2 className="h-2.5 w-2.5" /> Fix with AI
                              </button>
                            )}
                          </div>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>
                    </div>
                  )}
                </div>

                {/* ------------------------------------------------------------- */}
                {/* 2. ADDITIONAL ACCORDION (Exact Rank Math Screenshot 3) */}
                {/* ------------------------------------------------------------- */}
                <div className="border border-border/60 rounded-md overflow-hidden bg-card">
                  <div
                    onClick={() => setAdditionalExpanded(!additionalExpanded)}
                    className="flex items-center justify-between p-2.5 bg-muted/20 cursor-pointer select-none border-b border-border/40"
                  >
                    <span className="font-bold text-xs text-foreground">Additional</span>
                    <div className="flex items-center gap-2">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${analysis.additionalErrors === 0 ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" : "bg-red-500/10 text-red-600 border border-red-500/20"}`}>
                        {analysis.additionalErrors === 0 ? "All Passed" : `${analysis.additionalErrors} Errors`}
                      </span>
                      {additionalExpanded ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />}
                    </div>
                  </div>

                  {additionalExpanded && (
                    <div className="p-2.5 space-y-2 text-xs">
                      {/* Check 1 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {analysis.additional.kwInSubheadings ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <span className={analysis.additional.kwInSubheadings ? "text-foreground" : "text-muted-foreground"}>
                            Use Focus Keyword in subheading(s) like H2, H3, H4, etc..
                          </span>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>

                      {/* Check 2 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {analysis.additional.kwInAlt ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <span className={analysis.additional.kwInAlt ? "text-foreground" : "text-muted-foreground"}>
                            Add an image with your Focus Keyword as alt text.
                          </span>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>

                      {/* Check 3 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {analysis.additional.kwDensityPassed ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <span className={analysis.additional.kwDensityPassed ? "text-foreground" : "text-muted-foreground"}>
                            Keyword Density is {analysis.kwDensity}. Aim for around 1% Keyword Density.
                          </span>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>

                      {/* Check 4 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {analysis.additional.urlLengthPassed ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <span className={analysis.additional.urlLengthPassed ? "text-foreground font-semibold" : "text-muted-foreground"}>
                            {analysis.additional.urlLengthPassed ? `URL is ${effectiveSlug.length} characters long. Kudos!` : `URL is ${effectiveSlug.length} characters long. Consider shortening.`}
                          </span>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>

                      {/* Check 5 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {analysis.additional.hasOutboundLinks ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <span className={analysis.additional.hasOutboundLinks ? "text-foreground" : "text-muted-foreground"}>
                            {analysis.additional.hasOutboundLinks ? "Great! Outbound links found in content." : "No outbound links were found. Link out to external resources."}
                          </span>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>

                      {/* Check 6 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {analysis.additional.hasInternalLinks ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <span className={analysis.additional.hasInternalLinks ? "text-foreground" : "text-muted-foreground"}>
                            {analysis.additional.hasInternalLinks ? "You are linking to other resources on your website which is great." : "Add internal links to other resources on your website."}
                          </span>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>
                    </div>
                  )}
                </div>

                {/* ------------------------------------------------------------- */}
                {/* 3. TITLE READABILITY ACCORDION (Exact Rank Math Screenshot 4) */}
                {/* ------------------------------------------------------------- */}
                <div className="border border-border/60 rounded-md overflow-hidden bg-card">
                  <div
                    onClick={() => setTitleReadabilityExpanded(!titleReadabilityExpanded)}
                    className="flex items-center justify-between p-2.5 bg-muted/20 cursor-pointer select-none border-b border-border/40"
                  >
                    <span className="font-bold text-xs text-foreground">Title Readability</span>
                    <div className="flex items-center gap-2">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${analysis.titleReadabilityErrors === 0 ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" : "bg-red-500/10 text-red-600 border border-red-500/20"}`}>
                        {analysis.titleReadabilityErrors === 0 ? "All Passed" : `${analysis.titleReadabilityErrors} Errors`}
                      </span>
                      {titleReadabilityExpanded ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />}
                    </div>
                  </div>

                  {titleReadabilityExpanded && (
                    <div className="p-2.5 space-y-2 text-xs">
                      {/* Check 1 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {analysis.titleReadability.kwNearStart ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <span className={analysis.titleReadability.kwNearStart ? "text-foreground" : "text-muted-foreground"}>
                            Use the Focus Keyword near the beginning of SEO title.
                          </span>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>

                      {/* Check 2 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 flex-1">
                          {analysis.titleReadability.hasSentiment ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <div className="space-y-0.5">
                            <span className={analysis.titleReadability.hasSentiment ? "text-foreground" : "text-muted-foreground"}>
                              Your title {analysis.titleReadability.hasSentiment ? "contains" : "doesn't contain"} a positive or a negative sentiment word.
                            </span>
                            {!analysis.titleReadability.hasSentiment && (
                              <button type="button" onClick={fixSentimentWord} className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 font-semibold border border-purple-500/20 flex items-center gap-1 mt-0.5">
                                <Wand2 className="h-2.5 w-2.5" /> Fix with AI
                              </button>
                            )}
                          </div>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>

                      {/* Check 3 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 flex-1">
                          {analysis.titleReadability.hasPowerWord ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <div className="space-y-0.5">
                            <span className={analysis.titleReadability.hasPowerWord ? "text-foreground" : "text-muted-foreground"}>
                              Your title {analysis.titleReadability.hasPowerWord ? "contains a power word." : "doesn't contain a power word. Add at least one."}
                            </span>
                            {!analysis.titleReadability.hasPowerWord && (
                              <button type="button" onClick={fixPowerWord} className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 font-semibold border border-purple-500/20 flex items-center gap-1 mt-0.5">
                                <Wand2 className="h-2.5 w-2.5" /> Fix with AI
                              </button>
                            )}
                          </div>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>

                      {/* Check 4 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 flex-1">
                          {analysis.titleReadability.hasNumber ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <div className="space-y-0.5">
                            <span className={analysis.titleReadability.hasNumber ? "text-foreground" : "text-muted-foreground"}>
                              Your SEO title {analysis.titleReadability.hasNumber ? "contains a number." : "doesn't contain a number."}
                            </span>
                            {!analysis.titleReadability.hasNumber && (
                              <button type="button" onClick={fixNumber} className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 font-semibold border border-purple-500/20 flex items-center gap-1 mt-0.5">
                                <Wand2 className="h-2.5 w-2.5" /> Fix with AI
                              </button>
                            )}
                          </div>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>
                    </div>
                  )}
                </div>

                {/* ------------------------------------------------------------- */}
                {/* 4. CONTENT READABILITY ACCORDION (Exact Rank Math Screenshot 5) */}
                {/* ------------------------------------------------------------- */}
                <div className="border border-border/60 rounded-md overflow-hidden bg-card">
                  <div
                    onClick={() => setContentReadabilityExpanded(!contentReadabilityExpanded)}
                    className="flex items-center justify-between p-2.5 bg-muted/20 cursor-pointer select-none border-b border-border/40"
                  >
                    <span className="font-bold text-xs text-foreground">Content Readability</span>
                    <div className="flex items-center gap-2">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${analysis.contentReadabilityErrors === 0 ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20" : "bg-red-500/10 text-red-600 border border-red-500/20"}`}>
                        {analysis.contentReadabilityErrors === 0 ? "All Passed" : `${analysis.contentReadabilityErrors} Errors`}
                      </span>
                      {contentReadabilityExpanded ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />}
                    </div>
                  </div>

                  {contentReadabilityExpanded && (
                    <div className="p-2.5 space-y-2 text-xs">
                      {/* Check 1 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {analysis.contentReadability.hasTableOfContents ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <span className={analysis.contentReadability.hasTableOfContents ? "text-foreground font-semibold" : "text-muted-foreground"}>
                            {analysis.contentReadability.hasTableOfContents ? "Table of Contents / FAQ Schema included." : "You don't seem to be using a Table of Contents section or FAQ."}
                          </span>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>

                      {/* Check 2 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {analysis.contentReadability.shortParagraphsPassed ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <span className={analysis.contentReadability.shortParagraphsPassed ? "text-foreground font-semibold" : "text-muted-foreground"}>
                            {analysis.contentReadability.shortParagraphsPassed
                              ? "You are using short paragraphs."
                              : (analysis.wordCount === 0 ? "Your content does not contain any paragraphs." : "At least one paragraph is too long. Consider using shorter paragraphs.")}
                          </span>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>

                      {/* Check 3 */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          {analysis.contentReadability.hasRichMedia ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />
                          )}
                          <span className={analysis.contentReadability.hasRichMedia ? "text-foreground font-semibold" : "text-muted-foreground"}>
                            {analysis.contentReadability.hasRichMedia ? "Rich media like images, tables, or videos found." : "You are not using rich media like images or videos."}
                          </span>
                        </div>
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Secondary Keywords & Search Tags */}
                <div className="space-y-3 pt-2">
                  <div className="space-y-1">
                    <Label htmlFor="secondaryKeywords" className="text-xs font-bold">Secondary Keywords (LSI)</Label>
                    <Input id="secondaryKeywords" value={secondaryKeywords} onChange={(e) => setSecondaryKeywords(e.target.value)} placeholder="keyword 1, keyword 2..." className="h-8 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="tags" className="text-xs font-bold">Search Tags</Label>
                    <Input id="tags" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="tag1, tag2..." className="h-8 text-xs" />
                  </div>
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB 2: ADVANCED */}
            {/* ------------------------------------------------------------- */}
            {activeTab === "advanced" && (
              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <Label className="font-bold">Robots Meta</Label>
                  <Select value={effectiveRobots.includes("noindex") ? "noindex" : "index"} onValueChange={(val) => updateRobots(`${val}, ${effectiveRobots.includes("nofollow") ? "nofollow" : "follow"}`)}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="index">Index</SelectItem>
                      <SelectItem value="noindex">Noindex</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="font-bold">Canonical URL</Label>
                  <Input value={effectiveCanonical} onChange={(e) => updateCanonical(e.target.value)} placeholder="https://www.fastsarkarialert.com/canonical-url" className="h-8 text-xs" />
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB 3: SCHEMA (Ultra-Clean Sidebar Design) */}
            {/* ------------------------------------------------------------- */}
            {activeTab === "schema" && (
              <div className="space-y-3.5 text-xs">
                <div className="p-3 bg-muted/30 rounded-lg border border-border/60 space-y-3">
                  {/* Header Row */}
                  <div className="flex items-center justify-between gap-2">
                    <Label className="font-bold text-foreground flex items-center gap-1.5 text-xs truncate">
                      <Code2 className="h-4 w-4 text-sky-500 shrink-0" />
                      Multi-Schema Selection
                    </Label>
                    <span className="text-[10px] bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 px-2 py-0.5 rounded-full font-mono font-bold shrink-0">
                      {selectedSchemas.length} Active
                    </span>
                  </div>

                  {/* Preset Selector Dropdown */}
                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold text-muted-foreground">Load Recommended Presets:</Label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const jobPreset = ["JobPosting", "Article", "FAQPage", "BreadcrumbList", "Organization"];
                          setSelectedSchemas(jobPreset);
                          handleGenerateMultiSchemas(jobPreset);
                        }}
                        className="h-7 text-[10px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-600 hover:text-white transition-colors truncate px-2"
                      >
                        💼 Job (5 Schemas)
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const defaultPreset = ["Article", "FAQPage", "BreadcrumbList", "Organization"];
                          setSelectedSchemas(defaultPreset);
                          handleGenerateMultiSchemas(defaultPreset);
                        }}
                        className="h-7 text-[10px] font-medium bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30 hover:bg-sky-600 hover:text-white transition-colors truncate px-2"
                      >
                        📋 Post (4 Schemas)
                      </Button>
                    </div>
                  </div>

                  {/* 2-Column Clean Checkbox Grid */}
                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    {[
                      { id: "JobPosting", label: "JobPosting" },
                      { id: "Article", label: "Article" },
                      { id: "FAQPage", label: "FAQPage" },
                      { id: "BreadcrumbList", label: "Breadcrumbs" },
                      { id: "Organization", label: "Organization" },
                      { id: "WebPage", label: "WebPage" },
                    ].map((item) => {
                      const isChecked = selectedSchemas.includes(item.id === "Breadcrumbs" ? "BreadcrumbList" : item.id);
                      const schemaKey = item.id === "Breadcrumbs" ? "BreadcrumbList" : item.id;
                      return (
                        <div
                          key={schemaKey}
                          onClick={() => {
                            if (isChecked) {
                              setSelectedSchemas(selectedSchemas.filter((s) => s !== schemaKey));
                            } else {
                              setSelectedSchemas([...selectedSchemas, schemaKey]);
                            }
                          }}
                          className={`flex items-center gap-2 p-2 rounded-md border cursor-pointer select-none transition-all ${isChecked
                            ? "bg-sky-500/15 border-sky-500/40 text-foreground font-semibold"
                            : "bg-background/60 border-border/50 text-muted-foreground hover:border-border"
                            }`}
                        >
                          <div
                            className={`w-3.5 h-3.5 rounded border flex items-center justify-center transition-colors shrink-0 ${isChecked
                                ? "bg-sky-500 border-sky-500 text-white"
                                : "border-muted-foreground/40 bg-background/50"
                              }`}
                          >
                            {isChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </div>
                          <span className="text-[11px] truncate leading-none">{item.label}</span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Generate Button Group */}
                  <div className="flex flex-col gap-1.5 mt-1">
                    <Button
                      type="button"
                      size="sm"
                      disabled={isGeneratingAiSchema}
                      onClick={handleGenerateWithGemini}
                      className="w-full h-8 text-xs bg-gradient-to-r from-violet-600 via-indigo-600 to-sky-600 hover:from-violet-700 hover:via-indigo-700 hover:to-sky-700 text-white font-bold gap-1.5 rounded-md shadow-xs transition-all"
                    >
                      {isGeneratingAiSchema ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-white shrink-0" />
                          <span>Generating with Gemini AI...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                          <span>Generate with Gemini AI (Title-Based Location)</span>
                        </>
                      )}
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isGeneratingAiSchema}
                      onClick={() => handleGenerateMultiSchemas()}
                      className="w-full h-7 text-[11px] bg-background hover:bg-muted/80 text-foreground font-medium gap-1.5 rounded-md border-border/80"
                    >
                      <Code2 className="h-3 w-3 text-sky-500 shrink-0" />
                      <span>Instant Standard Generator</span>
                    </Button>
                  </div>
                </div>

                {/* Textarea Code Editor */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <Label className="font-bold text-foreground">Generated Schema Code:</Label>
                    <span className="text-[10px] text-muted-foreground">JSON-LD format</span>
                  </div>
                  <Textarea
                    value={schema}
                    onChange={(e) => setSchema(e.target.value)}
                    placeholder='{"@context": "https://schema.org", "@graph": [...]}'
                    className="h-44 font-mono text-[11px] leading-relaxed p-2.5 bg-muted/20 border-border/60 rounded-md"
                  />
                </div>
              </div>
            )}

            {/* ------------------------------------------------------------- */}
            {/* TAB 4: SOCIAL */}
            {/* ------------------------------------------------------------- */}
            {activeTab === "social" && (
              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <Label className="font-bold">Social Title</Label>
                  <Input value={effectiveOgTitle} onChange={(e) => updateOgTitle(e.target.value)} placeholder="OG Title..." className="h-8 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold">Social Description</Label>
                  <Textarea value={effectiveOgDescription} onChange={(e) => updateOgDescription(e.target.value)} placeholder="OG Description..." className="h-16 text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="font-bold">Social Image URL</Label>
                  <Input value={effectiveOgImage} onChange={(e) => updateOgImage(e.target.value)} placeholder="https://.../image.jpg" className="h-8 text-xs" />
                </div>
              </div>
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
};
