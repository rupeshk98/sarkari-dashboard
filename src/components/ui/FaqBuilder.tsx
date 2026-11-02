"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { HelpCircle, Plus, Trash2, ArrowDownToLine, Sparkles, FileCode, Code, Zap, CheckCircle2, RotateCcw } from "lucide-react";
import { toast } from "sonner";

export interface FaqItem {
  question: string;
  answer: string;
}

interface FaqBuilderProps {
  faqs: FaqItem[];
  onChange: (faqs: FaqItem[]) => void;
}

// Helper to decode HTML entities and strip HTML tags while keeping text clean
const stripHtmlAndDecode = (html: string): string => {
  if (!html) return "";
  if (typeof window !== "undefined" && typeof DOMParser !== "undefined") {
    try {
      const doc = new DOMParser().parseFromString(html, "text/html");
      return (doc.body.textContent || "").trim();
    } catch {
      // Fallback below
    }
  }
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
};

// Helper to clean Question text (strips Q:, Q1., 1., Question:, etc.)
const cleanQuestionText = (text: string): string => {
  return text
    .replace(/^(?:Q\d*[\.:\)]|\bQuestion\s*\d*[\.:\)]|\bQ\b[\.:]|\b\d+[\.:\)])\s*/i, "")
    .replace(/^[\s\-\*\•\–]+/g, "")
    .trim();
};

// Helper to clean Answer text (strips A:, Ans:, Answer:, etc.)
const cleanAnswerText = (text: string): string => {
  return text
    .replace(/^(?:A\d*[\.:\)]|\bAns\b[\.:\)]|\bAnswer\s*\d*[\.:\)]|\bA\b[\.:])\s*/i, "")
    .replace(/^[\s\-\*\•\–]+/g, "")
    .trim();
};

// Robust HTML FAQ Extractor
export const extractFaqsFromHtml = (rawHtml: string): FaqItem[] => {
  if (!rawHtml || !rawHtml.trim()) return [];

  const html = rawHtml.trim();
  const results: FaqItem[] = [];
  const seenQuestions = new Set<string>();

  const addFaqItem = (q: string, a: string) => {
    const cleanQ = cleanQuestionText(stripHtmlAndDecode(q));
    const cleanA = cleanAnswerText(stripHtmlAndDecode(a));
    if (cleanQ && cleanQ.length >= 3 && !seenQuestions.has(cleanQ.toLowerCase())) {
      seenQuestions.add(cleanQ.toLowerCase());
      results.push({ question: cleanQ, answer: cleanA });
    }
  };

  // 1. First, search for JSON-LD scripts or JSON Schema in the HTML
  const scriptRegex = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let scriptMatch;
  while ((scriptMatch = scriptRegex.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(scriptMatch[1].trim());
      const entities = parsed?.mainEntity || (Array.isArray(parsed) ? parsed : (parsed?.["@graph"] || []));
      if (Array.isArray(entities)) {
        for (const item of entities) {
          if (item?.name || item?.question || item?.["@type"] === "Question") {
            const q = item.name || item.question || item.text || "";
            const ansObj = item.acceptedAnswer || item.suggestedAnswer || item.answer;
            const a = typeof ansObj === "object" ? (ansObj.text || ansObj.name || "") : (ansObj || "");
            addFaqItem(q, a);
          }
        }
      }
    } catch {
      // Ignore JSON parse errors
    }
  }

  if (results.length > 0) return results;

  // 2. DOM Parser (Browser environment)
  if (typeof window !== "undefined" && typeof DOMParser !== "undefined") {
    try {
      const doc = new DOMParser().parseFromString(html, "text/html");

      // Remove script/style tags from DOM to avoid false positives
      doc.querySelectorAll("script, style, noscript, svg").forEach((el) => el.remove());

      // Strategy A: <details> and <summary>
      const detailsList = doc.querySelectorAll("details");
      if (detailsList.length > 0) {
        detailsList.forEach((detail) => {
          const summary = detail.querySelector("summary");
          if (summary) {
            const q = summary.textContent || "";
            const clone = detail.cloneNode(true) as HTMLElement;
            clone.querySelector("summary")?.remove();
            const a = clone.textContent || "";
            addFaqItem(q, a);
          }
        });
        if (results.length > 0) return results;
      }

      // Strategy B: <dl>, <dt>, <dd>
      const dlList = doc.querySelectorAll("dl");
      if (dlList.length > 0) {
        dlList.forEach((dl) => {
          const dts = dl.querySelectorAll("dt");
          dts.forEach((dt) => {
            const q = dt.textContent || "";
            let next = dt.nextElementSibling;
            let aText = "";
            while (next && next.tagName.toLowerCase() === "dd") {
              aText += (aText ? "\n" : "") + (next.textContent || "");
              next = next.nextElementSibling;
            }
            addFaqItem(q, aText);
          });
        });
        if (results.length > 0) return results;
      }

      // Strategy C: Common FAQ / Accordion classes (.faq-item, .accordion-item, .schema-faq-section, etc.)
      const classFaqItems = doc.querySelectorAll(
        ".faq-item, .faq_item, .faq-block, .faq, .accordion-item, .schema-faq-section, .wp-block-yoast-faq-block, [itemtype*='Question']"
      );
      if (classFaqItems.length > 0) {
        classFaqItems.forEach((item) => {
          const qEl = item.querySelector(
            ".faq-question, .faq_question, .accordion-header, .accordion-button, .schema-faq-question, h2, h3, h4, h5, [itemprop='name']"
          );
          const aEl = item.querySelector(
            ".faq-answer, .faq_answer, .accordion-body, .accordion-collapse, .schema-faq-answer, p, [itemprop='acceptedAnswer'], [itemprop='text']"
          );
          if (qEl) {
            const q = qEl.textContent || "";
            const a = aEl && aEl !== qEl ? aEl.textContent || "" : "";
            addFaqItem(q, a);
          }
        });
        if (results.length > 0) return results;
      }

      // Strategy D: Table rows with Q&A
      const tables = doc.querySelectorAll("table");
      if (tables.length > 0) {
        tables.forEach((table) => {
          const rows = table.querySelectorAll("tr");
          rows.forEach((row) => {
            const cells = row.querySelectorAll("td, th");
            if (cells.length === 2) {
              const firstCellText = cells[0].textContent || "";
              const secondCellText = cells[1].textContent || "";
              if (
                firstCellText.includes("?") ||
                /^q[\d\.:\s]/i.test(firstCellText.trim()) ||
                /(what|how|when|where|why|eligibility|age|date|fee)/i.test(firstCellText)
              ) {
                addFaqItem(firstCellText, secondCellText);
              }
            }
          });
        });
        if (results.length > 0) return results;
      }

      // Strategy E: Headings or bold/strong elements followed by paragraphs/text
      const questionElements = doc.querySelectorAll(
        "h2, h3, h4, h5, h6, p > strong, p > b, div > strong, div > b, li > strong, li > b, strong, b"
      );

      questionElements.forEach((el) => {
        const text = (el.textContent || "").trim();
        const isQuestion =
          text.endsWith("?") ||
          /^(q\d*[\.:\)]|question\s*\d*[\.:\)]|faq\s*\d*[\.:\)])/i.test(text) ||
          /^(what|how|when|where|why|who|which|is|can|will|do|does|are|selection process|eligibility criteria)/i.test(text);

        if (isQuestion && text.length > 5 && text.length < 350) {
          let parent = el;
          if (el.tagName === "STRONG" || el.tagName === "B") {
            parent = el.closest("p, div, li") || el;
          }

          let next = parent.nextElementSibling;
          const answerParts: string[] = [];

          if (parent.textContent && parent.textContent !== text) {
            const fullText = parent.textContent.trim();
            if (fullText.startsWith(text)) {
              const remaining = fullText.slice(text.length).trim();
              if (remaining.length > 5) {
                answerParts.push(remaining);
              }
            }
          }

          while (next) {
            const nextTag = next.tagName.toLowerCase();
            const nextText = (next.textContent || "").trim();

            if (
              ["h1", "h2", "h3", "h4", "h5", "h6"].includes(nextTag) ||
              next.querySelector("strong, b")?.textContent?.includes("?") ||
              nextText.endsWith("?") ||
              /^(q\d*[\.:\)]|question\s*\d*[\.:\)]|faq\s*\d*[\.:\)])/i.test(nextText)
            ) {
              break;
            }

            if (nextText) {
              answerParts.push(nextText);
            }

            if (answerParts.length >= 2) break;
            next = next.nextElementSibling;
          }

          addFaqItem(text, answerParts.join("\n\n"));
        }
      });

      if (results.length > 0) return results;

      // Strategy F: Paragraph scan for "Q:" and "Ans:"
      const allParagraphs = doc.querySelectorAll("p, div, li");
      let currentQ = "";
      allParagraphs.forEach((p) => {
        const pText = (p.textContent || "").trim();
        if (/^(q\d*[\.:\)]|question\s*\d*[\.:\)])/i.test(pText) || (pText.includes("?") && pText.length < 250)) {
          if (currentQ) {
            addFaqItem(currentQ, "");
          }
          currentQ = pText;
        } else if (/^(a\d*[\.:\)]|ans\b[\.:\)]|answer\s*\d*[\.:\)])/i.test(pText)) {
          if (currentQ) {
            addFaqItem(currentQ, pText);
            currentQ = "";
          }
        }
      });
      if (currentQ) {
        addFaqItem(currentQ, "");
      }
    } catch (e) {
      console.error("DOMParser FAQ extraction failed:", e);
    }
  }

  return results;
};

export const FaqBuilder = ({ faqs, onChange }: FaqBuilderProps) => {
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isHtmlModalOpen, setIsHtmlModalOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [htmlSourceText, setHtmlSourceText] = useState("");
  const [replaceExisting, setReplaceExisting] = useState(false);

  const addFaq = () => {
    onChange([...faqs, { question: "", answer: "" }]);
  };

  const removeFaq = (index: number) => {
    onChange(faqs.filter((_, i) => i !== index));
  };

  const updateFaq = (index: number, field: "question" | "answer", value: string) => {
    const updated = [...faqs];
    updated[index] = { ...updated[index], [field]: value };
    onChange(updated);
  };

  // Auto-Generate Standard Sarkari Recruitment FAQs
  const handleAutoGenerateFaqs = () => {
    const standardFaqs: FaqItem[] = [
      {
        question: "What is the last date to apply for this recruitment?",
        answer: "Please check the official key dates table provided in the post summary section for exact deadlines.",
      },
      {
        question: "How can I submit the online application form?",
        answer: "Click the official 'Apply Online' direct link under the Important Links section on this page to visit the portal.",
      },
      {
        question: "What is the age limit and eligibility criteria?",
        answer: "Age limit and qualification requirements are detailed in the official summary table above and in the notification PDF.",
      },
      {
        question: "How to download official notification PDF?",
        answer: "Click the direct 'Download Notification PDF' link in the Important Links table to view or save the official notice.",
      },
    ];

    if (replaceExisting) {
      onChange(standardFaqs);
    } else {
      onChange([...faqs, ...standardFaqs]);
    }
    setIsImportModalOpen(false);
    toast.success("Added 4 Standard Sarkari FAQs to inputs!");
  };

  // Extract FAQs specifically from HTML Source
  const handleFetchFaqsFromHtml = () => {
    if (!htmlSourceText || !htmlSourceText.trim()) {
      toast.error("Please paste HTML source code first");
      return;
    }

    const extracted = extractFaqsFromHtml(htmlSourceText);

    if (extracted.length === 0) {
      toast.error("No FAQs found in the provided HTML source. Please check the code.");
      return;
    }

    if (replaceExisting) {
      onChange(extracted);
    } else {
      onChange([...faqs, ...extracted]);
    }

    toast.success(`⚡ Successfully fetched and populated ${extracted.length} FAQs from HTML source!`);
    setHtmlSourceText("");
    setIsHtmlModalOpen(false);
  };

  // Parse Text / JSON / HTML to Extract FAQs from generic modal
  const handleParseAndImportFaqs = () => {
    if (!importText || !importText.trim()) {
      toast.error("Please paste FAQ text, JSON, or HTML first");
      return;
    }

    const raw = importText.trim();
    let extracted: FaqItem[] = [];

    // Check if input is HTML
    if (raw.includes("<") && (raw.includes("</") || raw.includes("/>") || raw.includes("<script") || raw.includes("<div") || raw.includes("<p") || raw.includes("<table") || raw.includes("<h"))) {
      extracted = extractFaqsFromHtml(raw);
    }

    // 1. Try parsing JSON format (Schema.org / JSON-LD / Array)
    if (extracted.length === 0) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.mainEntity)) {
          extracted = parsed.mainEntity
            .map((item: any) => ({
              question: cleanQuestionText(item.name || item.question || ""),
              answer: cleanAnswerText(typeof item.acceptedAnswer === "object" ? item.acceptedAnswer.text : (item.answer || item.acceptedAnswer || "")),
            }))
            .filter((f: FaqItem) => f.question);
        } else if (Array.isArray(parsed)) {
          extracted = parsed
            .map((item: any) => ({
              question: cleanQuestionText(item.question || item.title || item.q || item.name || ""),
              answer: cleanAnswerText(item.answer || item.desc || item.a || (typeof item.acceptedAnswer === "object" ? item.acceptedAnswer.text : item.acceptedAnswer) || ""),
            }))
            .filter((f: FaqItem) => f.question);
        }
      } catch {
        // Not JSON, fall through to text parser
      }
    }

    // 2. Text Parser: Split by empty space / blank lines
    if (extracted.length === 0) {
      const blocks = raw.split(/\n\s*\n+/);

      for (const block of blocks) {
        const clean = block.trim();
        if (!clean) continue;

        const lines = clean.split("\n").map((l) => l.trim()).filter(Boolean);
        if (lines.length === 0) continue;

        if (lines.length === 1) {
          const singleLine = lines[0];
          if (singleLine.includes("?") && !singleLine.endsWith("?")) {
            const qPart = singleLine.slice(0, singleLine.indexOf("?") + 1);
            const aPart = singleLine.slice(singleLine.indexOf("?") + 1);
            extracted.push({
              question: cleanQuestionText(qPart),
              answer: cleanAnswerText(aPart),
            });
          } else {
            extracted.push({
              question: cleanQuestionText(singleLine),
              answer: "",
            });
          }
        } else {
          const rawQ = lines[0];
          const rawA = lines.slice(1).join("\n");
          const q = cleanQuestionText(rawQ);
          const a = cleanAnswerText(rawA);

          if (q) {
            extracted.push({ question: q, answer: a });
          }
        }
      }

      if (extracted.length <= 1 && raw.includes("\n")) {
        const allLines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
        if (allLines.length >= 2) {
          const paired: FaqItem[] = [];
          for (let i = 0; i < allLines.length; i += 2) {
            const q = cleanQuestionText(allLines[i]);
            const a = i + 1 < allLines.length ? cleanAnswerText(allLines[i + 1]) : "";
            if (q) {
              paired.push({ question: q, answer: a });
            }
          }
          if (paired.length > extracted.length) {
            extracted = paired;
          }
        }
      }
    }

    if (extracted.length === 0) {
      toast.error("Could not detect any FAQ items. Please check the text format.");
      return;
    }

    if (replaceExisting) {
      onChange(extracted);
    } else {
      onChange([...faqs, ...extracted]);
    }
    setImportText("");
    setIsImportModalOpen(false);
    toast.success(`Successfully imported ${extracted.length} FAQs into inputs!`);
  };

  const detectedHtmlCount = htmlSourceText.trim() ? extractFaqsFromHtml(htmlSourceText).length : 0;

  return (
    <div className="rounded-2xl border border-border/60 bg-card shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border/40 bg-muted/15 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-amber-500 shadow-sm" />
            <HelpCircle className="h-4 w-4 text-primary" /> Frequently Asked Questions (FAQs)
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Add common questions and answers for Google schema & reader clarity
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* HTML Source / Fetch FAQ Modal */}
          <Dialog open={isHtmlModalOpen} onOpenChange={setIsHtmlModalOpen}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs font-bold text-amber-500 border-amber-500/30 hover:bg-amber-500/10 bg-amber-500/5 shadow-2xs rounded-xl"
              >
                <Code className="h-3.5 w-3.5 text-amber-500" /> HTML Source
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl bg-card border-border/70 rounded-2xl shadow-2xl backdrop-blur-xl">
              <DialogHeader>
                <div className="flex items-center justify-between gap-2 pr-6">
                  <DialogTitle className="flex items-center gap-2 font-bold text-base text-foreground">
                    <Code className="h-4 w-4 text-amber-500" />
                    Fetch FAQs from HTML Source
                  </DialogTitle>
                  {detectedHtmlCount > 0 && (
                    <Badge variant="outline" className="text-xs bg-emerald-500/10 text-emerald-500 border-emerald-500/30 font-bold px-2 py-0.5 gap-1">
                      <CheckCircle2 className="h-3 w-3" /> {detectedHtmlCount} FAQs Detected
                    </Badge>
                  )}
                </div>
                <DialogDescription className="text-xs text-muted-foreground">
                  Paste raw HTML source code (from tables, accordions, schema, or article headers) to automatically extract and populate FAQs.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <FileCode className="h-3.5 w-3.5 text-amber-500" /> Paste HTML Source Code
                    </label>
                    {htmlSourceText && (
                      <button
                        type="button"
                        onClick={() => setHtmlSourceText("")}
                        className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" /> Clear
                      </button>
                    )}
                  </div>
                  <Textarea
                    value={htmlSourceText}
                    onChange={(e) => setHtmlSourceText(e.target.value)}
                    placeholder={`Paste your HTML source code here...\n\nSupported Formats:\n• <h3>When is the admit card released?</h3><p>Admit card is out on official portal.</p>\n• <details><summary>What is the exam date?</summary><p>Exam date is 15 August 2026.</p></details>\n• <script type="application/ld+json">{"@type":"FAQPage", "mainEntity":[...]}</script>\n• <table><tr><td>What is the fee?</td><td>Rs. 100</td></tr></table>\n• <div class="faq-item"><h4>Q: Age limit?</h4><p>18-27 years.</p></div>`}
                    className="h-64 font-mono text-xs bg-muted/20 border-border/70 focus-visible:ring-amber-500/30 leading-relaxed"
                  />
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-lg border border-border/50 bg-muted/10 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer text-muted-foreground hover:text-foreground select-none">
                    <input
                      type="checkbox"
                      checked={replaceExisting}
                      onChange={(e) => setReplaceExisting(e.target.checked)}
                      className="rounded border-border accent-amber-500"
                    />
                    <span>Replace all existing FAQs (uncheck to append)</span>
                  </label>
                  <span className="text-[11px] text-muted-foreground font-mono">
                    {detectedHtmlCount > 0 ? `${detectedHtmlCount} items ready` : "Waiting for HTML..."}
                  </span>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-border/40">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsHtmlModalOpen(false)}
                    className="text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleFetchFaqsFromHtml}
                    disabled={!htmlSourceText.trim()}
                    className="h-8 text-xs bg-amber-600 hover:bg-amber-700 text-white font-bold gap-1.5 shadow-sm"
                  >
                    <Zap className="h-3.5 w-3.5 fill-current" /> Fetch & Populate FAQs {detectedHtmlCount > 0 ? `(${detectedHtmlCount})` : ""}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* Import / Auto-Generate Modal */}
          <Dialog open={isImportModalOpen} onOpenChange={setIsImportModalOpen}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs font-semibold text-sky-600 border-sky-500/30 hover:bg-sky-500/10 rounded-xl"
              >
                <ArrowDownToLine className="h-3.5 w-3.5" /> Import / Generate FAQs
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md bg-card border-border/70 rounded-2xl shadow-2xl backdrop-blur-xl">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 font-bold text-sm">
                  <FileCode className="h-4 w-4 text-sky-500" />
                  Import or Generate FAQs
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Paste FAQ text (add a blank space between FAQs to count new items), JSON schema, or raw HTML.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 pt-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAutoGenerateFaqs}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-1.5 text-xs h-9 shadow-xs rounded-xl"
                >
                  <Sparkles className="h-4 w-4 text-amber-300" /> ✨ Auto-Generate 4 Standard Sarkari FAQs
                </Button>

                <div className="relative flex items-center justify-center my-1">
                  <span className="bg-card px-2 text-[10px] text-muted-foreground uppercase font-bold">Or Paste Custom Text / JSON / HTML</span>
                  <div className="absolute inset-0 flex items-center -z-10">
                    <div className="w-full border-t border-border/50"></div>
                  </div>
                </div>

                <Textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder={`Paste FAQ text, JSON schema, or HTML...\n\nExample:\nWhat is the last date to apply?\nCheck the official summary table.\n\nHow to apply online?\nClick the direct link below.`}
                  className="h-44 font-mono text-xs"
                />

                <div className="flex justify-end gap-2 pt-2 border-t border-border/40">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsImportModalOpen(false)}
                    className="text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleParseAndImportFaqs}
                    className="h-8 text-xs bg-sky-600 hover:bg-sky-700 text-white font-bold gap-1.5"
                  >
                    <ArrowDownToLine className="h-3.5 w-3.5" /> Import & Fill FAQ Inputs
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addFaq}
            className="h-8 gap-1.5 text-xs font-semibold rounded-xl"
          >
            <Plus className="h-3.5 w-3.5" /> Add FAQ
          </Button>
        </div>
      </div>

      <div className="p-5">
        {faqs.length === 0 ? (
          <div className="text-center py-6 border border-dashed border-border/60 rounded-xl bg-muted/10">
            <HelpCircle className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground font-medium">No FAQs added yet</p>
            <p className="text-[11px] text-muted-foreground/70 mt-0.5 mb-3">
              Help users find quick answers by adding relevant questions or using the HTML Source / Import tool above
            </p>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsHtmlModalOpen(true)}
                className="h-7 text-xs gap-1 text-amber-500 border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10 font-semibold"
              >
                <Code className="h-3 w-3" /> HTML Source
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsImportModalOpen(true)}
                className="h-7 text-xs gap-1 text-sky-600 border-sky-500/30"
              >
                <ArrowDownToLine className="h-3 w-3" /> Import FAQs
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addFaq}
                className="h-7 text-xs gap-1"
              >
                <Plus className="h-3 w-3" /> Add First Question
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="p-4 border border-border/60 rounded-2xl bg-muted/20 space-y-3 relative group hover:border-border transition-all shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                    FAQ #{idx + 1}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFaq(idx)}
                    className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Question</label>
                  <Input
                    value={faq.question}
                    onChange={(e) => updateFaq(idx, "question", e.target.value)}
                    placeholder="e.g. What is the application deadline?"
                    className="bg-background border-border/70 text-xs rounded-xl shadow-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Answer</label>
                  <Textarea
                    value={faq.answer}
                    onChange={(e) => updateFaq(idx, "answer", e.target.value)}
                    placeholder="e.g. The application deadline is December 31, 2026."
                    rows={3}
                    className="bg-background border-border/70 text-xs resize-none rounded-xl shadow-xs"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
