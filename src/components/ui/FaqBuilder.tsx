"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { HelpCircle, Plus, Trash2 } from "lucide-react";

export interface FaqItem {
  question: string;
  answer: string;
}

interface FaqBuilderProps {
  faqs: FaqItem[];
  onChange: (faqs: FaqItem[]) => void;
}

export const FaqBuilder = ({ faqs, onChange }: FaqBuilderProps) => {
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

  return (
    <div className="rounded-xl border border-border/60 bg-card shadow-sm overflow-hidden">
      <div className="px-5 py-3.5 border-b border-border/50 bg-muted/20 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-primary" /> Frequently Asked Questions (FAQs)
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Add common questions and answers for Google schema & reader clarity
          </p>
        </div>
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

      <div className="p-5">
        {faqs.length === 0 ? (
          <div className="text-center py-6 border border-dashed border-border/60 rounded-xl bg-muted/10">
            <HelpCircle className="h-8 w-8 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-xs text-muted-foreground font-medium">No FAQs added yet</p>
            <p className="text-[11px] text-muted-foreground/70 mt-0.5 mb-3">
              Help users find quick answers by adding relevant questions
            </p>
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
