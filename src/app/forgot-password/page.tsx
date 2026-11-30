"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth/AuthShell";
import {
  Mail,
  Lock,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  CheckCircle2,
  KeyRound,
  RefreshCw,
  Pencil,
} from "lucide-react";
import { toast } from "sonner";

const ForgotPasswordPage = () => {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "otp" | "success">("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Countdown timer for resend OTP
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Step 1: Send OTP to email
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      toast.error("Please enter your registered email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send-otp",
          email: email.trim().toLowerCase(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to send verification code.");
      }

      toast.success(data.message || "A 6-digit verification code has been sent to your email!");
      setStep("otp");
      setResendCooldown(60);
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP handler
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || loading) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send-otp",
          email: email.trim().toLowerCase(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to resend verification code.");
      }

      toast.success("New 6-digit verification code sent to your email!");
      setResendCooldown(60);
    } catch (err: any) {
      toast.error(err.message || "Failed to resend code.");
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Verify OTP and set new password
  const handleVerifyAndReset = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanOtp = otp.trim();
    if (!cleanOtp || cleanOtp.length !== 6) {
      toast.error("Please enter the complete 6-digit verification code.");
      return;
    }

    if (!newPassword || newPassword.length < 8) {
      toast.error("Password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match. Please re-check.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify-reset",
          email: email.trim().toLowerCase(),
          otp: cleanOtp,
          newPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to reset password.");
      }

      setStep("success");
      toast.success(data.message || "Password has been successfully updated!");

      setTimeout(() => {
        router.push("/login");
      }, 2500);
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={
        step === "email"
          ? "Account Recovery"
          : step === "otp"
          ? "Enter Security OTP"
          : "Password Reset Complete"
      }
      subtitle={
        step === "email"
          ? "Enter your registered email address to receive a 6-digit verification code"
          : step === "otp"
          ? `Enter the 6-digit code dispatched to ${email}`
          : "Your account credentials have been successfully updated"
      }
      currentTab="forgot-password"
      badge={{
        text: "Account Security",
        variant: "default",
      }}
    >
      {/* ── STEP 1: EMAIL INPUT ─────────────────────────── */}
      {step === "email" && (
        <form onSubmit={handleSendOtp} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-xs font-bold text-foreground/90">
              Registered Email Address
            </Label>
            <div className="relative group">
              <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60 transition-colors group-focus-within:text-primary" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                autoFocus
                placeholder="fastsarkarialert@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 pl-10.5 border-border/70 bg-background/60 backdrop-blur-sm text-sm focus-visible:ring-primary/25 rounded-xl transition-all"
                required
              />
            </div>
            <p className="text-[11px] text-muted-foreground pt-0.5">
              We will send an encrypted one-time verification code (valid for 10 minutes).
            </p>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 mt-4 cursor-pointer transition-colors relative overflow-hidden group"
          >
            {loading ? (
              <span className="flex items-center gap-2 justify-center">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Dispatching Verification Code...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <span>Send Verification OTP</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            )}
          </Button>
        </form>
      )}

      {/* ── STEP 2: OTP & NEW PASSWORD ───────────────────── */}
      {step === "otp" && (
        <form onSubmit={handleVerifyAndReset} className="space-y-4">
          {/* Email Chip with Edit button */}
          <div className="flex items-center justify-between rounded-xl bg-primary/10 border border-primary/20 px-3.5 py-2 text-xs">
            <div className="flex items-center gap-1.5 overflow-hidden">
              <Mail className="h-3.5 w-3.5 text-primary shrink-0" />
              <span className="truncate font-medium text-foreground">{email}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setOtp("");
              }}
              className="text-primary hover:underline flex items-center gap-1 text-[11px] font-bold cursor-pointer ml-2 shrink-0"
            >
              <Pencil className="h-3 w-3" /> Change
            </button>
          </div>

          {/* 6-Digit OTP Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="otp" className="text-xs font-bold text-foreground/90">
                6-Digit OTP Code
              </Label>
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resendCooldown > 0 || loading}
                className="text-[11px] font-semibold text-primary hover:underline disabled:opacity-50 disabled:no-underline cursor-pointer flex items-center gap-1"
              >
                <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
                {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend OTP"}
              </button>
            </div>
            <div className="relative group">
              <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60 transition-colors group-focus-within:text-primary" />
              <Input
                id="otp"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={6}
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ""))}
                className="h-11 pl-10.5 font-mono text-center tracking-[6px] font-bold text-base border-border/70 bg-background/60 backdrop-blur-sm focus-visible:ring-primary/25 rounded-xl transition-all"
                required
                autoFocus
              />
            </div>
          </div>

          {/* New Password */}
          <div className="space-y-1.5 pt-1">
            <Label htmlFor="newPassword" className="text-xs font-bold text-foreground/90">
              New Password
            </Label>
            <div className="relative group">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60 transition-colors group-focus-within:text-primary" />
              <Input
                id="newPassword"
                type={showPassword ? "text" : "password"}
                placeholder="Minimum 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="h-11 pl-10.5 pr-11 border-border/70 bg-background/60 backdrop-blur-sm text-sm focus-visible:ring-primary/25 rounded-xl transition-all"
                required
                minLength={8}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/70 hover:text-foreground transition-colors cursor-pointer"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword" className="text-xs font-bold text-foreground/90">
              Confirm New Password
            </Label>
            <div className="relative group">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60 transition-colors group-focus-within:text-primary" />
              <Input
                id="confirmPassword"
                type={showPassword ? "text" : "password"}
                placeholder="Re-enter your new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-11 pl-10.5 border-border/70 bg-background/60 backdrop-blur-sm text-sm focus-visible:ring-primary/25 rounded-xl transition-all"
                required
                minLength={8}
              />
            </div>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-xl text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 mt-4 cursor-pointer transition-colors relative overflow-hidden group"
          >
            {loading ? (
              <span className="flex items-center gap-2 justify-center">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Verifying & Updating...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <span>Update Password</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            )}
          </Button>
        </form>
      )}

      {/* ── STEP 3: SUCCESS ─────────────────────────────── */}
      {step === "success" && (
        <div className="space-y-5 py-4 text-center animate-fade-in">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-foreground">Password Reset Successfully!</h3>
            <p className="text-xs text-muted-foreground">
              Your account has been secured with your new credentials. Redirecting to login...
            </p>
          </div>
          <Button
            onClick={() => router.push("/login")}
            className="w-full h-11 rounded-xl text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer transition-colors"
          >
            <span>Proceed to Sign In</span>
            <ArrowRight className="h-4 w-4 ml-1.5" />
          </Button>
        </div>
      )}

      {/* Back to Sign In Link */}
      <div className="mt-6 pt-5 border-t border-border/40 text-center text-xs">
        <Link
          href="/login"
          className="font-bold text-muted-foreground hover:text-primary transition-colors inline-flex items-center justify-center gap-1.5"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Return to Sign In</span>
        </Link>
      </div>
    </AuthShell>
  );
};

export default ForgotPasswordPage;
