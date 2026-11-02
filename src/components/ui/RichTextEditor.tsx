"use client";

import { useState, useRef, useEffect } from "react";
import { Bold, Italic, Underline, Strikethrough, AlignLeft, AlignCenter, AlignRight, AlignJustify, List, ListOrdered, Link, Table, Minus, Trash2, Undo, Redo, Code, Eye, Edit3, Maximize2, Minimize2, Heading1, Heading2, Heading3, Type, Baseline, Highlighter, ChevronDown, Quote, Indent, Outdent, Subscript, Superscript, LayoutTemplate, Sparkles, Trash, Plus, RectangleHorizontal, Square, Link2Off, CaseSensitive, ImagePlus } from "lucide-react";
import { Button } from "./button";
import { Input } from "./input";
import { Label } from "./label";
import { cn } from "@/lib/utils";
import { CustomColorPicker } from "./CustomColorPicker";
import { MediaPickerModal } from "./MediaPickerModal";

const COLORS = [
  { name: "Default Text", value: "" },
  { name: "Coral / Orange", value: "#f97316" },
  { name: "Red", value: "#ef4444" },
  { name: "Yellow / Amber", value: "#f59e0b" },
  { name: "Green / Emerald", value: "#10b981" },
  { name: "Blue / Sky", value: "#3b82f6" },
  { name: "Indigo", value: "#6366f1" },
  { name: "Purple", value: "#8b5cf6" },
  { name: "Pink", value: "#ec4899" },
  { name: "Slate Gray", value: "#64748b" },
  { name: "White", value: "#ffffff" },
  { name: "Dark Charcoal", value: "#1e293b" }
];

const HIGHLIGHT_COLORS = [
  { name: "No Highlight", value: "transparent" },
  { name: "Amber (Light)", value: "rgba(245, 158, 11, 0.25)" },
  { name: "Emerald (Light)", value: "rgba(16, 185, 129, 0.25)" },
  { name: "Blue (Light)", value: "rgba(59, 130, 246, 0.25)" },
  { name: "Indigo (Light)", value: "rgba(99, 102, 241, 0.25)" },
  { name: "Purple (Light)", value: "rgba(139, 92, 246, 0.25)" },
  { name: "Pink (Light)", value: "rgba(236, 72, 153, 0.25)" },
  { name: "Red (Light)", value: "rgba(239, 68, 68, 0.25)" }
];

const FONT_SIZES = [
  { name: "8pt", value: "8pt" },
  { name: "10pt", value: "10pt" },
  { name: "12pt", value: "12pt" },
  { name: "14pt", value: "14pt" },
  { name: "18pt", value: "18pt" },
  { name: "24pt", value: "24pt" },
  { name: "36pt", value: "36pt" }
];

const FONT_FAMILIES = [
  { name: "Default (System)", value: "system-ui, -apple-system, sans-serif" },
  { name: "Arial", value: "Arial, Helvetica, sans-serif" },
  { name: "Georgia", value: "Georgia, serif" },
  { name: "Impact", value: "Impact, Charcoal, sans-serif" },
  { name: "Times New Roman", value: "'Times New Roman', Times, serif" },
  { name: "Verdana", value: "Verdana, Geneva, sans-serif" },
  { name: "Courier New", value: "'Courier New', Courier, monospace" }
];

const TEMPLATES = [
  {
    name: "Primary Apply Button",
    description: "Styled orange primary link button",
    html: `<div style="text-align: center; margin: 16px 0;"><a href="https://..." target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 12px 28px; background-color: #f97316; color: #ffffff; font-weight: 800; font-size: 15px; border-radius: 8px; text-decoration: none; box-shadow: 0 4px 6px -1px rgba(249, 115, 22, 0.2), 0 2px 4px -1px rgba(249, 115, 22, 0.1); transition: all 0.2s ease-in-out; text-transform: uppercase; letter-spacing: 0.5px;">Apply Online Link</a></div><p></p>`
  },
  {
    name: "Join Telegram Channel",
    description: "Blue styled channel join alert bar",
    html: `<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; padding: 14px 18px; background-color: rgba(34, 158, 217, 0.06); border: 1px solid rgba(34, 158, 217, 0.25); border-radius: 12px; margin: 18px 0; gap: 12px; font-family: inherit;"><div style="display: flex; align-items: center; gap: 12px;"><span style="font-size: 24px;">📢</span><div style="text-align: left;"><strong style="color: #229ed9; font-size: 14px; font-weight: 700;">Join Telegram Channel</strong><p style="margin: 2px 0 0 0; font-size: 12px; color: #94a3b8; line-height: 1.3;">Get instant notifications for all government job alerts</p></div></div><a href="" target="_blank" rel="noopener noreferrer" style="padding: 8px 16px; background-color: #229ed9; color: #ffffff; border-radius: 8px; font-weight: 700; font-size: 12px; text-decoration: none; text-transform: uppercase; letter-spacing: 0.3px; box-shadow: 0 4px 10px rgba(34, 158, 217, 0.2);">Join Now</a></div><p></p>`
  },
  {
    name: "Join WhatsApp Channel",
    description: "Green styled channel join alert bar",
    html: `<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; padding: 14px 18px; background-color: rgba(37, 211, 102, 0.06); border: 1px solid rgba(37, 211, 102, 0.25); border-radius: 12px; margin: 18px 0; gap: 12px; font-family: inherit;"><div style="display: flex; align-items: center; gap: 12px;"><span style="font-size: 24px;">💬</span><div style="text-align: left;"><strong style="color: #25d366; font-size: 14px; font-weight: 700;">Join WhatsApp Channel</strong><p style="margin: 2px 0 0 0; font-size: 12px; color: #94a3b8; line-height: 1.3;">Get job announcements and results direct on your phone</p></div></div><a href="" target="_blank" rel="noopener noreferrer" style="padding: 8px 16px; background-color: #25d366; color: #ffffff; border-radius: 8px; font-weight: 700; font-size: 12px; text-decoration: none; text-transform: uppercase; letter-spacing: 0.3px; box-shadow: 0 4px 10px rgba(37, 211, 102, 0.2);">Join Group</a></div><p></p>`
  },
  {
    name: "Info Box (Blue)",
    description: "Styled box for updates and notices",
    html: `<div data-custom-box="true" style="padding: 14px 18px; background-color: rgba(59, 130, 246, 0.08); border-left: 4px solid #3b82f6; border-radius: 4px 10px 10px 4px; margin: 18px 0; text-align: left;"><strong style="color: #3b82f6; display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; margin-bottom: 6px;">ℹ️ Info / Notice</strong><p style="margin: 0; font-size: 13px; color: #cbd5e1; line-height: 1.5; font-family: inherit;">Enter important notice information, rules, or update comments here...</p></div><p></p>`
  },
  {
    name: "Warning Box (Yellow)",
    description: "Styled box for highlighting critical alerts",
    html: `<div data-custom-box="true" style="padding: 14px 18px; background-color: rgba(234, 179, 8, 0.08); border-left: 4px solid #eab308; border-radius: 4px 10px 10px 4px; margin: 18px 0; text-align: left;"><strong style="color: #eab308; display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; margin-bottom: 6px;">⚠️ Important Warning</strong><p style="margin: 0; font-size: 13px; color: #cbd5e1; line-height: 1.5; font-family: inherit;">Enter critical warnings, date extensions, or checklist warnings here...</p></div><p></p>`
  },
  {
    name: "Success Box (Green)",
    description: "Styled box for achievements/releases",
    html: `<div data-custom-box="true" style="padding: 14px 18px; background-color: rgba(34, 197, 94, 0.08); border-left: 4px solid #22c55e; border-radius: 4px 10px 10px 4px; margin: 18px 0; text-align: left;"><strong style="color: #22c55e; display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; margin-bottom: 6px;">✅ Release / Out Now</strong><p style="margin: 0; font-size: 13px; color: #cbd5e1; line-height: 1.5; font-family: inherit;">Enter success messages, released post info, or direct access details here...</p></div><p></p>`
  },
  {
    name: "Danger Alert Box (Red)",
    description: "Styled red box for critical warning announcements",
    html: `<div data-custom-box="true" style="padding: 14px 18px; background-color: rgba(239, 68, 68, 0.08); border-left: 4px solid #ef4444; border-radius: 4px 10px 10px 4px; margin: 18px 0; text-align: left;"><strong style="color: #ef4444; display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; margin-bottom: 6px;">🚨 Critical Alert / Danger</strong><p style="margin: 0; font-size: 13px; color: #cbd5e1; line-height: 1.5; font-family: inherit;">Enter critical alert information, cancelled exams, or warning messages here...</p></div><p></p>`
  },
  {
    name: "Helpful Tip & Guide Box (Purple)",
    description: "Styled purple box for guidelines & tips",
    html: `<div data-custom-box="true" style="padding: 14px 18px; background-color: rgba(139, 92, 246, 0.08); border-left: 4px solid #8b5cf6; border-radius: 4px 10px 10px 4px; margin: 18px 0; text-align: left;"><strong style="color: #8b5cf6; display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; margin-bottom: 6px;">💡 Helpful Tip / Guide</strong><p style="margin: 0; font-size: 13px; color: #cbd5e1; line-height: 1.5; font-family: inherit;">Enter helpful tips, suggestions, guidelines, or instruction steps here...</p></div><p></p>`
  },
  {
    name: "Important Dates Box (Orange)",
    description: "Styled orange box for timelines & schedules",
    html: `<div data-custom-box="true" style="padding: 14px 18px; background-color: rgba(249, 115, 22, 0.08); border-left: 4px solid #f97316; border-radius: 4px 10px 10px 4px; margin: 18px 0; text-align: left;"><strong style="color: #f97316; display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; margin-bottom: 6px;">📅 Important Dates & Schedule</strong><p style="margin: 0; font-size: 13px; color: #cbd5e1; line-height: 1.5; font-family: inherit;">Enter application start/end dates, exam dates, admit card release schedules here...</p></div><p></p>`
  },
  {
    name: "Official Portals Box (Teal)",
    description: "Styled teal box for links & portals",
    html: `<div data-custom-box="true" style="padding: 14px 18px; background-color: rgba(20, 184, 166, 0.08); border-left: 4px solid #14b8a6; border-radius: 4px 10px 10px 4px; margin: 18px 0; text-align: left;"><strong style="color: #14b8a6; display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; margin-bottom: 6px;">🔗 Official Links & Portals</strong><p style="margin: 0; font-size: 13px; color: #cbd5e1; line-height: 1.5; font-family: inherit;">Enter links to official notifications, websites, login dashboards, or registration pages here...</p></div><p></p>`
  },
  {
    name: "Featured / Scholarship Box (Pink)",
    description: "Styled pink box for opportunities & schemes",
    html: `<div data-custom-box="true" style="padding: 14px 18px; background-color: rgba(236, 72, 153, 0.08); border-left: 4px solid #ec4899; border-radius: 4px 10px 10px 4px; margin: 18px 0; text-align: left;"><strong style="color: #ec4899; display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; margin-bottom: 6px;">⭐ Featured News & Opportunities</strong><p style="margin: 0; font-size: 13px; color: #cbd5e1; line-height: 1.5; font-family: inherit;">Enter special scholarships, schemes, featured job updates, or high-priority announcements here...</p></div><p></p>`
  }
];

const STYLED_H1 = [
  {
    name: "Luminescent Gradient",
    html: '<h1 style="font-size: 2.2rem; font-weight: 800; background: linear-gradient(135deg, #a855f7 0%, #ec4899 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; border-bottom: 2px solid rgba(168, 85, 247, 0.2); padding-bottom: 8px; margin: 24px 0 16px 0; font-family: system-ui, sans-serif; letter-spacing: -0.025em; line-height: 1.25;">Luminescent H1 Title</h1><p></p>'
  },
  {
    name: "Left Accent Block",
    html: '<h1 style="font-size: 2.1rem; font-weight: 800; color: #f97316; border-left: 6px solid #f97316; padding-left: 16px; margin: 24px 0 16px 0; font-family: system-ui, sans-serif; letter-spacing: -0.02em; line-height: 1.2;">Left Accent H1 Title</h1><p></p>'
  },
  {
    name: "Cyberpunk Neon Tech",
    html: '<h1 style="font-size: 2.0rem; font-weight: 800; color: #06b6d4; text-shadow: 0 0 8px rgba(6, 182, 212, 0.4); border-bottom: 1px dashed rgba(6, 182, 212, 0.5); padding-bottom: 6px; margin: 24px 0 16px 0; font-family: Courier New, monospace; letter-spacing: 0.05em; line-height: 1.2;">[ CYBERPUNK TECH TITLE ]</h1><p></p>'
  },
  {
    name: "Classic Double-Line",
    html: '<h1 style="font-size: 2.2rem; font-weight: 700; color: #e2e8f0; text-align: center; border-top: 1px solid #475569; border-bottom: 3px double #475569; padding: 12px 0; margin: 28px 0 18px 0; font-family: Georgia, serif; letter-spacing: 0.02em; line-height: 1.3;">Classic Double-Line H1</h1><p></p>'
  },
  {
    name: "Modern Category Badge",
    html: '<div style="margin: 24px 0 16px 0;"><span style="display: inline-block; font-size: 0.75rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.1em; background-color: rgba(249, 115, 22, 0.1); color: #f97316; padding: 4px 10px; border-radius: 9999px; margin-bottom: 8px; font-family: system-ui, sans-serif;">LATEST UPDATE</span><h1 style="font-size: 2.1rem; font-weight: 800; color: #ffffff; margin: 0; font-family: system-ui, sans-serif; letter-spacing: -0.02em; line-height: 1.2;">Modern Badge Header</h1></div><p></p>'
  },
  {
    name: "Glassmorphic Glow Hero",
    html: '<h1 style="font-size: 2.2rem; font-weight: 800; color: #ffffff; background: linear-gradient(90deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0) 100%); border-left: 5px solid #3b82f6; border-radius: 0 8px 8px 0; padding: 12px 18px; margin: 24px 0 16px 0; font-family: system-ui, sans-serif; letter-spacing: -0.02em; line-height: 1.25; box-shadow: inset 1px 0 0 0 rgba(255,255,255,0.05);">Glassmorphic Glow H1</h1><p></p>'
  },
  {
    name: "Abstract Slash Title",
    html: '<h1 style="font-size: 2.1rem; font-weight: 800; color: #f43f5e; margin: 24px 0 16px 0; font-family: system-ui, sans-serif; letter-spacing: -0.01em; line-height: 1.2;"><span style="color: #94a3b8; font-weight: 300; margin-right: 6px;">//</span> Abstract Slash H1 Title</h1><p></p>'
  },
  {
    name: "Royal Indigo Ribbon",
    html: '<h1 style="font-size: 2.0rem; font-weight: 800; color: #ffffff; background: linear-gradient(90deg, #6366f1 0%, rgba(99, 102, 241, 0) 100%); padding: 10px 16px; border-radius: 6px; margin: 24px 0 16px 0; font-family: system-ui, sans-serif; letter-spacing: -0.02em; line-height: 1.2;">Royal Indigo Ribbon</h1><p></p>'
  },
  {
    name: "Bold Dual-Tone Split",
    html: '<h1 style="font-size: 2.2rem; font-weight: 800; color: #ffffff; margin: 24px 0 16px 0; font-family: system-ui, sans-serif; letter-spacing: -0.025em; line-height: 1.25;">Dual-Tone <span style="background: linear-gradient(to right, #38bdf8, #818cf8); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">Split H1</span></h1><p></p>'
  },
  {
    name: "Elegant Serif Accent",
    html: '<h1 style="font-size: 2.3rem; font-weight: 700; color: #e2e8f0; font-style: italic; border-bottom: 1px solid #334155; padding-bottom: 10px; margin: 28px 0 18px 0; font-family: Georgia, serif; line-height: 1.3;">Elegant Serif Heading H1</h1><p></p>'
  }
];

const STYLED_H2 = [
  {
    name: "Sky-Blue Left Accent",
    html: '<h2 style="font-size: 1.6rem; font-weight: 700; color: #0284c7; border-left: 4px solid #0284c7; padding-left: 12px; margin: 20px 0 12px 0; font-family: system-ui, sans-serif; line-height: 1.3;">Sky-Blue Left Accent H2</h2><p></p>'
  },
  {
    name: "Emerald Underline",
    html: '<h2 style="font-size: 1.6rem; font-weight: 700; color: #10b981; border-bottom: 2px solid #10b981; display: inline-block; padding-bottom: 4px; margin: 20px 0 12px 0; font-family: system-ui, sans-serif; line-height: 1.3;">Emerald Underline H2</h2><p></p>'
  },
  {
    name: "Subtle Dotted Line",
    html: '<h2 style="font-size: 1.5rem; font-weight: 700; color: #e2e8f0; border-bottom: 2px dotted #475569; padding-bottom: 6px; margin: 20px 0 12px 0; font-family: system-ui, sans-serif; line-height: 1.3;">Subtle Dotted Line H2</h2><p></p>'
  },
  {
    name: "Neon Lime Accent",
    html: '<h2 style="font-size: 1.5rem; font-weight: 800; color: #a3e635; background-color: rgba(163, 230, 53, 0.05); border-left: 4px solid #a3e635; padding: 6px 12px; margin: 20px 0 12px 0; font-family: system-ui, sans-serif; line-height: 1.3;">Neon Lime Accent H2</h2><p></p>'
  },
  {
    name: "Minimalist Subtitle",
    html: '<div style="margin: 20px 0 12px 0;"><h2 style="font-size: 1.6rem; font-weight: 700; color: #ffffff; margin: 0; font-family: system-ui, sans-serif; line-height: 1.2;">Minimalist Title H2</h2><p style="margin: 4px 0 0 0; font-size: 0.85rem; color: #94a3b8; font-style: italic;">Secondary details or subtitle caption</p></div><p></p>'
  },
  {
    name: "Sleek Boxed Border",
    html: '<h2 style="font-size: 1.4rem; font-weight: 700; color: #f43f5e; border: 1px solid rgba(244, 63, 94, 0.3); background-color: rgba(244, 63, 94, 0.03); padding: 8px 14px; border-radius: 8px; margin: 20px 0 12px 0; font-family: system-ui, sans-serif; line-height: 1.3;">Sleek Boxed Border H2</h2><p></p>'
  },
  {
    name: "Left Pill Vertical",
    html: '<div style="display: flex; align-items: center; gap: 10px; margin: 20px 0 12px 0;"><div style="width: 8px; height: 24px; background-color: #ec4899; border-radius: 9999px;"></div><h2 style="font-size: 1.6rem; font-weight: 700; color: #ffffff; margin: 0; font-family: system-ui, sans-serif; line-height: 1.2;">Left Pill H2 Title</h2></div><p></p>'
  },
  {
    name: "Diagonal Slash H2",
    html: '<h2 style="font-size: 1.5rem; font-weight: 700; color: #f59e0b; margin: 20px 0 12px 0; font-family: system-ui, sans-serif; line-height: 1.3;"><span style="color: #eab308; margin-right: 6px;">///</span> Diagonal Slashes H2</h2><p></p>'
  },
  {
    name: "Amber Highlight Box",
    html: '<h2 style="font-size: 1.5rem; font-weight: 700; color: #ffffff; background: linear-gradient(90deg, rgba(245, 158, 11, 0.1) 0%, rgba(245, 158, 11, 0) 100%); border-left: 4px solid #f59e0b; padding: 6px 12px; margin: 20px 0 12px 0; font-family: system-ui, sans-serif; line-height: 1.3;">Amber Highlight Box H2</h2><p></p>'
  },
  {
    name: "Centered Split Line",
    html: '<div style="display: flex; align-items: center; gap: 16px; margin: 24px 0 14px 0;"><h2 style="font-size: 1.5rem; font-weight: 700; color: #e2e8f0; margin: 0; white-space: nowrap; font-family: system-ui, sans-serif;">Centered Line H2</h2><div style="flex-grow: 1; height: 1px; background-color: #334155;"></div></div><p></p>'
  }
];

const STYLED_H3 = [
  {
    name: "Short Accent Line",
    html: '<div style="margin: 18px 0 10px 0;"><h3 style="font-size: 1.25rem; font-weight: 700; color: #f97316; margin: 0; font-family: system-ui, sans-serif; line-height: 1.3;">Short Accent H3</h3><div style="width: 32px; height: 3px; background-color: #f97316; margin-top: 4px; border-radius: 9999px;"></div></div><p></p>'
  },
  {
    name: "Gold Ribbon Left",
    html: '<h3 style="font-size: 1.25rem; font-weight: 700; color: #fbbf24; border-left: 3px solid #fbbf24; padding-left: 10px; margin: 18px 0 10px 0; font-family: system-ui, sans-serif; line-height: 1.3;">Gold Ribbon Left H3</h3><p></p>'
  },
  {
    name: "Sleek Dashed Underline",
    html: '<h3 style="font-size: 1.2rem; font-weight: 700; color: #cbd5e1; border-bottom: 1px dashed #475569; padding-bottom: 4px; margin: 18px 0 10px 0; font-family: system-ui, sans-serif; line-height: 1.3;">Sleek Dashed H3</h3><p></p>'
  },
  {
    name: "Indexed Tag Prefix",
    html: '<div style="display: flex; align-items: center; gap: 8px; margin: 18px 0 10px 0;"><span style="display: flex; align-items: center; justify-content: center; width: 20px; height: 20px; font-size: 0.7rem; font-weight: 800; background-color: #3b82f6; color: #ffffff; border-radius: 4px; font-family: system-ui, sans-serif;">#</span><h3 style="font-size: 1.25rem; font-weight: 700; color: #ffffff; margin: 0; font-family: system-ui, sans-serif; line-height: 1.2;">Indexed H3</h3></div><p></p>'
  },
  {
    name: "Purple Soft Box",
    html: '<h3 style="font-size: 1.2rem; font-weight: 700; color: #c084fc; background-color: rgba(168, 85, 247, 0.06); padding: 4px 8px; border-radius: 4px; margin: 18px 0 10px 0; font-family: system-ui, sans-serif; line-height: 1.3; display: inline-block;">Purple Soft Box H3</h3><p></p>'
  },
  {
    name: "Angle Bracket H3",
    html: '<h3 style="font-size: 1.2rem; font-weight: 700; color: #e2e8f0; margin: 18px 0 10px 0; font-family: system-ui, sans-serif; line-height: 1.3;"><span style="color: #64748b; font-weight: 400; margin-right: 4px;">&lt;</span> Angle Bracket H3 <span style="color: #64748b; font-weight: 400; margin-left: 4px;">&gt;</span></h3><p></p>'
  },
  {
    name: "Bullet Dot Circle",
    html: '<div style="display: flex; align-items: center; gap: 8px; margin: 18px 0 10px 0;"><div style="width: 6px; height: 6px; background-color: #06b6d4; border-radius: 9999px;"></div><h3 style="font-size: 1.25rem; font-weight: 700; color: #ffffff; margin: 0; font-family: system-ui, sans-serif; line-height: 1.2;">Bullet H3 Header</h3></div><p></p>'
  },
  {
    name: "Gradient Underline H3",
    html: '<div style="margin: 18px 0 10px 0;"><h3 style="font-size: 1.25rem; font-weight: 700; color: #ffffff; margin: 0; font-family: system-ui, sans-serif; line-height: 1.3;">Gradient Underline H3</h3><div style="width: 100%; height: 2px; background: linear-gradient(90deg, #14b8a6 0%, rgba(20, 184, 166, 0) 100%); margin-top: 4px;"></div></div><p></p>'
  },
  {
    name: "Double Border Monospace",
    html: '<h3 style="font-size: 1.15rem; font-weight: 700; color: #e2e8f0; border-left: 3px double #64748b; padding-left: 8px; margin: 18px 0 10px 0; font-family: Courier New, monospace; line-height: 1.3;">Monospace Border H3</h3><p></p>'
  },
  {
    name: "Warm Rose Accent",
    html: '<h3 style="font-size: 1.2rem; font-weight: 700; color: #f43f5e; margin: 18px 0 10px 0; font-family: system-ui, sans-serif; line-height: 1.3; text-transform: uppercase; letter-spacing: 0.05em;">Warm Rose H3</h3><p></p>'
  }
];


const beautifyHtml = (html: string) => {
  let result = "";
  let indent = 0;
  const tokens = html
    .replace(/</g, "\n<")
    .replace(/>/g, ">\n")
    .split("\n");

  tokens.forEach((token) => {
    const trimmed = token.trim();
    if (!trimmed) return;

    if (trimmed.startsWith("</")) {
      indent--;
      result += "  ".repeat(Math.max(0, indent)) + trimmed + "\n";
    } else if (trimmed.startsWith("<") && !trimmed.endsWith("/>") && !trimmed.startsWith("<!") && !trimmed.startsWith("<img") && !trimmed.startsWith("<input") && !trimmed.startsWith("<br") && !trimmed.startsWith("<hr")) {
      result += "  ".repeat(Math.max(0, indent)) + trimmed + "\n";
      const hasClosing = trimmed.match(/<\/[a-zA-Z0-9_-]+>/);
      if (!hasClosing) {
        indent++;
      }
    } else {
      result += "  ".repeat(Math.max(0, indent)) + trimmed + "\n";
    }
  });
  return result.trim();
};

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  telegramLink?: string;
  whatsappLink?: string;
}

export const RichTextEditor = ({
  value,
  onChange,
  placeholder = "Enter text...",
  telegramLink,
  whatsappLink,
}: RichTextEditorProps) => {
  const [activeTab, setActiveTab] = useState<"visual" | "html" | "preview">("visual");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);
  const localChangeRef = useRef(false);

  const [localTelegramLink, setLocalTelegramLink] = useState("");
  const [localWhatsappLink, setLocalWhatsappLink] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedTelegram = localStorage.getItem("telegramLink") || "";
      const savedWhatsapp = localStorage.getItem("whatsappLink") || "";
      setLocalTelegramLink(savedTelegram);
      setLocalWhatsappLink(savedWhatsapp);
    }
  }, []);

  const [customTextColor, setCustomTextColor] = useState("#ffffff");
  const [customHighlightColor, setCustomHighlightColor] = useState("#f59e0b");
  const [customTableHeaderColor, setCustomTableHeaderColor] = useState("#334155");
  const [customThemeColor, setCustomThemeColor] = useState("#3b82f6");

  // Link Dialog State
  const [showLinkDialog, setShowLinkDialog] = useState(false);
  const [linkUrl, setLinkUrl] = useState("https://");
  const [linkText, setLinkText] = useState("");

  // Table Dialog State
  const [showTableDialog, setShowTableDialog] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);

  // Button Dialog State
  const [showButtonDialog, setShowButtonDialog] = useState(false);
  const [buttonText, setButtonText] = useState("Apply Online");
  const [buttonUrl, setButtonUrl] = useState("https://");
  const [buttonColor, setButtonColor] = useState("#f97316");

  // Box Dialog State
  const [showBoxDialog, setShowBoxDialog] = useState(false);
  const [boxTitle, setBoxTitle] = useState("ℹ️ Info / Notice");
  const [boxContent, setBoxContent] = useState("Enter important notice information, rules, or update comments here...");
  const [boxBgColor, setBoxBgColor] = useState("#eff6ff");
  const [boxTextColor, setBoxTextColor] = useState("#1e3a8a");
  const [boxBorderColor, setBoxBorderColor] = useState("#3b82f6");

  // New Dropdown States
  const [showTextColor, setShowTextColor] = useState(false);
  const [showHighlightColor, setShowHighlightColor] = useState(false);
  const [showFontSize, setShowFontSize] = useState(false);
  const [showFontFamily, setShowFontFamily] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showStyledHeadings, setShowStyledHeadings] = useState(false);
  const [showTextCase, setShowTextCase] = useState(false);
  const [activeTable, setActiveTable] = useState<HTMLTableElement | null>(null);
  const [activeBox, setActiveBox] = useState<HTMLDivElement | null>(null);
  const [selectedFontSize, setSelectedFontSize] = useState("12pt");
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [showAdsDropdown, setShowAdsDropdown] = useState(false);

  // Image Resizer States
  const [activeImage, setActiveImage] = useState<HTMLImageElement | null>(null);
  const [overlayRect, setOverlayRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const [, setImageResizing] = useState(false);

  // Helper to update the overlay position relative to scroll container
  const updateOverlayPosition = (img: HTMLImageElement | null = activeImage) => {
    if (!img || !editorRef.current) {
      setOverlayRect(null);
      return;
    }
    const scrollContainer = editorRef.current.parentElement;
    if (!scrollContainer) return;

    const imgRect = img.getBoundingClientRect();
    const containerRect = scrollContainer.getBoundingClientRect();

    setOverlayRect({
      top: imgRect.top - containerRect.top + scrollContainer.scrollTop,
      left: imgRect.left - containerRect.left + scrollContainer.scrollLeft,
      width: imgRect.width,
      height: imgRect.height
    });
  };

  // Sync position on scroll/resize
  useEffect(() => {
    if (!activeImage || !editorRef.current) return;
    const scrollContainer = editorRef.current.parentElement;
    if (!scrollContainer) return;

    const handleScroll = () => {
      updateOverlayPosition(activeImage);
    };

    scrollContainer.addEventListener("scroll", handleScroll);
    window.addEventListener("resize", handleScroll);

    return () => {
      scrollContainer.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [activeImage]);

  // Keep resizer overlay synced when content changes or image is loaded/toggled
  useEffect(() => {
    if (activeImage) {
      const timer = setTimeout(() => {
        updateOverlayPosition(activeImage);
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [value, activeImage]);

  // Stats
  const charCount = value ? value.replace(/<[^>]*>/g, "").length : 0;
  const wordCount = value ? value.replace(/<[^>]*>/g, "").trim().split(/\s+/).filter(Boolean).length : 0;

  // Sync external changes into contentEditable (only if they are actually different to prevent cursor jumps)
  useEffect(() => {
    if (localChangeRef.current) {
      localChangeRef.current = false;
      return;
    }
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value;
    }
  }, [value, activeTab]);

  // Click outside to close dropdowns
  useEffect(() => {
    const handleCloseDropdowns = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(".editor-dropdown-container")) {
        setShowTextColor(false);
        setShowHighlightColor(false);
        setShowFontSize(false);
        setShowFontFamily(false);
        setShowTemplates(false);
        setShowAdsDropdown(false);
        setShowStyledHeadings(false);
        setShowTextCase(false);
        // Hide table color menu if it exists
        const menu = document.getElementById("tableHeaderColorMenu");
        if (menu && !target.closest("#tableHeaderColorMenu") && !target.closest("button[title='Header Background']")) {
          menu.classList.add("hidden");
        }
        // Hide box color menus if they exist
        const bgMenu = document.getElementById("boxBgColorMenu");
        if (bgMenu && !target.closest("#boxBgColorMenu") && !target.closest("button[title='Change Box Background']")) {
          bgMenu.classList.add("hidden");
        }
        const textMenu = document.getElementById("boxTextColorMenu");
        if (textMenu && !target.closest("#boxTextColorMenu") && !target.closest("button[title='Change Box Text Color']")) {
          textMenu.classList.add("hidden");
        }
        const borderMenu = document.getElementById("boxBorderColorMenu");
        if (borderMenu && !target.closest("#boxBorderColorMenu") && !target.closest("button[title='Change Box Left Border Color']")) {
          borderMenu.classList.add("hidden");
        }
        // Hide insert/context box theme color picker menus if they exist
        const ibtMenu = document.getElementById("insertBoxThemePickerMenu");
        if (ibtMenu && !target.closest("#insertBoxThemePickerMenu") && !target.closest("button")) {
          ibtMenu.classList.add("hidden");
        }
        const btMenu = document.getElementById("boxThemePickerMenu");
        if (btMenu && !target.closest("#boxThemePickerMenu") && !target.closest("button")) {
          btMenu.classList.add("hidden");
        }
      }
      // Click outside image resizer / toolbar / editor image to deselect
      if (
        !target.closest(".img-resizer-overlay") &&
        !target.closest(".img-resizer-toolbar") &&
        target.tagName !== "IMG"
      ) {
        setActiveImage(null);
      }
    };
    document.addEventListener("mousedown", handleCloseDropdowns);
    return () => {
      document.removeEventListener("mousedown", handleCloseDropdowns);
    };
  }, []);

  // Deselect text when color/highlight pickers are closed after making a change
  useEffect(() => {
    if (!showTextColor && !showHighlightColor) {
      if (hasColorChangedRef.current) {
        if (typeof window !== "undefined") {
          const selection = window.getSelection();
          if (selection) {
            selection.removeAllRanges();
          }
          // Clear the saved range so it doesn't get restored as a stale selection
          savedRangeRef.current = null;
        }
        hasColorChangedRef.current = false;
      }
    }
  }, [showTextColor, showHighlightColor]);

  const savedRangeRef = useRef<Range | null>(null);
  const editingAnchorRef = useRef<HTMLAnchorElement | null>(null);
  const isRestoringSelectionRef = useRef(false);
  const hasColorChangedRef = useRef(false);

  const saveSelection = () => {
    if (isRestoringSelectionRef.current) return;
    if (typeof window !== "undefined") {
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0 && editorRef.current) {
        const range = selection.getRangeAt(0);
        if (editorRef.current.contains(range.commonAncestorContainer)) {
          savedRangeRef.current = range.cloneRange();
        }
      }
    }
  };

  const restoreSelection = () => {
    if (typeof window !== "undefined" && savedRangeRef.current && editorRef.current) {
      const selection = window.getSelection();
      if (selection) {
        isRestoringSelectionRef.current = true;
        editorRef.current.focus();
        selection.removeAllRanges();
        selection.addRange(savedRangeRef.current);
        isRestoringSelectionRef.current = false;
      }
    }
  };

  // Keep selection range saved whenever visual editor selection changes
  useEffect(() => {
    const editor = editorRef.current;
    if (editor) {
      const handleSelection = () => {
        saveSelection();
      };
      editor.addEventListener("mouseup", handleSelection);
      editor.addEventListener("keyup", handleSelection);
      editor.addEventListener("focus", handleSelection);
      return () => {
        editor.removeEventListener("mouseup", handleSelection);
        editor.removeEventListener("keyup", handleSelection);
        editor.removeEventListener("focus", handleSelection);
      };
    }
  }, [activeTab]);

  // Track selection, cursor location (table, box, font sizes, image clicks)
  const checkSelection = (e?: any) => {
    // Intercept image clicks
    if (e && e.target instanceof HTMLImageElement) {
      const img = e.target as HTMLImageElement;
      setActiveImage(img);
      updateOverlayPosition(img);
      e.preventDefault();
      return;
    } else if (e) {
      const clickedEl = e.target as HTMLElement;
      if (!clickedEl.closest(".img-resizer-overlay") && !clickedEl.closest(".img-resizer-toolbar")) {
        setActiveImage(null);
      }
    }

    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      let node: Node | null = selection.getRangeAt(0).startContainer;
      let foundTable: HTMLTableElement | null = null;
      let foundBox: HTMLDivElement | null = null;
      let activeSize = "12pt"; // fallback default

      while (node && node !== editorRef.current) {
        if (node.nodeName === "TABLE") {
          foundTable = node as HTMLTableElement;
        }
        if (node.nodeName === "DIV") {
          const el = node as HTMLDivElement;
          const isBox = el.getAttribute("data-custom-box") === "true" ||
            ((el.getAttribute("style") || "").includes("border-left") &&
              (el.getAttribute("style") || "").includes("background-color"));
          if (isBox) {
            foundBox = el;
          }
        }
        if (node.nodeType === Node.ELEMENT_NODE) {
          const el = node as HTMLElement;
          const styleSize = el.style.fontSize;
          if (styleSize) {
            activeSize = styleSize;
          } else if (el.tagName === "FONT") {
            const sizeAttr = el.getAttribute("size");
            if (sizeAttr) {
              const legacySizes: Record<string, string> = {
                "1": "8pt", "2": "10pt", "3": "12pt", "4": "14pt",
                "5": "18pt", "6": "24pt", "7": "36pt"
              };
              activeSize = legacySizes[sizeAttr] || "12pt";
            }
          }
        }
        node = node.parentNode;
      }
      setActiveTable(foundTable);
      setActiveBox(foundBox);
      setSelectedFontSize(activeSize);

      if (foundBox) {
        // Parse background-color
        const bg = foundBox.style.backgroundColor || "#eff6ff";
        // Parse border-left-color
        const border = foundBox.style.borderLeftColor || foundBox.style.borderLeft.split(" ").pop() || "#3b82f6";
        // Parse text color from p element
        const p = foundBox.querySelector("p");
        const text = (p && p.style.color) || "#1e3a8a";

        setBoxBgColor(bg);
        setBoxTextColor(text);
        setBoxBorderColor(border);
      }
    } else {
      setActiveTable(null);
      setActiveBox(null);
    }
  };

  useEffect(() => {
    const editor = editorRef.current;
    if (editor) {
      editor.addEventListener("keyup", checkSelection);
      editor.addEventListener("click", checkSelection);
    }
    return () => {
      if (editor) {
        editor.removeEventListener("keyup", checkSelection);
        editor.removeEventListener("click", checkSelection);
      }
    };
  }, [activeTab]);

  const handleInput = () => {
    if (editorRef.current) {
      localChangeRef.current = true;
      onChange(editorRef.current.innerHTML);
    }
  };

  // Helper to insert HTML at cursor position safely
  const insertHtmlAtCursor = (html: string) => {
    if (editorRef.current) {
      let range = savedRangeRef.current;
      if (!range || !editorRef.current.contains(range.commonAncestorContainer)) {
        range = document.createRange();
        range.selectNodeContents(editorRef.current);
        range.collapse(false); // Collapse to end
      }

      range.deleteContents();

      const el = document.createElement("div");
      el.innerHTML = html;
      const frag = document.createDocumentFragment();
      let node;
      let lastNode;
      while ((node = el.firstChild)) {
        lastNode = frag.appendChild(node);
      }
      range.insertNode(frag);

      if (lastNode) {
        const newRange = range.cloneRange();
        newRange.setStartAfter(lastNode);
        newRange.collapse(true);

        const selection = window.getSelection();
        if (selection) {
          isRestoringSelectionRef.current = true;
          editorRef.current.focus();
          selection.removeAllRanges();
          selection.addRange(newRange);
          isRestoringSelectionRef.current = false;
        }
        // Save updated selection for subsequent additions
        savedRangeRef.current = newRange.cloneRange();
      }
      handleInput();
    }
  };

  const insertButton = (e: React.FormEvent) => {
    e.preventDefault();
    if (!buttonText || !buttonUrl) return;
    restoreSelection();
    const buttonHtml = `<div style="text-align: center; margin: 16px 0;"><a href="${buttonUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 12px 28px; background-color: ${buttonColor}; color: #ffffff; font-weight: 800; font-size: 15px; border-radius: 8px; text-decoration: none; box-shadow: 0 4px 6px -1px rgba(249, 115, 22, 0.2), 0 2px 4px -1px rgba(249, 115, 22, 0.1); transition: all 0.2s ease-in-out; text-transform: uppercase; letter-spacing: 0.5px;">${buttonText}</a></div><p></p>`;
    insertHtmlAtCursor(buttonHtml);
    setShowButtonDialog(false);
    setButtonText("Apply Online");
    setButtonUrl("https://");
    setButtonColor("#f97316");
  };

  const insertAdPlaceholder = (slot: string, label: string) => {
    restoreSelection();
    const shortcode = slot === "content-top" ? "[AD_CONTENT_TOP]" :
                      slot === "content-middle" ? "[AD_CONTENT_MIDDLE]" :
                      slot === "content-middle-2" ? "[AD_CONTENT_MIDDLE2]" :
                      slot === "content-bottom" ? "[AD_CONTENT_BOTTOM]" :
                      slot === "sidebar" ? "[AD_SIDEBAR]" : "";

    const adHtml = `<div class="ad-placeholder" data-ad-slot="${slot}" contenteditable="false" style="margin: 16px 0; padding: 16px; background-color: rgba(239, 68, 68, 0.05); border: 2px dashed rgba(239, 68, 68, 0.3); border-radius: 12px; text-align: center; color: #ef4444; font-family: ui-sans-serif, system-ui, sans-serif; user-select: none;"><div style="font-weight: 800; font-size: 13px; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 4px; display: flex; align-items: center; justify-content: center; gap: 6px;">📢 ${shortcode}</div><div style="font-size: 11px; color: #f87171; font-weight: 500;">${label} Placeholder</div></div><p></p>`;
    insertHtmlAtCursor(adHtml);
  };

  const insertCustomBox = (e: React.FormEvent) => {
    e.preventDefault();
    if (!boxTitle || !boxContent) return;
    restoreSelection();
    const boxHtml = `<div data-custom-box="true" style="padding: 14px 18px; background-color: ${boxBgColor}; border-left: 4px solid ${boxBorderColor}; border-radius: 4px 10px 10px 4px; margin: 18px 0; text-align: left;"><strong style="color: ${boxBorderColor}; display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; margin-bottom: 6px;">${boxTitle}</strong><p style="margin: 0; font-size: 13px; color: ${boxTextColor}; line-height: 1.5; font-family: inherit;">${boxContent}</p></div><p></p>`;
    insertHtmlAtCursor(boxHtml);
    setShowBoxDialog(false);
  };

  const updateBoxTheme = (bg: string, text: string, border: string) => {
    if (!activeBox) return;
    activeBox.style.backgroundColor = bg;
    activeBox.style.borderLeft = `4px solid ${border}`;

    const strong = activeBox.querySelector("strong");
    if (strong) {
      strong.style.color = border;
    }

    const p = activeBox.querySelector("p");
    if (p) {
      p.style.color = text;
    }
    handleInput();
  };

  const applyCustomThemeColor = (mainColorHex: string) => {
    setCustomThemeColor(mainColorHex);
    const hex = mainColorHex.replace("#", "");
    if (hex.length !== 6) return;

    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);

    const borderColor = mainColorHex;
    const bgColor = `rgba(${r}, ${g}, ${b}, 0.08)`;
    const tr = Math.round(r * 0.35);
    const tg = Math.round(g * 0.35);
    const tb = Math.round(b * 0.35);
    const textColor = `rgb(${tr}, ${tg}, ${tb})`;

    setBoxBgColor(bgColor);
    setBoxTextColor(textColor);
    setBoxBorderColor(borderColor);

    if (activeBox) {
      activeBox.style.backgroundColor = bgColor;
      activeBox.style.borderLeft = `4px solid ${borderColor}`;

      const strong = activeBox.querySelector("strong");
      if (strong) {
        strong.style.color = borderColor;
      }

      const p = activeBox.querySelector("p");
      if (p) {
        p.style.color = textColor;
      }
      handleInput();
    }
  };

  const updateBoxStyle = (property: string, value: string) => {
    if (!activeBox) return;
    if (property === "background-color") {
      activeBox.style.backgroundColor = value;
    } else if (property === "border-left-color") {
      activeBox.style.borderLeftColor = value;
      // Keep title strong color in sync with border color
      const strong = activeBox.querySelector("strong");
      if (strong) {
        strong.style.color = value;
      }
    } else if (property === "color") {
      const p = activeBox.querySelector("p");
      if (p) {
        p.style.color = value;
      }
    }
    handleInput();
  };

  const deleteBox = () => {
    if (!activeBox) return;
    activeBox.parentNode?.removeChild(activeBox);
    setActiveBox(null);
    handleInput();
  };

  // Image Resize Drag handler
  const handleResizeStart = (e: React.MouseEvent, handle: string) => {
    e.preventDefault();
    e.stopPropagation();

    if (!activeImage) return;

    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = activeImage.clientWidth;
    const startHeight = activeImage.clientHeight;
    const aspectRatio = startWidth / startHeight;

    setImageResizing(true);

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const deltaY = moveEvent.clientY - startY;

      let newWidth = startWidth;
      let newHeight = startHeight;

      if (handle.includes("e")) {
        newWidth = startWidth + deltaX;
      } else if (handle.includes("w")) {
        newWidth = startWidth - deltaX;
      }

      if (handle.includes("s")) {
        newHeight = startHeight + deltaY;
      } else if (handle.includes("n")) {
        newHeight = startHeight - deltaY;
      }

      const minSize = 30;
      if (newWidth < minSize) newWidth = minSize;
      if (newHeight < minSize) newHeight = minSize;

      const isCorner = ["nw", "ne", "se", "sw"].includes(handle);
      if (isCorner) {
        if (handle.includes("e") || handle.includes("w")) {
          newHeight = newWidth / aspectRatio;
        } else {
          newWidth = newHeight * aspectRatio;
        }
      }

      activeImage.style.width = `${Math.round(newWidth)}px`;
      activeImage.style.height = `${Math.round(newHeight)}px`;

      const overlay = document.querySelector(".img-resizer-overlay") as HTMLElement;
      if (overlay) {
        const scrollContainer = editorRef.current?.parentElement;
        if (scrollContainer) {
          const imgRect = activeImage.getBoundingClientRect();
          const containerRect = scrollContainer.getBoundingClientRect();
          overlay.style.top = `${imgRect.top - containerRect.top + scrollContainer.scrollTop}px`;
          overlay.style.left = `${imgRect.left - containerRect.left + scrollContainer.scrollLeft}px`;
          overlay.style.width = `${imgRect.width}px`;
          overlay.style.height = `${imgRect.height}px`;
        }
      }

      const badge = document.querySelector(".img-resizer-size-badge") as HTMLElement;
      if (badge) {
        badge.textContent = `${Math.round(newWidth)} × ${Math.round(newHeight)}`;
      }
    };

    const handleMouseUp = () => {
      setImageResizing(false);
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);

      updateOverlayPosition(activeImage);
      handleInput();
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  // Image Alignment helper
  const alignImage = (align: "left" | "center" | "right" | "full") => {
    if (!activeImage) return;

    let figure = activeImage.parentElement;
    while (figure && figure.tagName !== "FIGURE" && figure !== editorRef.current) {
      figure = figure.parentElement;
    }

    let targetElement: HTMLElement = activeImage;
    if (figure && figure.tagName === "FIGURE") {
      targetElement = figure as HTMLElement;
    } else {
      const newFigure = document.createElement("figure");
      newFigure.style.margin = "16px 0";
      newFigure.style.textAlign = "center";
      activeImage.parentNode?.insertBefore(newFigure, activeImage);
      newFigure.appendChild(activeImage);
      targetElement = newFigure;
    }

    if (align === "left") {
      targetElement.style.float = "left";
      targetElement.style.margin = "0 16px 16px 0";
      targetElement.style.clear = "both";
      targetElement.style.width = "";
      targetElement.style.display = "block";
      targetElement.style.textAlign = "left";
      activeImage.style.maxWidth = "50%";
      activeImage.style.width = activeImage.style.width || "300px";
    } else if (align === "right") {
      targetElement.style.float = "right";
      targetElement.style.margin = "0 0 16px 16px";
      targetElement.style.clear = "both";
      targetElement.style.width = "";
      targetElement.style.display = "block";
      targetElement.style.textAlign = "right";
      activeImage.style.maxWidth = "50%";
      activeImage.style.width = activeImage.style.width || "300px";
    } else if (align === "center") {
      targetElement.style.float = "none";
      targetElement.style.margin = "16px auto";
      targetElement.style.clear = "both";
      targetElement.style.width = "";
      targetElement.style.display = "block";
      targetElement.style.textAlign = "center";
      activeImage.style.maxWidth = "100%";
    } else if (align === "full") {
      targetElement.style.float = "none";
      targetElement.style.margin = "16px auto";
      targetElement.style.clear = "both";
      targetElement.style.width = "100%";
      targetElement.style.display = "block";
      targetElement.style.textAlign = "center";
      activeImage.style.width = "100%";
      activeImage.style.height = "auto";
      activeImage.style.maxWidth = "100%";
    }

    setTimeout(() => {
      updateOverlayPosition(activeImage);
    }, 50);

    handleInput();
  };

  // Delete active image
  const deleteImage = () => {
    if (!activeImage) return;

    let figure = activeImage.parentElement;
    while (figure && figure.tagName !== "FIGURE" && figure !== editorRef.current) {
      figure = figure.parentElement;
    }

    if (figure && figure.tagName === "FIGURE") {
      figure.parentNode?.removeChild(figure);
    } else {
      activeImage.parentNode?.removeChild(activeImage);
    }

    setActiveImage(null);
    handleInput();
  };

  // Update image alt text
  const updateImageAlt = (altText: string) => {
    if (!activeImage) return;
    activeImage.alt = altText;
    handleInput();
  };

  // Table manipulation helpers
  const addRowAbove = () => {
    if (!activeTable) return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    let tr = selection.getRangeAt(0).startContainer;
    while (tr && tr.nodeName !== "TR" && tr !== activeTable) {
      tr = tr.parentNode!;
    }
    if (tr && tr.nodeName === "TR") {
      const newTr = document.createElement("tr");
      const cols = (tr as HTMLTableRowElement).cells.length;
      for (let i = 0; i < cols; i++) {
        const td = document.createElement("td");
        td.className = "border border-slate-200 dark:border-slate-800 p-2 text-foreground";
        td.innerHTML = "Cell";
        newTr.appendChild(td);
      }
      tr.parentNode!.insertBefore(newTr, tr);
    }
    handleInput();
  };

  const addRowBelow = () => {
    if (!activeTable) return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    let tr = selection.getRangeAt(0).startContainer;
    while (tr && tr.nodeName !== "TR" && tr !== activeTable) {
      tr = tr.parentNode!;
    }
    if (tr && tr.nodeName === "TR") {
      const newTr = document.createElement("tr");
      const cols = (tr as HTMLTableRowElement).cells.length;
      for (let i = 0; i < cols; i++) {
        const td = document.createElement("td");
        td.className = "border border-slate-200 dark:border-slate-800 p-2 text-foreground";
        td.innerHTML = "Cell";
        newTr.appendChild(td);
      }
      tr.parentNode!.insertBefore(newTr, tr.nextSibling);
    }
    handleInput();
  };

  const addColumnLeft = () => {
    if (!activeTable) return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    let td = selection.getRangeAt(0).startContainer;
    while (td && td.nodeName !== "TD" && td.nodeName !== "TH" && td !== activeTable) {
      td = td.parentNode!;
    }
    if (td && (td.nodeName === "TD" || td.nodeName === "TH")) {
      const cellIndex = (td as HTMLTableCellElement).cellIndex;
      Array.from(activeTable.rows).forEach((row) => {
        const isHeader = row.cells[0]?.nodeName === "TH";
        const newCell = document.createElement(isHeader ? "th" : "td");
        newCell.className = row.cells[0]?.className || "border border-slate-200 dark:border-slate-800 p-2 text-foreground";
        newCell.innerHTML = isHeader ? "Header" : "Cell";
        row.insertBefore(newCell, row.cells[cellIndex]);
      });
    }
    handleInput();
  };

  const addColumnRight = () => {
    if (!activeTable) return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    let td = selection.getRangeAt(0).startContainer;
    while (td && td.nodeName !== "TD" && td.nodeName !== "TH" && td !== activeTable) {
      td = td.parentNode!;
    }
    if (td && (td.nodeName === "TD" || td.nodeName === "TH")) {
      const cellIndex = (td as HTMLTableCellElement).cellIndex;
      Array.from(activeTable.rows).forEach((row) => {
        const isHeader = row.cells[0]?.nodeName === "TH";
        const newCell = document.createElement(isHeader ? "th" : "td");
        newCell.className = row.cells[0]?.className || "border border-slate-200 dark:border-slate-800 p-2 text-foreground";
        newCell.innerHTML = isHeader ? "Header" : "Cell";
        row.insertBefore(newCell, row.cells[cellIndex + 1] || null);
      });
    }
    handleInput();
  };

  const deleteRow = () => {
    if (!activeTable) return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    let tr = selection.getRangeAt(0).startContainer;
    while (tr && tr.nodeName !== "TR" && tr !== activeTable) {
      tr = tr.parentNode!;
    }
    if (tr && tr.nodeName === "TR") {
      tr.parentNode!.removeChild(tr);
      if (activeTable.rows.length === 0) {
        activeTable.parentNode!.removeChild(activeTable);
        setActiveTable(null);
      }
    }
    handleInput();
  };

  const deleteColumn = () => {
    if (!activeTable) return;
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    let td = selection.getRangeAt(0).startContainer;
    while (td && td.nodeName !== "TD" && td.nodeName !== "TH" && td !== activeTable) {
      td = td.parentNode!;
    }
    if (td && (td.nodeName === "TD" || td.nodeName === "TH")) {
      const cellIndex = (td as HTMLTableCellElement).cellIndex;
      Array.from(activeTable.rows).forEach((row) => {
        if (row.cells[cellIndex]) {
          row.deleteCell(cellIndex);
        }
      });
      if (activeTable.rows[0]?.cells.length === 0) {
        activeTable.parentNode!.removeChild(activeTable);
        setActiveTable(null);
      }
    }
    handleInput();
  };

  const deleteTable = () => {
    if (!activeTable) return;
    activeTable.parentNode!.removeChild(activeTable);
    setActiveTable(null);
    handleInput();
  };

  const setHeaderColor = (color: string) => {
    if (!activeTable) return;
    const firstRow = activeTable.rows[0];
    if (firstRow) {
      Array.from(firstRow.cells).forEach((cell) => {
        (cell as HTMLTableCellElement).style.backgroundColor = color;
      });
    }
    handleInput();
  };

  const executeCommand = (command: string, arg: string = "") => {
    // Restore selection or focus editor
    if (savedRangeRef.current) {
      restoreSelection();
    } else if (editorRef.current) {
      editorRef.current.focus();
    }
    document.execCommand(command, false, arg);
    if (command === "foreColor" || command === "backColor") {
      hasColorChangedRef.current = true;
      // Re-save after DOM change so next operation targets the correct range
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && editorRef.current) {
        const r = sel.getRangeAt(0);
        if (editorRef.current.contains(r.commonAncestorContainer)) {
          savedRangeRef.current = r.cloneRange();
        }
      }
    }
    handleInput();
  };

  // Apply color to selected text DURING picker drag — no handleInput() call so React
  // state is NOT updated mid-drag. This prevents the innerHTML sync useEffect from
  // reverting the DOM to a previous value between drag events.
  const applyColorPreview = (command: "foreColor" | "backColor", color: string) => {
    if (savedRangeRef.current) {
      restoreSelection();
    } else if (editorRef.current) {
      editorRef.current.focus();
    }
    document.execCommand(command, false, color);
    hasColorChangedRef.current = true;
    // Re-save the selection after execCommand re-wraps the text node
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current) {
      const r = sel.getRangeAt(0);
      if (editorRef.current.contains(r.commonAncestorContainer)) {
        savedRangeRef.current = r.cloneRange();
      }
    }
    // Do NOT call handleInput() here — we commit only on mouseUp via commitColorChange()
  };

  // Called once on picker mouseUp to flush the final color into React state
  const commitColorChange = () => {
    handleInput();
  };


  const applyFontSize = (size: string) => {
    setSelectedFontSize(size);
    if (editorRef.current) {
      if (savedRangeRef.current) {
        restoreSelection();
      } else {
        editorRef.current.focus();
      }

      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);

        if (range.collapsed) {
          const span = document.createElement("span");
          span.style.fontSize = size;
          span.innerHTML = "&#8203;"; // Zero-width space
          range.insertNode(span);

          const newRange = document.createRange();
          newRange.setStart(span.firstChild!, 1);
          newRange.collapse(true);
          selection.removeAllRanges();
          selection.addRange(newRange);
          savedRangeRef.current = newRange.cloneRange();
        } else {
          // Native selection formatting hack using placeholder size="7"
          // We temporarily set styleWithCSS to false to encourage font elements
          try {
            document.execCommand("styleWithCSS", false, "false");
          } catch (e) { }

          document.execCommand("fontSize", false, "7");

          // 1. Process standard font size 7 elements by setting style directly and removing size attr
          // This keeps the DOM node intact and preserves the browser's selection range!
          const fontElements = editorRef.current.querySelectorAll("font[size='7']");
          fontElements.forEach((font) => {
            const htmlFont = font as HTMLElement;
            htmlFont.style.fontSize = size;
            htmlFont.removeAttribute("size");
          });

          // 2. Process span elements with xx-large font size (if styleWithCSS was active/forced)
          const spans = editorRef.current.querySelectorAll("span");
          spans.forEach((span) => {
            const htmlSpan = span as HTMLElement;
            if (
              htmlSpan.style.fontSize === "xx-large" ||
              htmlSpan.style.fontSize === "-webkit-xxx-large" ||
              htmlSpan.style.fontSize === "32px" ||
              htmlSpan.style.fontSize === "48px"
            ) {
              htmlSpan.style.fontSize = size;
            }
          });
        }
        handleInput();
      }
    }
  };

  const transformSelectedText = (type: "uppercase" | "lowercase" | "capitalize") => {
    if (savedRangeRef.current) {
      restoreSelection();
    } else if (editorRef.current) {
      editorRef.current.focus();
    }
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return;

    const range = selection.getRangeAt(0);
    const contents = range.extractContents();

    const walk = (node: Node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent || "";
        if (type === "uppercase") {
          node.textContent = text.toUpperCase();
        } else if (type === "lowercase") {
          node.textContent = text.toLowerCase();
        } else if (type === "capitalize") {
          node.textContent = text.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
        }
      } else {
        for (let i = 0; i < node.childNodes.length; i++) {
          walk(node.childNodes[i]);
        }
      }
    };

    walk(contents);
    range.insertNode(contents);

    // Re-select the transformed content
    selection.removeAllRanges();
    selection.addRange(range);
    savedRangeRef.current = range.cloneRange();

    handleInput();
  };

  const removeForeColor = () => {
    // Restore selection before removing color
    if (savedRangeRef.current) {
      restoreSelection();
    } else if (editorRef.current) {
      editorRef.current.focus();
    }
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;

    // Apply temporary unique color
    document.execCommand("foreColor", false, "#000001");

    const editor = editorRef.current;
    if (editor) {
      // 1. Unwrap any <font color="#000001"> tags
      const fonts = editor.getElementsByTagName("font");
      for (let i = fonts.length - 1; i >= 0; i--) {
        const font = fonts[i];
        const color = font.getAttribute("color");
        if (
          color &&
          (color.toLowerCase() === "#000001" ||
            color.toLowerCase() === "rgb(0,0,1)" ||
            color.toLowerCase() === "rgb(0, 0, 1)")
        ) {
          const parent = font.parentNode;
          if (parent) {
            while (font.firstChild) {
              parent.insertBefore(font.firstChild, font);
            }
            parent.removeChild(font);
          }
        }
      }

      // 2. Remove color style from any elements with style containing color: #000001 / rgb(0,0,1)
      const styled = editor.querySelectorAll("*[style]");
      styled.forEach((el) => {
        const htmlEl = el as HTMLElement;
        const color = htmlEl.style.color;
        if (
          color &&
          (color.replace(/\s+/g, "").toLowerCase() === "rgb(0,0,1)" ||
            color.toLowerCase() === "#000001")
        ) {
          htmlEl.style.color = "";
          if (!htmlEl.getAttribute("style")) {
            htmlEl.removeAttribute("style");
          }
          // If it is a span with no style/attributes left, unwrap it
          if (htmlEl.tagName.toLowerCase() === "span" && htmlEl.attributes.length === 0) {
            const parent = htmlEl.parentNode;
            if (parent) {
              while (htmlEl.firstChild) {
                parent.insertBefore(htmlEl.firstChild, htmlEl);
              }
              parent.removeChild(htmlEl);
            }
          }
        }
      });
    }

    hasColorChangedRef.current = true;
    handleInput();
  };

  const insertLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkUrl) return;

    if (editorRef.current) {
      let range = savedRangeRef.current;
      if (!range || !editorRef.current.contains(range.commonAncestorContainer)) {
        range = document.createRange();
        range.selectNodeContents(editorRef.current);
        range.collapse(false); // Collapse to end
      }

      // Create the anchor element
      const anchor = document.createElement("a");
      anchor.href = linkUrl;
      anchor.className = "text-brand hover:underline font-bold";
      anchor.setAttribute("target", "_blank");
      anchor.setAttribute("rel", "noopener noreferrer");

      if (range.collapsed) {
        // If selection is empty, insert HTML link with label
        anchor.textContent = linkText || linkUrl;
        range.insertNode(anchor);
      } else {
        // Wrap the selected contents
        try {
          range.surroundContents(anchor);
        } catch (err) {
          // Fallback if selection crosses multiple boundaries (e.g. bold and plain text)
          const content = range.extractContents();
          anchor.appendChild(content);
          range.insertNode(anchor);
        }
      }

      // Position the cursor immediately after the inserted link
      const newRange = document.createRange();
      newRange.setStartAfter(anchor);
      newRange.collapse(true);

      const selection = window.getSelection();
      if (selection) {
        isRestoringSelectionRef.current = true;
        editorRef.current.focus();
        selection.removeAllRanges();
        selection.addRange(newRange);
        isRestoringSelectionRef.current = false;
      }
      savedRangeRef.current = newRange.cloneRange();
    }

    setShowLinkDialog(false);
    setLinkUrl("https://");
    setLinkText("");
    editingAnchorRef.current = null;
    handleInput();
  };

  // Update the href (and optionally text) of an existing link in-place
  const updateLink = () => {
    const anchor = editingAnchorRef.current;
    if (!anchor || !linkUrl) return;

    anchor.href = linkUrl;
    if (linkText) {
      anchor.textContent = linkText;
    }

    editingAnchorRef.current = null;
    setShowLinkDialog(false);
    setLinkUrl("https://");
    setLinkText("");
    handleInput();
  };

  const removeLink = () => {
    if (!editorRef.current) return;

    // Restore focus/selection first
    if (savedRangeRef.current) {
      restoreSelection();
    } else {
      editorRef.current.focus();
    }

    const selection = window.getSelection();
    if (!selection) return;

    // Try to find an <a> ancestor from the selection start
    let node: Node | null = selection.rangeCount > 0
      ? selection.getRangeAt(0).commonAncestorContainer
      : null;

    // Walk up to find the nearest <a> element
    let anchor: HTMLAnchorElement | null = null;
    while (node && node !== editorRef.current) {
      if ((node as HTMLElement).tagName === "A") {
        anchor = node as HTMLAnchorElement;
        break;
      }
      node = node.parentNode;
    }

    if (anchor) {
      // Select the full anchor content then use execCommand unlink
      const range = document.createRange();
      range.selectNodeContents(anchor);
      selection.removeAllRanges();
      selection.addRange(range);
    }

    // execCommand("unlink") removes the <a> wrapper from the selection
    document.execCommand("unlink", false);
    savedRangeRef.current = null;
    handleInput();
  };

  const insertTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (tableRows <= 0 || tableCols <= 0) return;

    let tableHtml = `<div class="overflow-x-auto my-4"><table class="w-full text-sm border-collapse border border-slate-200 dark:border-slate-800"><thead><tr class="bg-slate-100 dark:bg-slate-800/60">`;
    for (let c = 0; c < tableCols; c++) {
      tableHtml += `<th class="border border-slate-200 dark:border-slate-800 p-2 text-left font-bold text-foreground">Header ${c + 1}</th>`;
    }
    tableHtml += `</tr></thead><tbody>`;
    for (let r = 0; r < tableRows - 1; r++) {
      tableHtml += `<tr>`;
      for (let c = 0; c < tableCols; c++) {
        tableHtml += `<td class="border border-slate-200 dark:border-slate-800 p-2 text-foreground">Data row ${r + 1} col ${c + 1}</td>`;
      }
      tableHtml += `</tr>`;
    }
    tableHtml += `</tbody></table></div><p></p>`;

    insertHtmlAtCursor(tableHtml);

    setShowTableDialog(false);
    setTableRows(3);
    setTableCols(3);
  };

  const cleanFormatting = () => {
    executeCommand("removeFormat");
  };

  return (
    <div
      className={cn(
        "flex flex-col border border-border/70 rounded-2xl bg-card transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgba(0,0,0,0.2)] overflow-hidden",
        isFullscreen ? "fixed inset-0 z-50 h-screen w-screen bg-background overflow-hidden" : "min-h-[420px] overflow-visible"
      )}
    >
      {/* Sticky Toolbar Wrapper */}
      <div
        className={cn(
          "sticky z-20 bg-card/95 backdrop-blur-md rounded-t-2xl transition-all duration-200",
          isFullscreen ? "top-0" : "top-16"
        )}
      >
        {/* Editor Header / Tab Switcher */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-border/50 bg-muted/20 rounded-t-2xl gap-2">
          <div className="flex items-center gap-1 sm:gap-1.5 bg-muted/60 p-1 rounded-xl border border-border/60 overflow-x-auto scrollbar-none">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setActiveTab("visual")}
              className={cn(
                "h-7 text-xs gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 font-semibold shrink-0 rounded-lg",
                activeTab === "visual"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Visual</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                if (value) {
                  onChange(beautifyHtml(value));
                }
                setActiveTab("html");
              }}
              className={cn(
                "h-7 text-xs gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 font-semibold shrink-0 rounded-lg",
                activeTab === "html"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Code className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">HTML Source</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setActiveTab("preview")}
              className={cn(
                "h-7 text-xs gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 font-semibold shrink-0 rounded-lg",
                activeTab === "preview"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Eye className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Live Preview</span>
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        {/* WYSIWYG Toolbar */}
        {activeTab === "visual" && (
          <div className="flex flex-wrap items-center gap-1 p-2 bg-muted/10 border-b border-border/60">
            {/* Group 1: Undo/Redo */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("undo")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Undo"
            >
              <Undo className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("redo")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Redo"
            >
              <Redo className="h-4 w-4" />
            </Button>
            <div className="w-px h-6 bg-border mx-1" />

            {/* Group 2: Blocks & Fonts */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("formatBlock", "p")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Paragraph"
            >
              <Type className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("formatBlock", "h1")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Heading 1"
            >
              <Heading1 className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("formatBlock", "h2")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Heading 2"
            >
              <Heading2 className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("formatBlock", "h3")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Heading 3"
            >
              <Heading3 className="h-4 w-4" />
            </Button>

            {/* Styled Headings Dropdown */}
            <div className="relative editor-dropdown-container">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => {
                  setShowStyledHeadings(!showStyledHeadings);
                  setShowTextColor(false);
                  setShowHighlightColor(false);
                  setShowFontSize(false);
                  setShowFontFamily(false);
                  setShowTemplates(false);
                  setShowTextCase(false);
                }}
                className={cn(
                  "h-8 w-8 text-sky-500 hover:text-sky-600 hover:bg-sky-500/10 rounded-lg relative",
                  showStyledHeadings && "bg-sky-500/20 text-sky-600"
                )}
                title="Insert Modern Styled Headings (30 Presets)"
              >
                <Sparkles className="h-4 w-4" />
                <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500"></span>
                </span>
              </Button>
              {showStyledHeadings && (
                <div className="absolute left-0 mt-1 z-35 w-72 max-h-[380px] overflow-y-auto rounded-xl border border-border bg-popover p-1.5 shadow-xl animate-in fade-in duration-100 scrollbar-thin">
                  <div className="px-2.5 py-1.5 border-b border-border/60 mb-1.5 bg-sky-500/5 rounded-lg">
                    <span className="text-[10px] font-bold text-sky-400 flex items-center gap-1 uppercase tracking-wider">
                      <Sparkles className="h-3 w-3 text-sky-400 animate-pulse" /> Custom Styled Headings
                    </span>
                  </div>

                  {/* Category H1 */}
                  <div className="px-2 py-1 mb-1">
                    <span className="text-[10px] font-extrabold text-purple-400 uppercase tracking-wider">H1 Presets (Modern)</span>
                  </div>
                  <div className="space-y-1">
                    {STYLED_H1.map((item) => (
                      <button
                        key={item.name}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          insertHtmlAtCursor(item.html);
                          setShowStyledHeadings(false);
                        }}
                        className="flex w-full flex-col text-left rounded-lg p-2 hover:bg-muted/80 transition-all text-foreground border border-transparent hover:border-purple-500/10 group"
                      >
                        <span className="text-[10px] font-semibold text-muted-foreground group-hover:text-purple-400 transition-colors uppercase tracking-wider">{item.name}</span>
                        <div className="w-[143%] h-[32px] overflow-hidden pointer-events-none mt-1.5" style={{ transform: 'scale(0.7)', transformOrigin: 'left top' }}>
                          <div dangerouslySetInnerHTML={{ __html: item.html.replace(/margin:[^;"]+/g, 'margin: 0').replace(/padding-top:[^;"]+/g, 'padding-top: 0').replace(/padding-bottom:[^;"]+/g, 'padding-bottom: 2px').replace(/<p><\/p>$/, '') }} />
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Category H2 */}
                  <div className="px-2 py-1 mt-2.5 mb-1 border-t border-border/40 pt-2">
                    <span className="text-[10px] font-extrabold text-blue-400 uppercase tracking-wider">H2 Presets (Accent)</span>
                  </div>
                  <div className="space-y-1">
                    {STYLED_H2.map((item) => (
                      <button
                        key={item.name}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          insertHtmlAtCursor(item.html);
                          setShowStyledHeadings(false);
                        }}
                        className="flex w-full flex-col text-left rounded-lg p-2 hover:bg-muted/80 transition-all text-foreground border border-transparent hover:border-blue-500/10 group"
                      >
                        <span className="text-[10px] font-semibold text-muted-foreground group-hover:text-blue-400 transition-colors uppercase tracking-wider">{item.name}</span>
                        <div className="w-[143%] h-[32px] overflow-hidden pointer-events-none mt-1.5" style={{ transform: 'scale(0.7)', transformOrigin: 'left top' }}>
                          <div dangerouslySetInnerHTML={{ __html: item.html.replace(/margin:[^;"]+/g, 'margin: 0').replace(/padding-top:[^;"]+/g, 'padding-top: 0').replace(/padding-bottom:[^;"]+/g, 'padding-bottom: 2px').replace(/<p><\/p>$/, '') }} />
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Category H3 */}
                  <div className="px-2 py-1 mt-2.5 mb-1 border-t border-border/40 pt-2">
                    <span className="text-[10px] font-extrabold text-teal-400 uppercase tracking-wider">H3 Presets (Sleek)</span>
                  </div>
                  <div className="space-y-1">
                    {STYLED_H3.map((item) => (
                      <button
                        key={item.name}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          insertHtmlAtCursor(item.html);
                          setShowStyledHeadings(false);
                        }}
                        className="flex w-full flex-col text-left rounded-lg p-2 hover:bg-muted/80 transition-all text-foreground border border-transparent hover:border-teal-500/10 group"
                      >
                        <span className="text-[10px] font-semibold text-muted-foreground group-hover:text-teal-400 transition-colors uppercase tracking-wider">{item.name}</span>
                        <div className="w-[143%] h-[32px] overflow-hidden pointer-events-none mt-1.5" style={{ transform: 'scale(0.7)', transformOrigin: 'left top' }}>
                          <div dangerouslySetInnerHTML={{ __html: item.html.replace(/margin:[^;"]+/g, 'margin: 0').replace(/padding-top:[^;"]+/g, 'padding-top: 0').replace(/padding-bottom:[^;"]+/g, 'padding-bottom: 2px').replace(/<p><\/p>$/, '') }} />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Font Family Dropdown */}
            <div className="relative editor-dropdown-container">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  saveSelection();
                  setShowFontFamily(!showFontFamily);
                  setShowTextColor(false);
                  setShowHighlightColor(false);
                  setShowFontSize(false);
                  setShowTemplates(false);
                  setShowStyledHeadings(false);
                  setShowTextCase(false);
                }}
                className="h-8 text-xs gap-1 hover:bg-muted text-muted-foreground hover:text-foreground px-2"
                title="Font Family"
              >
                <span>Font</span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </Button>
              {showFontFamily && (
                <div className="absolute left-0 mt-1 z-35 min-w-[160px] rounded-lg border border-border bg-popover p-1 shadow-lg animate-in fade-in duration-100 max-h-[250px] overflow-y-auto scrollbar-thin">
                  {FONT_FAMILIES.map((font) => (
                    <button
                      key={font.name}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        executeCommand("fontName", font.value);
                        setShowFontFamily(false);
                      }}
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-xs hover:bg-muted text-foreground text-left"
                      style={{ fontFamily: font.value }}
                    >
                      <span>{font.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Font Size Dropdown */}
            <div className="relative editor-dropdown-container">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  saveSelection();
                  setShowFontSize(!showFontSize);
                  setShowTextColor(false);
                  setShowHighlightColor(false);
                  setShowTemplates(false);
                  setShowStyledHeadings(false);
                  setShowFontFamily(false);
                  setShowTextCase(false);
                }}
                className="h-8 text-xs gap-1 hover:bg-muted text-muted-foreground hover:text-foreground px-2"
                title="Font Size"
              >
                <span>{selectedFontSize}</span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </Button>
              {showFontSize && (
                <div className="absolute left-0 mt-1 z-35 min-w-[100px] rounded-lg border border-border bg-popover p-1 shadow-lg animate-in fade-in duration-100">
                  {FONT_SIZES.map((size) => (
                    <button
                      key={size.name}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        applyFontSize(size.value);
                        setShowFontSize(false);
                      }}
                      className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-xs hover:bg-muted text-foreground text-left"
                    >
                      <span>{size.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="w-px h-6 bg-border mx-1" />

            {/* Group 3: Core Styling */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("bold")}
              className="h-8 w-8 font-bold text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Bold"
            >
              <Bold className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("italic")}
              className="h-8 w-8 italic text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Italic"
            >
              <Italic className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("underline")}
              className="h-8 w-8 underline text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Underline"
            >
              <Underline className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("strikeThrough")}
              className="h-8 w-8 line-through text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Strikethrough"
            >
              <Strikethrough className="h-4 w-4" />
            </Button>

            {/* Text Case Transformation Dropdown */}
            <div className="relative editor-dropdown-container ">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  saveSelection();
                  setShowTextCase(!showTextCase);
                  setShowTextColor(false);
                  setShowHighlightColor(false);
                  setShowFontSize(false);
                  setShowFontFamily(false);
                  setShowTemplates(false);
                  setShowStyledHeadings(false);
                }}
                className={cn(
                  "h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted",
                  showTextCase && "bg-muted text-foreground"
                )}
                title="Change Text Case (UPPERCASE, lowercase, Capitalize)"
              >
                <CaseSensitive className="h-4.5 w-4.5" />
              </Button>
              {showTextCase && (
                <div className="absolute cursor-pointer left-0 mt-1 z-35 min-w-[140px] rounded-lg border border-border bg-popover p-1 shadow-lg animate-in fade-in duration-100">
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      transformSelectedText("uppercase");
                      setShowTextCase(false);
                    }}
                    className="flex w-full cursor-pointer items-center justify-between rounded px-2.5 py-1.5 text-xs hover:bg-muted text-foreground text-left font-medium"
                  >
                    <span>UPPERCASE</span>
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      transformSelectedText("lowercase");
                      setShowTextCase(false);
                    }}
                    className="flex w-full cursor-pointer items-center justify-between rounded px-2.5 py-1.5 text-xs hover:bg-muted text-foreground text-left font-medium"
                  >
                    <span>lowercase</span>
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      transformSelectedText("capitalize");
                      setShowTextCase(false);
                    }}
                    className="flex w-full cursor-pointer items-center justify-between rounded px-2.5 py-1.5 text-xs hover:bg-muted text-foreground text-left font-medium"
                  >
                    <span>Capitalized </span>
                  </button>
                </div>
              )}
            </div>

            {/* Subscript & Superscript */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("subscript")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Subscript"
            >
              <Subscript className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("superscript")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Superscript"
            >
              <Superscript className="h-4 w-4" />
            </Button>

            <div className="relative editor-dropdown-container">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  saveSelection();
                  setShowTextColor(!showTextColor);
                  setShowHighlightColor(false);
                  setShowFontSize(false);
                  setShowFontFamily(false);
                  setShowTemplates(false);
                  setShowStyledHeadings(false);
                  setShowTextCase(false);
                }}
                className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted relative"
                title="Text Color"
              >
                <Baseline className="h-4 w-4" />
                <span
                  className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full border border-border/40"
                  style={{ backgroundColor: customTextColor }}
                />
              </Button>
              {showTextColor && (
                <div className="absolute left-0 mt-1 z-35 w-[280px] sm:w-80 rounded-lg border border-border bg-popover p-2.5 sm:p-3 shadow-lg animate-in fade-in duration-100 flex flex-col gap-2">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Preset Colors</span>
                  <div className="grid grid-cols-6 gap-1.5 text-foreground">
                    {COLORS.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          if (c.value) {
                            setCustomTextColor(c.value);
                            executeCommand("foreColor", c.value);
                          } else {
                            setCustomTextColor("#ffffff");
                            removeForeColor();
                          }
                          setShowTextColor(false);
                        }}
                        className="h-6 w-6 rounded-md border border-border/80 shadow-sm transition-transform hover:scale-105 flex items-center justify-center text-[10px] cursor-pointer"
                        style={{ backgroundColor: c.value || "transparent" }}
                        title={c.name}
                      >
                        {!c.value && (
                          <span className="text-white font-bold text-[11px] select-none">A</span>
                        )}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 pt-2 border-t border-border">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-2">Custom Color Picker</span>
                    <CustomColorPicker
                      color={customTextColor}
                      onStartChange={restoreSelection}
                      onChange={(newColor) => {
                        setCustomTextColor(newColor);
                        applyColorPreview("foreColor", newColor);
                      }}
                      onCommit={commitColorChange}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="relative editor-dropdown-container">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  saveSelection();
                  setShowHighlightColor(!showHighlightColor);
                  setShowTextColor(false);
                  setShowFontSize(false);
                  setShowFontFamily(false);
                  setShowTemplates(false);
                  setShowStyledHeadings(false);
                  setShowTextCase(false);
                }}
                className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted relative"
                title="Text Highlight"
              >
                <Highlighter className="h-4 w-4" />
                <span
                  className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full border border-border/40"
                  style={{ backgroundColor: customHighlightColor }}
                />
              </Button>
              {showHighlightColor && (
                <div className="absolute left-0 mt-1 z-35 w-[280px] sm:w-80 rounded-lg border border-border bg-popover p-2.5 sm:p-3 shadow-lg animate-in fade-in duration-100 flex flex-col gap-2">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Preset Highlights</span>
                  <div className="grid grid-cols-6 gap-1.5 text-foreground">
                    {HIGHLIGHT_COLORS.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setCustomHighlightColor(c.value);
                          executeCommand("backColor", c.value || "transparent");
                          setShowHighlightColor(false);
                        }}
                        className="h-6 w-6 rounded-md border border-border/80 shadow-sm transition-transform hover:scale-105 flex items-center justify-center text-[10px] cursor-pointer"
                        style={{ backgroundColor: c.value === "transparent" ? "transparent" : c.value }}
                        title={c.name}
                      >
                        {c.value === "transparent" && (
                          <span className="text-white font-bold text-[10px] select-none">X</span>
                        )}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 pt-2 border-t border-border">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-2">Custom Highlight Picker</span>
                    <CustomColorPicker
                      color={customHighlightColor}
                      onStartChange={restoreSelection}
                      onChange={(newColor) => {
                        setCustomHighlightColor(newColor);
                        applyColorPreview("backColor", newColor);
                      }}
                      onCommit={commitColorChange}
                    />
                  </div>
                </div>
              )}
            </div>
            <div className="w-px h-6 bg-border mx-1" />

            {/* Group 4: Layout Formats */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("formatBlock", "blockquote")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Blockquote"
            >
              <Quote className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("formatBlock", "pre")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Code Block"
            >
              <Code className="h-4 w-4" />
            </Button>
            <div className="w-px h-6 bg-border mx-1" />

            {/* Group 5: Alignments */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("justifyLeft")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Align Left"
            >
              <AlignLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("justifyCenter")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Align Center"
            >
              <AlignCenter className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("justifyRight")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Align Right"
            >
              <AlignRight className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("justifyFull")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Justify"
            >
              <AlignJustify className="h-4 w-4" />
            </Button>
            <div className="w-px h-6 bg-border mx-1" />

            {/* Group 6: Lists & Indents */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("insertUnorderedList")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Bullet List"
            >
              <List className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("insertOrderedList")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Numbered List"
            >
              <ListOrdered className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("outdent")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Outdent / Decrease Indent"
            >
              <Outdent className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("indent")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Indent / Increase Indent"
            >
              <Indent className="h-4 w-4" />
            </Button>
            <div className="w-px h-6 bg-border mx-1" />

            {/* Group 7: Insertions */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                saveSelection();

                // Detect if cursor is inside an existing <a> tag → edit mode
                const sel = window.getSelection();
                let detectedAnchor: HTMLAnchorElement | null = null;
                if (sel && sel.rangeCount > 0 && editorRef.current) {
                  let node: Node | null = sel.getRangeAt(0).commonAncestorContainer;
                  while (node && node !== editorRef.current) {
                    if ((node as HTMLElement).tagName === "A") {
                      detectedAnchor = node as HTMLAnchorElement;
                      break;
                    }
                    node = node.parentNode;
                  }
                }

                if (detectedAnchor) {
                  // Edit mode: pre-fill dialog with existing link data
                  editingAnchorRef.current = detectedAnchor;
                  setLinkUrl(detectedAnchor.href || "https://");
                  setLinkText(detectedAnchor.textContent || "");
                } else {
                  // Insert mode: clear editing state
                  editingAnchorRef.current = null;
                  setLinkUrl("https://");
                  setLinkText("");
                }

                setShowLinkDialog(!showLinkDialog);
                setShowTableDialog(false);
                setShowButtonDialog(false);
                setShowBoxDialog(false);
              }}
              className={cn(
                "h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted relative",
                showLinkDialog && "bg-muted text-foreground"
              )}
              title="Insert / Edit Link"
            >
              <Link className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={removeLink}
              className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-500/10"
              title="Remove Link (click inside a link first)"
            >
              <Link2Off className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setShowTableDialog(!showTableDialog);
                setShowLinkDialog(false);
                setShowButtonDialog(false);
                setShowBoxDialog(false);
              }}
              className={cn(
                "h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted relative",
                showTableDialog && "bg-muted text-foreground"
              )}
              title="Insert Table"
            >
              <Table className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setShowButtonDialog(!showButtonDialog);
                setShowLinkDialog(false);
                setShowTableDialog(false);
                setShowBoxDialog(false);
              }}
              className={cn(
                "h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted relative",
                showButtonDialog && "bg-muted text-foreground"
              )}
              title="Insert Call-To-Action Button"
            >
              <RectangleHorizontal className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                setShowBoxDialog(!showBoxDialog);
                setShowLinkDialog(false);
                setShowTableDialog(false);
                setShowButtonDialog(false);
              }}
              className={cn(
                "h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted relative",
                showBoxDialog && "bg-muted text-foreground"
              )}
              title="Insert Custom Styled Box"
            >
              <Square className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => executeCommand("insertHorizontalRule")}
              className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted"
              title="Insert Horizontal Rule"
            >
              <Minus className="h-4 w-4" />
            </Button>
            {/* Insert Image from Media Library */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                saveSelection();
                setShowImagePicker(true);
              }}
              className={cn(
                "h-8 w-8 hover:bg-muted relative",
                showImagePicker
                  ? "bg-violet-500/10 text-violet-500"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title="Insert Image from Media Library"
            >
              <ImagePlus className="h-4 w-4" />
            </Button>

            {/* Custom Templates Dropdown */}
            <div className="relative editor-dropdown-container">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowTemplates(!showTemplates);
                  setShowTextColor(false);
                  setShowHighlightColor(false);
                  setShowFontSize(false);
                  setShowFontFamily(false);
                  setShowStyledHeadings(false);
                  setShowTextCase(false);
                }}
                className="h-8 text-xs gap-1 hover:bg-muted border border-dashed border-emerald-500/30 hover:border-emerald-500/60 bg-emerald-500/5 hover:bg-emerald-500/10 text-emerald-500 font-semibold px-2.5 rounded-lg"
                title="Insert Styled Template"
              >
                <LayoutTemplate className="h-3.5 w-3.5 text-emerald-500" />
                <span>Templates</span>
                <ChevronDown className="h-3 w-3 opacity-80" />
              </Button>
              {showTemplates && (
                <div className="absolute right-0 mt-1 z-35 w-64 max-h-[380px] overflow-y-auto rounded-xl border border-border bg-popover p-1.5 shadow-xl animate-in fade-in duration-100">
                  <div className="px-2 py-1 border-b border-border/60 mb-1">
                    <span className="text-[10px] font-bold text-muted-foreground flex items-center gap-1 uppercase tracking-wider">
                      <Sparkles className="h-3 w-3 text-emerald-500 animate-pulse" /> Custom Inserters
                    </span>
                  </div>
                  {TEMPLATES.map((tmpl) => (
                    <button
                      key={tmpl.name}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        if (tmpl.name === "Primary Apply Button") {
                          setShowButtonDialog(true);
                        } else if (tmpl.name === "Join Telegram Channel") {
                          const tgUrl = telegramLink || localTelegramLink || "";
                          const customHtml = tmpl.html.replace('href=""', `href="${tgUrl}"`);
                          insertHtmlAtCursor(customHtml);
                        } else if (tmpl.name === "Join WhatsApp Channel") {
                          const waUrl = whatsappLink || localWhatsappLink || "";
                          const customHtml = tmpl.html.replace('href=""', `href="${waUrl}"`);
                          insertHtmlAtCursor(customHtml);
                        } else {
                          insertHtmlAtCursor(tmpl.html);
                        }
                        setShowTemplates(false);
                      }}
                      className="flex w-full flex-col text-left rounded-lg p-2 hover:bg-muted transition-colors text-foreground"
                    >
                      <span className="text-xs font-bold flex items-center gap-1.5">
                        <Plus className="h-3 w-3 text-emerald-500" />
                        {tmpl.name}
                      </span>
                      <span className="text-[10px] text-muted-foreground mt-0.5 ml-4 leading-tight">{tmpl.description}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Custom Ads Dropdown */}
            <div className="relative editor-dropdown-container">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setShowAdsDropdown(!showAdsDropdown);
                  setShowTemplates(false);
                  setShowTextColor(false);
                  setShowHighlightColor(false);
                  setShowFontSize(false);
                  setShowFontFamily(false);
                  setShowStyledHeadings(false);
                  setShowTextCase(false);
                }}
                className="h-8 text-xs gap-1 hover:bg-muted border border-dashed border-red-500/30 hover:border-red-500/60 bg-red-500/5 hover:bg-red-500/10 text-red-500 font-semibold px-2.5 rounded-lg"
                title="Insert Ad Section Placeholder"
              >
                <Sparkles className="h-3.5 w-3.5 text-red-500" />
                <span>Ad Slots</span>
                <ChevronDown className="h-3 w-3 opacity-80" />
              </Button>
              {showAdsDropdown && (
                <div className="absolute right-0 mt-1 z-35 w-64 rounded-xl border border-border bg-popover p-1.5 shadow-xl animate-in fade-in duration-100">
                  <div className="px-2 py-1 border-b border-border/60 mb-1">
                    <span className="text-[10px] font-bold text-muted-foreground flex items-center gap-1 uppercase tracking-wider">
                      📢 Insert Ad Placeholder
                    </span>
                  </div>
                  {[
                    { label: "Content Top Ad", slot: "content-top", desc: "Top ad inside post content" },
                    { label: "Article Inline Ad 1", slot: "content-middle", desc: "First middle ad (or auto)" },
                    { label: "Article Inline Ad 2", slot: "content-middle-2", desc: "Second middle ad (or auto)" },
                    { label: "Content Bottom Ad", slot: "content-bottom", desc: "Bottom ad inside post content" },
                    { label: "Sidebar Ad", slot: "sidebar", desc: "For post sidebar column" }
                  ].map((ad) => (
                    <button
                      key={ad.slot}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        insertAdPlaceholder(ad.slot, ad.label);
                        setShowAdsDropdown(false);
                      }}
                      className="flex w-full flex-col text-left rounded-lg p-2 hover:bg-muted transition-colors text-foreground"
                    >
                      <span className="text-xs font-bold flex items-center gap-1.5 text-red-500">
                        <Plus className="h-3 w-3" />
                        {ad.label}
                      </span>
                      <span className="text-[10px] text-muted-foreground mt-0.5 ml-4 leading-tight">{ad.desc}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="w-px h-6 bg-border mx-1" />

            {/* Group 8: Clear formatting */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={cleanFormatting}
              className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"
              title="Clear Formatting"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Media Picker for image insertion */}
        <MediaPickerModal
          open={showImagePicker}
          onClose={() => setShowImagePicker(false)}
          onSelect={(url) => {
            setShowImagePicker(false);
            restoreSelection();
            const imgHtml = `<figure style="margin: 16px 0; text-align: center;">
  <img src="${url}" alt="" style="max-width: 100%; height: auto; border-radius: 8px; display: inline-block;" />
</figure><p></p>`;
            insertHtmlAtCursor(imgHtml);
          }}
        />

        {/* Insertion Dialogs */}
        {showLinkDialog && (
          <div className="p-3 bg-muted/40 border-b border-border/80 flex flex-wrap items-end gap-3 animate-in fade-in slide-in-from-top-2 duration-200">
            {/* Dialog header */}
            <div className="w-full flex items-center gap-1.5 pb-1 border-b border-border/40">
              <Link className="h-3.5 w-3.5 text-primary" />
              <span className="text-[11px] font-bold text-foreground uppercase tracking-wider">
                {editingAnchorRef.current ? "Edit Link" : "Insert Link"}
              </span>
              {editingAnchorRef.current && (
                <span className="ml-1 text-[10px] font-medium text-muted-foreground truncate max-w-[260px]">
                  — {editingAnchorRef.current.href}
                </span>
              )}
            </div>
            <div className="space-y-1 flex-1 min-w-[150px] sm:min-w-[200px]">
              <Label className="text-xs font-semibold">Link URL</Label>
              <Input
                type="text"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                className="h-8 text-xs"
                placeholder="https://example.com"
                autoFocus
              />
            </div>
            <div className="space-y-1 flex-1 min-w-[120px] sm:min-w-[150px]">
              <Label className="text-xs font-semibold">
                {editingAnchorRef.current ? "Link Text" : "Display Text (Optional)"}
              </Label>
              <Input
                type="text"
                value={linkText}
                onChange={(e) => setLinkText(e.target.value)}
                className="h-8 text-xs"
                placeholder="e.g. Official Website"
              />
            </div>
            <div className="flex gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => {
                  setShowLinkDialog(false);
                  editingAnchorRef.current = null;
                  setLinkUrl("https://");
                  setLinkText("");
                }}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs text-red-500 border-red-200 hover:bg-red-50 dark:hover:bg-red-500/10 hover:border-red-400 hover:text-red-600 flex items-center gap-1"
                onClick={() => { removeLink(); setShowLinkDialog(false); }}
                title="Remove link from selected/cursor text"
              >
                <Link2Off className="h-3 w-3" />
                Remove Link
              </Button>
              <Button
                type="button"
                size="sm"
                className="h-8 text-xs"
                onClick={editingAnchorRef.current ? updateLink : insertLink}
              >
                {editingAnchorRef.current ? "Update" : "Insert"}
              </Button>
            </div>
          </div>
        )}

        {showTableDialog && (
          <div className="p-3 bg-muted/40 border-b border-border/80 flex flex-wrap items-end gap-3 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="space-y-1 w-20">
              <Label className="text-xs font-semibold">Rows</Label>
              <Input
                type="number"
                min={1}
                max={15}
                value={tableRows}
                onChange={(e) => setTableRows(parseInt(e.target.value) || 1)}
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1 w-20">
              <Label className="text-xs font-semibold">Columns</Label>
              <Input
                type="number"
                min={1}
                max={10}
                value={tableCols}
                onChange={(e) => setTableCols(parseInt(e.target.value) || 1)}
                className="h-8 text-xs"
              />
            </div>
            <div className="flex gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => setShowTableDialog(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                className="h-8 text-xs"
                onClick={insertTable}
              >
                Insert Table
              </Button>
            </div>
          </div>
        )}

        {showButtonDialog && (
          <div className="p-3 bg-muted/40 border-b border-border/80 flex flex-wrap items-end gap-3 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="space-y-1 flex-1 min-w-[150px] sm:min-w-[200px]">
              <Label className="text-xs font-semibold text-foreground">Button Text</Label>
              <Input
                type="text"
                value={buttonText}
                onChange={(e) => setButtonText(e.target.value)}
                className="h-8 text-xs"
                placeholder="e.g. Apply Online"
              />
            </div>
            <div className="space-y-1 flex-1 min-w-[180px] sm:min-w-[250px]">
              <Label className="text-xs font-semibold text-foreground">Button Link (URL)</Label>
              <Input
                type="text"
                value={buttonUrl}
                onChange={(e) => setButtonUrl(e.target.value)}
                className="h-8 text-xs"
                placeholder="https://..."
              />
            </div>
            <div className="space-y-1 w-[160px]">
              <Label className="text-xs font-semibold text-foreground">Background Color</Label>
              <div className="flex items-center gap-1.5 h-8">
                <Input
                  type="text"
                  value={buttonColor}
                  onChange={(e) => setButtonColor(e.target.value)}
                  className="h-8 text-xs font-mono flex-1 w-16"
                  placeholder="#f97316"
                />
                <div className="flex gap-1">
                  {[
                    { name: "Orange", value: "#f97316" },
                    { name: "Green", value: "#10b981" },
                    { name: "Blue", value: "#3b82f6" },
                    { name: "Purple", value: "#8b5cf6" },
                    { name: "Red", value: "#ef4444" }
                  ].map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setButtonColor(c.value)}
                      className="h-5 w-5 rounded-full border border-border shadow-xs"
                      style={{ backgroundColor: c.value }}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="flex gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => setShowButtonDialog(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                className="h-8 text-xs"
                onClick={insertButton}
              >
                Insert Button
              </Button>
            </div>
          </div>
        )}

        {showBoxDialog && (
          <div className="p-3 bg-muted/40 border-b border-border/80 flex flex-wrap items-end gap-3 animate-in fade-in slide-in-from-top-2 duration-200 text-foreground">
            <div className="space-y-1 flex-1 min-w-[150px] sm:min-w-[200px]">
              <Label className="text-xs font-semibold text-foreground">Box Title</Label>
              <Input
                type="text"
                value={boxTitle}
                onChange={(e) => setBoxTitle(e.target.value)}
                className="h-8 text-xs"
                placeholder="e.g. ℹ️ Info / Notice"
              />
            </div>
            <div className="space-y-1 flex-1 min-w-[200px] sm:min-w-[250px]">
              <Label className="text-xs font-semibold text-foreground">Box Content</Label>
              <Input
                type="text"
                value={boxContent}
                onChange={(e) => setBoxContent(e.target.value)}
                className="h-8 text-xs"
                placeholder="Enter alert box content details..."
              />
            </div>

            {/* Quick theme selector presets */}
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-foreground block mb-1">Themes</Label>
              <div className="flex gap-1.5 h-8 items-center bg-muted/40 border border-border/60 rounded px-1.5">
                {[
                  { name: "Blue", bg: "#eff6ff", text: "#1e3a8a", border: "#3b82f6" },
                  { name: "Yellow", bg: "#fef9c3", text: "#854d0e", border: "#eab308" },
                  { name: "Green", bg: "#f0fdf4", text: "#166534", border: "#22c55e" },
                  { name: "Red", bg: "#fef2f2", text: "#991b1b", border: "#ef4444" }
                ].map((theme) => (
                  <button
                    key={theme.name}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setBoxBgColor(theme.bg);
                      setBoxTextColor(theme.text);
                      setBoxBorderColor(theme.border);
                    }}
                    className="h-5 w-5 rounded-full border border-border/80 shadow-xs cursor-pointer"
                    style={{ backgroundColor: theme.border }}
                    title={`${theme.name} Theme`}
                  />
                ))}

                {/* Custom Color Theme Wheel */}
                <div className="relative editor-dropdown-container inline-block">
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      const el = document.getElementById("insertBoxThemePickerMenu");
                      if (el) el.classList.toggle("hidden");
                    }}
                    className="h-5 w-5 rounded-full border border-border/80 shadow-xs hover:scale-110 transition-transform cursor-pointer"
                    style={{ background: "conic-gradient(red, yellow, lime, aqua, blue, magenta, red)" }}
                    title="Custom Theme Picker"
                  />
                  <div id="insertBoxThemePickerMenu" className="hidden absolute left-0 mt-1 z-35 bg-popover border border-border rounded-lg p-2 shadow-lg w-52 flex flex-col gap-1">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase px-1 py-0.5">Custom Theme Picker</span>
                    <CustomColorPicker
                      color={customThemeColor}
                      onChange={applyCustomThemeColor}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Individual Custom Colors */}
            <div className="space-y-1 w-[130px]">
              <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                Custom BG
                <div className="relative editor-dropdown-container inline-block">
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      const el = document.getElementById("insertBoxBgPickerMenu");
                      if (el) el.classList.toggle("hidden");
                      document.getElementById("insertBoxTextPickerMenu")?.classList.add("hidden");
                      document.getElementById("insertBoxBorderPickerMenu")?.classList.add("hidden");
                    }}
                    className="h-3.5 w-3.5 rounded-full border border-border/80 shadow-xs hover:scale-110 transition-transform cursor-pointer"
                    style={{ backgroundColor: boxBgColor || "transparent" }}
                    title="Choose BG Color"
                  />
                  <div id="insertBoxBgPickerMenu" className="hidden absolute left-0 mt-1 z-35 bg-popover border border-border rounded-lg p-2 shadow-lg w-52 flex flex-col gap-1">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase px-1 py-0.5">BG Color Picker</span>
                    <CustomColorPicker
                      color={boxBgColor}
                      onChange={(newColor) => setBoxBgColor(newColor)}
                    />
                  </div>
                </div>
              </Label>
              <Input
                type="text"
                value={boxBgColor}
                onChange={(e) => setBoxBgColor(e.target.value)}
                className="h-8 text-xs font-mono"
                placeholder="#eff6ff"
              />
            </div>
            <div className="space-y-1 w-[130px]">
              <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                Custom Text
                <div className="relative editor-dropdown-container inline-block">
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      const el = document.getElementById("insertBoxTextPickerMenu");
                      if (el) el.classList.toggle("hidden");
                      document.getElementById("insertBoxBgPickerMenu")?.classList.add("hidden");
                      document.getElementById("insertBoxBorderPickerMenu")?.classList.add("hidden");
                    }}
                    className="h-3.5 w-3.5 rounded-full border border-border/80 shadow-xs hover:scale-110 transition-transform cursor-pointer"
                    style={{ backgroundColor: boxTextColor || "transparent" }}
                    title="Choose Text Color"
                  />
                  <div id="insertBoxTextPickerMenu" className="hidden absolute left-0 mt-1 z-35 bg-popover border border-border rounded-lg p-2 shadow-lg w-52 flex flex-col gap-1">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase px-1 py-0.5">Text Color Picker</span>
                    <CustomColorPicker
                      color={boxTextColor}
                      onChange={(newColor) => setBoxTextColor(newColor)}
                    />
                  </div>
                </div>
              </Label>
              <Input
                type="text"
                value={boxTextColor}
                onChange={(e) => setBoxTextColor(e.target.value)}
                className="h-8 text-xs font-mono"
                placeholder="#1e3a8a"
              />
            </div>
            <div className="space-y-1 w-[130px]">
              <Label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                Custom Border
                <div className="relative editor-dropdown-container inline-block">
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      const el = document.getElementById("insertBoxBorderPickerMenu");
                      if (el) el.classList.toggle("hidden");
                      document.getElementById("insertBoxBgPickerMenu")?.classList.add("hidden");
                      document.getElementById("insertBoxTextPickerMenu")?.classList.add("hidden");
                    }}
                    className="h-3.5 w-3.5 rounded-full border border-border/80 shadow-xs hover:scale-110 transition-transform cursor-pointer"
                    style={{ backgroundColor: boxBorderColor || "transparent" }}
                    title="Choose Border Color"
                  />
                  <div id="insertBoxBorderPickerMenu" className="hidden absolute left-0 mt-1 z-35 bg-popover border border-border rounded-lg p-2 shadow-lg w-52 flex flex-col gap-1">
                    <span className="text-[9px] font-bold text-muted-foreground uppercase px-1 py-0.5">Border Color Picker</span>
                    <CustomColorPicker
                      color={boxBorderColor}
                      onChange={(newColor) => setBoxBorderColor(newColor)}
                    />
                  </div>
                </div>
              </Label>
              <Input
                type="text"
                value={boxBorderColor}
                onChange={(e) => setBoxBorderColor(e.target.value)}
                className="h-8 text-xs font-mono"
                placeholder="#3b82f6"
              />
            </div>

            <div className="flex gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => setShowBoxDialog(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                className="h-8 text-xs"
                onClick={insertCustomBox}
              >
                Insert Box
              </Button>
            </div>
          </div>
        )}

        {/* Contextual Table Editing Toolbar */}
        {activeTab === "visual" && activeTable && (
          <div className="flex flex-wrap items-center gap-1.5 px-4 py-1.5 bg-emerald-500/5 dark:bg-emerald-500/10 border-b border-border/80 text-xs text-foreground animate-in slide-in-from-top-1 duration-150">
            <span className="font-semibold flex items-center gap-1.5 mr-2 text-emerald-500">
              <Table className="h-3.5 w-3.5" /> Table Editor:
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={addRowAbove}
              className="h-7 text-[11px] px-2 hover:bg-muted text-muted-foreground hover:text-foreground"
              title="Insert Row Above"
            >
              Add Row Above
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={addRowBelow}
              className="h-7 text-[11px] px-2 hover:bg-muted text-muted-foreground hover:text-foreground"
              title="Insert Row Below"
            >
              Add Row Below
            </Button>
            <div className="w-px h-4 bg-border mx-1" />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={addColumnLeft}
              className="h-7 text-[11px] px-2 hover:bg-muted text-muted-foreground hover:text-foreground"
              title="Insert Column Left"
            >
              Add Col Left
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={addColumnRight}
              className="h-7 text-[11px] px-2 hover:bg-muted text-muted-foreground hover:text-foreground"
              title="Insert Column Right"
            >
              Add Col Right
            </Button>
            <div className="w-px h-4 bg-border mx-1" />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={deleteRow}
              className="h-7 text-[11px] px-2 text-red-500 hover:text-red-600 hover:bg-red-500/10"
              title="Delete Row"
            >
              Del Row
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={deleteColumn}
              className="h-7 text-[11px] px-2 text-red-500 hover:text-red-600 hover:bg-red-500/10"
              title="Delete Column"
            >
              Del Col
            </Button>
            <div className="w-px h-4 bg-border mx-1" />

            {/* Header Color Picker */}
            <div className="relative editor-dropdown-container">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  const el = document.getElementById("tableHeaderColorMenu");
                  if (el) el.classList.toggle("hidden");
                }}
                className="h-7 text-[11px] px-2 hover:bg-muted text-muted-foreground hover:text-foreground flex items-center gap-1"
                title="Header Background"
              >
                <span>Header BG</span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </Button>
              <div id="tableHeaderColorMenu" className="hidden absolute left-0 mt-1 z-35 bg-popover border border-border rounded-lg p-2.5 sm:p-3 shadow-lg w-[280px] sm:w-80 flex flex-col gap-2 animate-in fade-in duration-100">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Preset Backgrounds</span>
                <div className="grid grid-cols-6 gap-1.5">
                  {[
                    { name: "Slate", value: "#334155" },
                    { name: "Navy", value: "#1e3a8a" },
                    { name: "Emerald", value: "#064e3b" },
                    { name: "Orange", value: "#7c2d12" },
                    { name: "Crimson", value: "#881337" },
                    { name: "Charcoal", value: "oklch(0.20 0.008 250)" },
                    { name: "Card Dark", value: "oklch(0.1913 0 0)" },
                    { name: "Transparent", value: "transparent" }
                  ].map((c) => (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => {
                        setHeaderColor(c.value);
                        document.getElementById("tableHeaderColorMenu")?.classList.add("hidden");
                      }}
                      className="h-6 w-6 rounded border border-border shadow-sm flex items-center justify-center text-[10px]"
                      style={{ backgroundColor: c.value === "transparent" ? "transparent" : c.value }}
                      title={c.name}
                    >
                      {c.value === "transparent" && (
                        <span className="text-white font-bold text-[10px] select-none">X</span>
                      )}
                    </button>
                  ))}
                </div>
                <div className="pt-2 border-t border-border">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-2">Custom Header BG Picker</span>
                  <CustomColorPicker
                    color={customTableHeaderColor}
                    onChange={(newColor) => {
                      setCustomTableHeaderColor(newColor);
                      setHeaderColor(newColor);
                    }}
                  />
                </div>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={deleteTable}
              className="h-7 text-[11px] px-2 ml-auto text-red-500 hover:text-red-600 hover:bg-red-500/10 flex items-center gap-1 font-bold"
              title="Delete Table"
            >
              <Trash className="h-3 w-3" /> Table
            </Button>
          </div>
        )}

        {/* Contextual Box Editing Toolbar */}
        {activeTab === "visual" && activeBox && (
          <div className="flex flex-wrap items-center gap-1.5 px-4 py-1.5 bg-blue-500/5 dark:bg-blue-500/10 border-b border-border/80 text-xs text-foreground animate-in slide-in-from-top-1 duration-150">
            <span className="font-semibold flex items-center gap-1.5 mr-2 text-blue-500">
              <Square className="h-3.5 w-3.5 text-blue-500" /> Box Styling:
            </span>

            {/* Theme Presets */}
            <span className="text-[10px] text-muted-foreground uppercase font-bold mr-1">Themes:</span>
            <div className="flex items-center gap-1 bg-muted/40 border border-border/60 rounded px-1 py-0.5 mr-2">
              {[
                { name: "Blue", bg: "#eff6ff", text: "#1e3a8a", border: "#3b82f6" },
                { name: "Yellow", bg: "#fef9c3", text: "#854d0e", border: "#eab308" },
                { name: "Green", bg: "#f0fdf4", text: "#166534", border: "#22c55e" },
                { name: "Red", bg: "#fef2f2", text: "#991b1b", border: "#ef4444" }
              ].map((theme) => (
                <button
                  key={theme.name}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => updateBoxTheme(theme.bg, theme.text, theme.border)}
                  className="h-4 w-4 rounded-full border border-border shadow-xs hover:scale-110 transition-transform"
                  style={{ backgroundColor: theme.border }}
                  title={`${theme.name} Theme`}
                />
              ))}

              {/* Custom Theme Color Picker Wheel */}
              <div className="relative editor-dropdown-container inline-block">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    const el = document.getElementById("boxThemePickerMenu");
                    if (el) el.classList.toggle("hidden");
                  }}
                  className="h-4 w-4 rounded-full border border-border shadow-xs hover:scale-110 transition-transform cursor-pointer"
                  style={{ background: "conic-gradient(red, yellow, lime, aqua, blue, magenta, red)" }}
                  title="Custom Theme Picker"
                />
                <div id="boxThemePickerMenu" className="hidden absolute left-0 mt-1 z-35 bg-popover border border-border rounded-lg p-2 shadow-lg w-52 flex flex-col gap-1">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase px-1 py-0.5">Custom Theme Picker</span>
                  <CustomColorPicker
                    color={customThemeColor}
                    onChange={applyCustomThemeColor}
                  />
                </div>
              </div>
            </div>

            {/* Custom Background Color Picker */}
            <div className="relative editor-dropdown-container">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  const menu = document.getElementById("boxBgColorMenu");
                  if (menu) menu.classList.toggle("hidden");
                  document.getElementById("boxTextColorMenu")?.classList.add("hidden");
                  document.getElementById("boxBorderColorMenu")?.classList.add("hidden");
                }}
                className="h-7 text-[11px] px-2 hover:bg-muted text-muted-foreground hover:text-foreground flex items-center gap-1"
                title="Change Box Background"
              >
                <span>BG Color</span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </Button>
              <div id="boxBgColorMenu" className="hidden absolute left-0 mt-1 z-35 bg-popover border border-border rounded-lg p-2.5 shadow-lg w-56 sm:w-64 flex flex-col gap-1.5 animate-in fade-in duration-100">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Presets</span>
                <div className="grid grid-cols-5 gap-1">
                  {[
                    "#eff6ff", "#fef9c3", "#f0fdf4", "#fef2f2", "#fafafa",
                    "#dbeafe", "#fef08a", "#bbf7d0", "#fecaca", "#f5f5f5"
                  ].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setBoxBgColor(c);
                        updateBoxStyle("background-color", c);
                        document.getElementById("boxBgColorMenu")?.classList.add("hidden");
                      }}
                      className="h-5 w-5 rounded border border-border shadow-sm"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                <div className="pt-2 border-t border-border">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-2">Custom BG Picker</span>
                  <CustomColorPicker
                    color={boxBgColor}
                    onChange={(newColor) => {
                      setBoxBgColor(newColor);
                      updateBoxStyle("background-color", newColor);
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Custom Text Color Picker */}
            <div className="relative editor-dropdown-container">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  const menu = document.getElementById("boxTextColorMenu");
                  if (menu) menu.classList.toggle("hidden");
                  document.getElementById("boxBgColorMenu")?.classList.add("hidden");
                  document.getElementById("boxBorderColorMenu")?.classList.add("hidden");
                }}
                className="h-7 text-[11px] px-2 hover:bg-muted text-muted-foreground hover:text-foreground flex items-center gap-1"
                title="Change Box Text Color"
              >
                <span>Text Color</span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </Button>
              <div id="boxTextColorMenu" className="hidden absolute left-0 mt-1 z-35 bg-popover border border-border rounded-lg p-2.5 shadow-lg w-56 sm:w-64 flex flex-col gap-1.5 animate-in fade-in duration-100">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Presets</span>
                <div className="grid grid-cols-5 gap-1">
                  {[
                    "#1e3a8a", "#854d0e", "#166534", "#991b1b", "#171717",
                    "#1d4ed8", "#a16207", "#15803d", "#b91c1c", "#404040"
                  ].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setBoxTextColor(c);
                        updateBoxStyle("color", c);
                        document.getElementById("boxTextColorMenu")?.classList.add("hidden");
                      }}
                      className="h-5 w-5 rounded border border-border shadow-sm"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                <div className="pt-2 border-t border-border">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-2">Custom Text Picker</span>
                  <CustomColorPicker
                    color={boxTextColor}
                    onChange={(newColor) => {
                      setBoxTextColor(newColor);
                      updateBoxStyle("color", newColor);
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Custom Left Border Color Picker */}
            <div className="relative editor-dropdown-container">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  const menu = document.getElementById("boxBorderColorMenu");
                  if (menu) menu.classList.toggle("hidden");
                  document.getElementById("boxBgColorMenu")?.classList.add("hidden");
                  document.getElementById("boxTextColorMenu")?.classList.add("hidden");
                }}
                className="h-7 text-[11px] px-2 hover:bg-muted text-muted-foreground hover:text-foreground flex items-center gap-1"
                title="Change Box Left Border Color"
              >
                <span>Border Color</span>
                <ChevronDown className="h-3 w-3 opacity-60" />
              </Button>
              <div id="boxBorderColorMenu" className="hidden absolute left-0 mt-1 z-35 bg-popover border border-border rounded-lg p-2.5 shadow-lg w-56 sm:w-64 flex flex-col gap-1.5 animate-in fade-in duration-100">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Presets</span>
                <div className="grid grid-cols-5 gap-1">
                  {[
                    "#3b82f6", "#eab308", "#22c55e", "#ef4444", "#a3a3a3",
                    "#2563eb", "#ca8a04", "#16a34a", "#dc2626", "#737373"
                  ].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setBoxBorderColor(c);
                        updateBoxStyle("border-left-color", c);
                        document.getElementById("boxBorderColorMenu")?.classList.add("hidden");
                      }}
                      className="h-5 w-5 rounded border border-border shadow-sm"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                <div className="pt-2 border-t border-border">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-2">Custom Border Picker</span>
                  <CustomColorPicker
                    color={boxBorderColor}
                    onChange={(newColor) => {
                      setBoxBorderColor(newColor);
                      updateBoxStyle("border-left-color", newColor);
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Delete Box Button */}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={deleteBox}
              className="h-7 text-[11px] px-2 ml-auto text-red-500 hover:text-red-600 hover:bg-red-500/10 flex items-center gap-1 font-bold"
              title="Delete Box"
            >
              <Trash className="h-3 w-3" /> Box
            </Button>
          </div>
        )}
      </div>

      {/* Editor Body */}
      <div className="flex-1 relative flex flex-col min-h-0">
        {activeTab === "visual" && (
          <div className="flex-1 overflow-y-auto p-4 focus:outline-none min-h-[300px] relative">
            <div
              ref={editorRef}
              contentEditable
              onInput={handleInput}
              className="min-h-full outline-none prose dark:prose-invert max-w-none text-foreground text-sm leading-relaxed rich-text-editor-content
                         [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:mt-4 [&_h1]:mb-2 [&_h1]:text-foreground
                         [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-foreground
                         [&_h3]:text-lg [&_h3]:font-bold [&_h3]:mt-3 [&_h3]:mb-1.5 [&_h3]:text-foreground
                         [&>p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3
                         [&>blockquote]:border-l-4 [&>blockquote]:border-primary [&>blockquote]:pl-4 [&>blockquote]:italic [&>blockquote]:my-4 [&>blockquote]:text-muted-foreground
                         [&>pre]:bg-muted/50 [&>pre]:p-3 [&>pre]:rounded-lg [&>pre]:font-mono [&>pre]:text-xs [&>pre]:overflow-x-auto [&>pre]:my-4 [&>pre]:border [&>pre]:border-border
                         [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:rounded [&_code]:font-mono [&_code]:text-xs
                         [&_font[size='1']]:text-[10px] [&_font[size='2']]:text-xs [&_font[size='3']]:text-sm [&_font[size='4']]:text-base [&_font[size='5']]:text-lg [&_font[size='6']]:text-xl [&_font[size='7']]:text-2xl
                         [&_table]:border [&_table]:border-border [&_table]:w-full [&_table]:text-sm [&_table]:my-4 [&_table]:border-collapse
                         [&_th]:border [&_th]:border-border [&_th]:p-2 [&_th]:bg-muted/40 [&_th]:text-left [&_th]:font-bold
                         [&_td]:border [&_td]:border-border [&_td]:p-2 hover:prose-a:underline"
              style={{ minHeight: "300px" }}
            />
            {(!value || value === "<p></p>" || value === "") && (
              <div className="absolute top-4 left-4 text-muted-foreground/60 text-sm pointer-events-none select-none">
                {placeholder}
              </div>
            )}

            {/* Image Resizer Overlay */}
            {activeImage && overlayRect && (
              <div
                className="img-resizer-overlay absolute border-2 border-violet-500 z-30 pointer-events-none select-none"
                style={{
                  top: overlayRect.top,
                  left: overlayRect.left,
                  width: overlayRect.width,
                  height: overlayRect.height,
                }}
              >
                {/* Resizing handles */}
                {["nw", "n", "ne", "e", "se", "s", "sw", "w"].map((handle) => (
                  <div
                    key={handle}
                    onMouseDown={(e) => handleResizeStart(e, handle)}
                    className={cn(
                      "absolute h-3 w-3 bg-violet-600 border-2 border-white rounded-xs pointer-events-auto cursor-pointer shadow-md select-none",
                      handle === "nw" && "-top-1.5 -left-1.5 cursor-nwse-resize",
                      handle === "n" && "-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize",
                      handle === "ne" && "-top-1.5 -right-1.5 cursor-nesw-resize",
                      handle === "e" && "top-1/2 -translate-y-1/2 -right-1.5 cursor-ew-resize",
                      handle === "se" && "-bottom-1.5 -right-1.5 cursor-nwse-resize",
                      handle === "s" && "-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize",
                      handle === "sw" && "-bottom-1.5 -left-1.5 cursor-nesw-resize",
                      handle === "w" && "top-1/2 -translate-y-1/2 -left-1.5 cursor-ew-resize"
                    )}
                  />
                ))}

                {/* Size Badge */}
                <div className="img-resizer-size-badge absolute bottom-2 right-2 bg-slate-900/90 text-white text-[10px] font-bold font-mono px-1.5 py-0.5 rounded shadow-sm border border-slate-700/50 backdrop-blur-xs select-none">
                  {Math.round(overlayRect.width)} × {Math.round(overlayRect.height)}
                </div>

                {/* Floating Alignment & Alt Toolbar */}
                <div
                  className="img-resizer-toolbar absolute left-1/2 -translate-x-1/2 -top-12 bg-popover/95 border border-border shadow-xl rounded-lg px-2 py-1.5 flex items-center gap-1.5 z-40 pointer-events-auto backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 duration-150 max-w-sm sm:max-w-md text-foreground"
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-muted"
                    onClick={() => alignImage("left")}
                    title="Align Left"
                  >
                    <AlignLeft className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-muted"
                    onClick={() => alignImage("center")}
                    title="Align Center"
                  >
                    <AlignCenter className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-muted"
                    onClick={() => alignImage("right")}
                    title="Align Right"
                  >
                    <AlignRight className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-muted"
                    onClick={() => alignImage("full")}
                    title="Full Width"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-muted"
                    onClick={() => window.open(activeImage.src, "_blank", "noopener,noreferrer")}
                    title="View Full Size Image"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </Button>
                  
                  <div className="w-px h-5 bg-border mx-1" />

                  {/* Alt Text Input */}
                  <div className="flex items-center gap-1 text-foreground">
                    <Input
                      type="text"
                      value={activeImage.alt || ""}
                      onChange={(e) => updateImageAlt(e.target.value)}
                      placeholder="Alt text"
                      className="h-6 text-[10px] w-24 bg-muted/50 border-border focus:bg-background px-1.5"
                      title="Image SEO alt text"
                    />
                  </div>

                  <div className="w-px h-5 bg-border mx-1" />

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-500/10"
                    onClick={deleteImage}
                    title="Delete Image"
                  >
                    <Trash className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* HTML Editor (Textarea) */}
        {activeTab === "html" && (
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1 min-h-[300px] w-full p-4 font-mono text-xs bg-muted/10 text-foreground border-0 focus:outline-none focus:ring-0 resize-none leading-relaxed"
            placeholder="HTML source code..."
          />
        )}

        {/* Live Preview (Formatted HTML like PostDetailPage.tsx) */}
        {activeTab === "preview" && (
          <div className="flex-1 overflow-y-auto p-6 bg-slate-50 dark:bg-slate-950/40 min-h-[300px]">
            <div className="max-w-4xl mx-auto bg-background rounded-2xl border border-border p-6 shadow-sm">
              <div
                className="article-content prose dark:prose-invert max-w-none text-slate-800 dark:text-slate-200 text-sm leading-relaxed rich-text-editor-content
                           [&_h1]:text-2xl [&_h1]:font-extrabold [&_h1]:mt-6 [&_h1]:mb-3 [&_h1]:text-slate-900 [&_h1]:dark:text-white [&_h1]:pb-1.5 [&_h1]:border-b [&_h1]:border-border
                           [&_h2]:text-xl [&_h2]:font-extrabold [&_h2]:mt-6 [&_h2]:mb-3 [&_h2]:text-slate-900 [&_h2]:dark:text-white [&_h2]:pb-1 [&_h2]:border-b [&_h2]:border-border/60
                           [&_h3]:text-base [&_h3]:font-bold [&_h3]:mt-4 [&_h3]:mb-2 [&_h3]:text-slate-800 [&_h3]:dark:text-slate-100
                           [&>p]:mb-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-4 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-4
                           [&_table]:w-full [&_table]:text-sm [&_table]:my-6 [&_table]:border-collapse [&_table]:border [&_slate-200]:dark:border-slate-800
                           [&_thead]:bg-slate-50 [&_thead]:dark:bg-slate-900/60
                           [&_th]:border [&_th]:border-slate-200 [&_th]:dark:border-slate-800 [&_th]:p-3 [&_th]:text-left [&_th]:font-bold [&_th]:text-slate-700 [&_th]:dark:text-slate-300
                           [&_td]:border [&_td]:border-slate-200 [&_td]:dark:border-slate-800 [&_td]:p-3 [&_td]:text-slate-600 [&_td]:dark:text-slate-400 [&_td]:leading-relaxed
                           [&_tr:nth-child(even)]:bg-slate-50/50 [&_tr:nth-child(even)]:dark:bg-slate-900/10
                           [&_font[size='1']]:text-[10px] [&_font[size='2']]:text-xs [&_font[size='3']]:text-sm [&_font[size='4']]:text-base [&_font[size='5']]:text-lg [&_font[size='6']]:text-xl [&_font[size='7']]:text-2xl
                           [&_a]:text-brand [&_a]:font-bold hover:[&_a]:underline"
                dangerouslySetInnerHTML={{ __html: value || "<p className='text-muted-foreground italic'>No content to preview.</p>" }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Editor Footer (Status bar / stats) */}
      <div className="flex items-center justify-between px-4 py-2 border-t border-border/50 bg-muted/15 text-[11px] text-muted-foreground select-none rounded-b-2xl">
        <div className="flex items-center gap-1.5 font-medium">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          {activeTab === "visual" ? "Visual Editor" : activeTab === "html" ? "HTML Source Editor" : "Live Preview"}
        </div>
        <div className="flex items-center gap-4">
          <span>Words: <strong className="text-foreground font-semibold">{wordCount}</strong></span>
          <span>Characters: <strong className="text-foreground font-semibold">{charCount}</strong></span>
        </div>
      </div>
    </div>
  );
};
