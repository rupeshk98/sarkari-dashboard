"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { HelpCircle, Plus, Trash2, ArrowDownToLine, Sparkles, FileCode } from "lucide-react";
import { toast } from "sonner";

export interface FaqItem {
  question: string;
  answer: string;
}

interface FaqBuilderProps {
  faqs: FaqItem[];
  onChange: (faqs: FaqItem[]) => void;
}

export const FaqBuilder = ({ faqs, onChange }: FaqBuilderProps) => {
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importText, setImportText] = useState("");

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

    onChange([...faqs, ...standardFaqs]);
    setIsImportModalOpen(false);
    toast.success("Added 4 Standard Sarkari FAQs to inputs!");
  };

  // Parse Text / JSON to Extract FAQs
  const handleParseAndImportFaqs = () => {
    if (!importText || !importText.trim()) {
      toast.error("Please paste raw FAQ text or JSON first");
      return;
    }

    const raw = importText.trim();
    let extracted: FaqItem[] = [];

    // 1. Try parsing JSON format
    try {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.mainEntity)) {
        extracted = parsed.mainEntity
          .map((item: any) => ({
            question: item.name || item.question || "",
            answer: typeof item.acceptedAnswer === "object" ? item.acceptedAnswer.text : (item.answer || item.acceptedAnswer || ""),
          }))
          .filter((f: FaqItem) => f.question);
      } else if (Array.isArray(parsed)) {
        extracted = parsed
          .map((item: any) => ({
            question: item.question || item.title || item.q || item.name || "",
            answer: item.answer || item.desc || item.a || (typeof item.acceptedAnswer === "object" ? item.acceptedAnswer.text : item.acceptedAnswer) || "",
          }))
          .filter((f: FaqItem) => f.question);
      }
    } catch {
      // Not JSON, fall through to text parser
    }

    // 2. Text Parser (Q: ... A: ... or 1. Question / Answer)
    if (extracted.length === 0) {
      const blocks = raw.split(/(?=(?:Q:|Q\d+:|Question|\d+\.\s|Q\d+\.))/i);

      for (const block of blocks) {
        const clean = block.trim();
        if (!clean) continue;

        const qMatch = clean.match(/(?:Q:|Q\d+:|Question\s*\d*:?|\d+\.\s*|Q\d+\.\s*)([\s\S]*?)(?=(?:A:|Ans:|Answer:|Answer\s*\d*:?|\n[A-Z]|$))/i);
        const aMatch = clean.match(/(?:A:|Ans:|Answer:|Answer\s*\d*:?)\s*([\s\S]*)/i);

        if (qMatch && qMatch[1]) {
          const q = qMatch[1].replace(/^[0-9\.\s:]+/, "").trim();
          const a = aMatch && aMatch[1] ? aMatch[1].trim() : "";
          if (q) {
            extracted.push({ question: q, answer: a });
          }
        }
      }

      // Fallback line pairing if block splitting yielded nothing
      if (extracted.length === 0) {
        const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
        let currentQ = "";
        for (const line of lines) {
          if (line.match(/^(q:|question|q\d+:|\d+\.)/i) || line.endsWith("?")) {
            if (currentQ) {
              extracted.push({ question: currentQ, answer: "" });
            }
            currentQ = line.replace(/^(q:|question|q\d+:|\d+\.)/i, "").trim();
          } else if (currentQ) {
            const answerLine = line.replace(/^(a:|ans:|answer:)/i, "").trim();
            extracted.push({ question: currentQ, answer: answerLine });
            currentQ = "";
          }
        }
        if (currentQ) {
          extracted.push({ question: currentQ, answer: "" });
        }
      }
    }

    if (extracted.length === 0) {
      toast.error("Could not detect any Q&A format in the provided text.");
      return;
    }

    onChange([...faqs, ...extracted]);
    setImportText("");
    setIsImportModalOpen(false);
    toast.success(`Successfully imported ${extracted.length} FAQs into inputs!`);
  };

  return (
    <div className="rounded-xl border border-border/60 bg-card shadow-sm overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border/50 bg-muted/20 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-primary" /> Frequently Asked Questions (FAQs)
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Add common questions and answers for Google schema & reader clarity
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Import / Auto-Generate Modal */}
          <Dialog open={isImportModalOpen} onOpenChange={setIsImportModalOpen}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs font-semibold text-sky-600 border-sky-500/30 hover:bg-sky-500/10"
              >
                <ArrowDownToLine className="h-3.5 w-3.5" /> Import / Generate FAQs
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md bg-card">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 font-bold text-sm">
                  <FileCode className="h-4 w-4 text-sky-500" />
                  Import or Generate FAQs
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Paste raw Q&A text / JSON schema or click auto-generate to populate FAQ inputs.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3 pt-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAutoGenerateFaqs}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold gap-1.5 text-xs h-9 shadow-xs"
                >
                  <Sparkles className="h-4 w-4 text-amber-300" /> ✨ Auto-Generate 4 Standard Sarkari FAQs
                </Button>

                <div className="relative flex items-center justify-center my-1">
                  <span className="bg-card px-2 text-[10px] text-muted-foreground uppercase font-bold">Or Paste Custom Text / JSON</span>
                  <div className="absolute inset-0 flex items-center -z-10">
                    <div className="w-full border-t border-border/50"></div>
                  </div>
                </div>

                <Textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder={`Paste Q&A text or JSON schema...\n\nExample:\nQ: What is the last date to apply?\nA: Check the official summary table.\n\nQ: How to apply online?\nA: Click the direct link below.`}
                  className="h-40 font-mono text-xs"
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
            className="h-8 gap-1.5 text-xs font-semibold"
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
              Help users find quick answers by adding relevant questions or using the import tool above
            </p>
            <div className="flex items-center justify-center gap-2">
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
                className="p-4 border border-border/60 rounded-xl bg-muted/10 space-y-3 relative group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-muted-foreground">FAQ #{idx + 1}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFaq(idx)}
                    className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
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
                    className="bg-muted/30 border-border/60 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Answer</label>
                  <Textarea
                    value={faq.answer}
                    onChange={(e) => updateFaq(idx, "answer", e.target.value)}
                    placeholder="e.g. The application deadline is December 31, 2026."
                    rows={3}
                    className="bg-muted/30 border-border/60 text-xs resize-none"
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
