"use client";

import { useState, useRef, useEffect } from "react";
import { Copy, Check } from "lucide-react";

interface CustomColorPickerProps {
  color: string;
  onChange: (color: string) => void;
  onCommit?: () => void;
  onStartChange?: () => void;
}

// Math Conversions
const hsvToRgb = (h: number, s: number, v: number) => {
  s = s / 100;
  v = v / 100;
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0, g = 0, b = 0;
  if (h >= 0 && h < 60) {
    r = c; g = x; b = 0;
  } else if (h >= 60 && h < 120) {
    r = x; g = c; b = 0;
  } else if (h >= 120 && h < 180) {
    r = 0; g = c; b = x;
  } else if (h >= 180 && h < 240) {
    r = 0; g = x; b = c;
  } else if (h >= 240 && h < 300) {
    r = x; g = 0; b = c;
  } else if (h >= 300 && h <= 360) {
    r = c; g = 0; b = x;
  }
  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255)
  };
}

const rgbToHex = (r: number, g: number, b: number) => {
  const toHex = (n: number) => {
    const hex = n.toString(16);
    return hex.length === 1 ? "0" + hex : hex;
  };
  return "#" + toHex(r) + toHex(g) + toHex(b);
}

const hexToHsv = (hex: string) => {
  hex = hex.replace(/^#/, "");
  if (hex.length === 3) {
    hex = hex.split("").map((c) => c + c).join("");
  }
  const r = parseInt(hex.substring(0, 2), 16) / 255;
  const g = parseInt(hex.substring(2, 4), 16) / 255;
  const b = parseInt(hex.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;

  let h = 0;
  const s = max === 0 ? 0 : d / max;
  const v = max;

  if (max !== min) {
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    v: Math.round(v * 100)
  };
}

const rgbToHsl = (r: number, g: number, b: number) => {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100)
  };
}

const rgbToCmyk = (r: number, g: number, b: number) => {
  const rNormal = r / 255;
  const gNormal = g / 255;
  const bNormal = b / 255;

  const k = 1 - Math.max(rNormal, gNormal, bNormal);
  if (k === 1) {
    return { c: 0, m: 0, y: 0, k: 100 };
  }
  const c = (1 - rNormal - k) / (1 - k);
  const m = (1 - gNormal - k) / (1 - k);
  const y = (1 - bNormal - k) / (1 - k);

  return {
    c: Math.round(c * 100),
    m: Math.round(m * 100),
    y: Math.round(y * 100),
    k: Math.round(k * 100)
  };
}

export const CustomColorPicker = ({ color, onChange, onCommit, onStartChange }: CustomColorPickerProps) => {
  const [hue, setHue] = useState(0);
  const [saturation, setSaturation] = useState(100);
  const [value, setValue] = useState(100);
  const [copied, setCopied] = useState(false);

  // Editable input text states & focus tracking
  const [focusedField, setFocusedField] = useState<"hex" | "r" | "g" | "b" | null>(null);
  const [hexText, setHexText] = useState("");
  const [rText, setRText] = useState("");
  const [gText, setGText] = useState("");
  const [bText, setBText] = useState("");

  const canvasRef = useRef<HTMLDivElement>(null);
  const hueRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);

  // Sync color prop from outside only if we are not actively dragging inside
  useEffect(() => {
    if (!isDraggingRef.current && color && color.startsWith("#")) {
      const hsv = hexToHsv(color);
      setHue(hsv.h);
      setSaturation(hsv.s);
      setValue(hsv.v);
    }
  }, [color]);

  // Compute Active Colors
  const rgb = hsvToRgb(hue, saturation, value);
  const hex = rgbToHex(rgb.r, rgb.g, rgb.b);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const cmyk = rgbToCmyk(rgb.r, rgb.g, rgb.b);

  // Solid Hue background for canvas
  const solidHueRgb = hsvToRgb(hue, 100, 100);
  const solidHueHex = rgbToHex(solidHueRgb.r, solidHueRgb.g, solidHueRgb.b);

  // Sync inputs with computed values when color changes (unless focused by user)
  useEffect(() => {
    if (focusedField !== "hex") {
      setHexText(hex);
    }
    if (focusedField !== "r") {
      setRText(rgb.r.toString());
    }
    if (focusedField !== "g") {
      setGText(rgb.g.toString());
    }
    if (focusedField !== "b") {
      setBText(rgb.b.toString());
    }
  }, [hex, rgb.r, rgb.g, rgb.b, focusedField]);

  // Mouse Drag Handlers
  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    if (onStartChange) onStartChange();
    isDraggingRef.current = true;
    const handleMove = (moveEvent: MouseEvent) => {
      moveEvent.preventDefault();
      if (canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        let x = moveEvent.clientX - rect.left;
        let y = moveEvent.clientY - rect.top;

        x = Math.max(0, Math.min(rect.width, x));
        y = Math.max(0, Math.min(rect.height, y));

        const s = Math.round((x / rect.width) * 100);
        const v = Math.round((1 - y / rect.height) * 100);

        setSaturation(s);
        setValue(v);

        const newRgb = hsvToRgb(hue, s, v);
        const newHex = rgbToHex(newRgb.r, newRgb.g, newRgb.b);
        onChange(newHex);
      }
    };

    const handleUp = () => {
      isDraggingRef.current = false;
      if (onCommit) onCommit();
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    handleMove(e.nativeEvent);
  };

  const handleHueMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    if (onStartChange) onStartChange();
    isDraggingRef.current = true;
    const handleMove = (moveEvent: MouseEvent) => {
      moveEvent.preventDefault();
      if (hueRef.current) {
        const rect = hueRef.current.getBoundingClientRect();
        let x = moveEvent.clientX - rect.left;
        x = Math.max(0, Math.min(rect.width, x));

        const h = Math.round((x / rect.width) * 360);
        setHue(h);

        const newRgb = hsvToRgb(h, saturation, value);
        const newHex = rgbToHex(newRgb.r, newRgb.g, newRgb.b);
        onChange(newHex);
      }
    };

    const handleUp = () => {
      isDraggingRef.current = false;
      if (onCommit) onCommit();
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleUp);
    };

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleUp);
    handleMove(e.nativeEvent);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(hex);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  // Input Change & Key Handlers
  const handleHexChange = (val: string) => {
    setHexText(val);

    const normalized = val.startsWith("#") ? val : "#" + val;
    const hexRegex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;
    if (hexRegex.test(normalized)) {
      const hsv = hexToHsv(normalized);
      setHue(hsv.h);
      setSaturation(hsv.s);
      setValue(hsv.v);
      onChange(normalized);
    }
  };

  const handleHexBlur = () => {
    setFocusedField(null);
    setHexText(hex);
  };

  const updateFromRgb = (r: number, g: number, b: number) => {
    const newHex = rgbToHex(r, g, b);
    const hsv = hexToHsv(newHex);
    setHue(hsv.h);
    setSaturation(hsv.s);
    setValue(hsv.v);
    onChange(newHex);
  };

  const handleRgbChange = (field: "r" | "g" | "b", val: string) => {
    const cleaned = val.replace(/[^0-9]/g, "");

    if (field === "r") {
      setRText(cleaned);
      const rNum = parseInt(cleaned, 10);
      if (!isNaN(rNum) && rNum >= 0 && rNum <= 255) {
        updateFromRgb(rNum, rgb.g, rgb.b);
      }
    } else if (field === "g") {
      setGText(cleaned);
      const gNum = parseInt(cleaned, 10);
      if (!isNaN(gNum) && gNum >= 0 && gNum <= 255) {
        updateFromRgb(rgb.r, gNum, rgb.b);
      }
    } else if (field === "b") {
      setBText(cleaned);
      const bNum = parseInt(cleaned, 10);
      if (!isNaN(bNum) && bNum >= 0 && bNum <= 255) {
        updateFromRgb(rgb.r, rgb.g, bNum);
      }
    }
  };

  const handleRgbBlur = (field: "r" | "g" | "b") => {
    setFocusedField(null);
    if (field === "r") setRText(rgb.r.toString());
    if (field === "g") setGText(rgb.g.toString());
    if (field === "b") setBText(rgb.b.toString());
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.currentTarget.blur();
    }
  };

  return (
    <div className="w-full flex flex-col gap-2 p-0.5 text-foreground select-none">
      {/* Saturation Box & Preview Block */}
      <div className="flex gap-2">
        {/* Left Color Preview Block */}
        <div
          className="w-8 h-16 rounded-md shadow-sm border border-border/80"
          style={{ backgroundColor: hex }}
          title="Selected Color"
        />

        {/* Saturation Canvas */}
        <div
          ref={canvasRef}
          onMouseDown={handleCanvasMouseDown}
          className="flex-1 h-16 rounded-md relative overflow-hidden select-none cursor-crosshair border border-border/80"
          style={{ backgroundColor: solidHueHex }}
        >
          {/* White Overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-white to-transparent" />
          {/* Black Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black to-transparent" />

          {/* Canvas Handle cursor dot */}
          <div
            className="absolute h-2.5 w-2.5 rounded-full border-2 border-white shadow-sm -translate-x-1.25 -translate-y-1.25 pointer-events-none"
            style={{
              left: `${saturation}%`,
              top: `${100 - value}%`,
              mixBlendMode: "difference"
            }}
          />
        </div>
      </div>

      {/* Hue Rainbow Slider */}
      <div
        ref={hueRef}
        onMouseDown={handleHueMouseDown}
        className="w-full h-2 rounded-full relative select-none cursor-pointer shadow-inner border border-border/60"
        style={{
          background: "linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)"
        }}
      >
        {/* Hue Handle */}
        <div
          className="absolute h-3 w-3 rounded-full border-2 border-white bg-card shadow-md -translate-x-1.5 -translate-y-[2px] pointer-events-none"
          style={{
            left: `${(hue / 360) * 100}%`
          }}
        />
      </div>

      {/* Consolidated HEX & RGB Row */}
      <div className="flex items-center justify-between gap-1.5 border border-border/80 bg-muted/20 px-2 py-1 rounded-md text-[10px]">
        {/* HEX Input */}
        <div className="flex items-center gap-1">
          <span className="font-bold text-muted-foreground uppercase font-mono tracking-wider text-[9px]">HEX</span>
          <input
            type="text"
            value={hexText}
            onChange={(e) => handleHexChange(e.target.value)}
            onFocus={() => setFocusedField("hex")}
            onBlur={handleHexBlur}
            onKeyDown={handleKeyDown}
            className="w-16 bg-muted/40 text-[10px] font-semibold font-mono border border-border/60 rounded px-1 py-0.5 focus:ring-1 focus:ring-primary/40 focus:border-primary focus:outline-none text-foreground"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="p-1 hover:bg-muted rounded text-muted-foreground hover:text-foreground transition-colors"
            title="Copy Color Hex"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
          </button>
        </div>

        {/* RGB Inputs */}
        <div className="flex items-center gap-0.5 font-mono text-[10px]">
          <span className="font-bold text-muted-foreground uppercase tracking-wider text-[9px] mr-1">RGB</span>
          <input
            type="text"
            value={rText}
            onChange={(e) => handleRgbChange("r", e.target.value)}
            onFocus={() => setFocusedField("r")}
            onBlur={() => handleRgbBlur("r")}
            onKeyDown={handleKeyDown}
            className="w-8 text-center bg-muted/40 border border-border/60 rounded py-0.5 focus:ring-1 focus:ring-primary/40 focus:border-primary focus:outline-none text-foreground font-semibold"
            placeholder="R"
            maxLength={3}
          />
          <span className="text-muted-foreground/60 text-[9px]">,</span>
          <input
            type="text"
            value={gText}
            onChange={(e) => handleRgbChange("g", e.target.value)}
            onFocus={() => setFocusedField("g")}
            onBlur={() => handleRgbBlur("g")}
            onKeyDown={handleKeyDown}
            className="w-8 text-center bg-muted/40 border border-border/60 rounded py-0.5 focus:ring-1 focus:ring-primary/40 focus:border-primary focus:outline-none text-foreground font-semibold"
            placeholder="G"
            maxLength={3}
          />
          <span className="text-muted-foreground/60 text-[9px]">,</span>
          <input
            type="text"
            value={bText}
            onChange={(e) => handleRgbChange("b", e.target.value)}
            onFocus={() => setFocusedField("b")}
            onBlur={() => handleRgbBlur("b")}
            onKeyDown={handleKeyDown}
            className="w-8 text-center bg-muted/40 border border-border/60 rounded py-0.5 focus:ring-1 focus:ring-primary/40 focus:border-primary focus:outline-none text-foreground font-semibold"
            placeholder="B"
            maxLength={3}
          />
        </div>
      </div>
    </div>
  );
}
