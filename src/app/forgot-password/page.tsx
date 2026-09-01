"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Mail, Lock, ArrowRight, ArrowLeft, ShieldCheck, Eye, EyeOff, CheckCircle2, KeyRound, RefreshCw, Pencil } from "lucide-react";
import { toast } from "sonner";

export default function ForgotPasswordPage() {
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
      setResendCooldown(60); // 60s cooldown for resend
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
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-12">
      {/* ── Background Glows ─────────────────────── */}
      <div className="absolute top-1/4 left-1/2 -z-10 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/20 blur-[130px]" />
      <div className="absolute bottom-1/4 left-1/3 -z-10 h-[300px] w-[300px] rounded-full bg-indigo-500/10 blur-[100px]" />

      <div className="w-full max-w-[440px] space-y-6">
        {/* Logo/Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2 animate-fade-in">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-primary to-amber-500 shadow-lg shadow-primary/25 animate-float">
            <ShieldCheck className="h-6 w-6 text-white" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Account Recovery
          </h2>
          <p className="text-xs font-semibold text-muted-foreground tracking-wide uppercase">
            Fast Sarkari Alert Admin Portal
          </p>
        </div>

        {/* Forgot Password Card */}
        <Card className="sch-card relative overflow-hidden border-border/50 bg-card/65 backdrop-blur-xl shadow-2xl">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl font-bold text-foreground">
              {step === "email" && "Reset Your Password"}
              {step === "otp" && "Enter Verification Code"}
              {step === "success" && "Password Updated"}
            </CardTitle>
            <CardDescription className="text-sm font-medium">
              {step === "email" && "Enter your registered email address to receive a 6-digit OTP code."}
              {step === "otp" && (
                <span>
                  Verification code sent to <strong className="text-foreground">{email}</strong>
                </span>
              )}
              {step === "success" && "Your password has been changed. Redirecting to login..."}
            </CardDescription>
          </CardHeader>

          <CardContent>
            {/* ── STEP 1: EMAIL INPUT ─────────────────────────── */}
            {step === "email" && (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-xs font-bold text-foreground/80">
                    Registered Email Address
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="admin@fastsarkarialert.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-10 pl-10 border-border/60 bg-background/50 focus-visible:ring-primary/30"
                      required
                      autoFocus
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    We will send a 6-digit security code (OTP) to this email address.
                  </p>
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="btn-primary-glow w-full h-11 rounded-xl text-sm font-bold shadow-lg shadow-primary/20 mt-6 cursor-pointer"
                >
                  {loading ? (
                    <span className="flex items-center gap-2 justify-center">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Sending OTP...
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-1.5">
                      Send Verification Code <ArrowRight className="h-4 w-4" />
                    </span>
                  )}
                </Button>
              </form>
            )}

            {/* ── STEP 2: OTP & NEW PASSWORD ───────────────────── */}
            {step === "otp" && (
              <form onSubmit={handleVerifyAndReset} className="space-y-4">
                {/* Email Chip with Edit button */}
                <div className="flex items-center justify-between rounded-lg bg-primary/10 border border-primary/20 px-3 py-2 text-xs">
                  <div className="flex items-center gap-1.5 overflow-hidden">
                    <Mail className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span className="truncate font-medium text-foreground">{email}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setStep("email"); setOtp(""); }}
                    className="text-primary hover:underline flex items-center gap-1 text-[11px] font-bold cursor-pointer ml-2 shrink-0"
                  >
                    <Pencil className="h-3 w-3" /> Change
                  </button>
                </div>

                {/* 6-Digit OTP Input */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="otp" className="text-xs font-bold text-foreground/80">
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
                  <div className="relative">
                    <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                    <Input
                      id="otp"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      placeholder="Enter 6-digit OTP"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ""))}
                      className="h-11 pl-10 tracking-[6px] font-mono text-center font-bold text-base border-border/60 bg-background/50 focus-visible:ring-primary/30"
                      required
                      autoFocus
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Code is valid for 10 minutes.
                  </p>
                </div>

                {/* New Password */}
                <div className="space-y-2 pt-1">
                  <Label htmlFor="newPassword" className="text-xs font-bold text-foreground/80">
                    New Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                    <Input
                      id="newPassword"
                      type={showPassword ? "text" : "password"}
                      placeholder="Minimum 8 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="h-10 pl-10 pr-10 border-border/60 bg-background/50 focus-visible:ring-primary/30"
                      required
                      minLength={8}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="text-xs font-bold text-foreground/80">
                    Confirm New Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                    <Input
                      id="confirmPassword"
                      type={showPassword ? "text" : "password"}
                      placeholder="Re-enter your new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="h-10 pl-10 border-border/60 bg-background/50 focus-visible:ring-primary/30"
                      required
                      minLength={8}
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="btn-primary-glow w-full h-11 rounded-xl text-sm font-bold shadow-lg shadow-primary/20 mt-6 cursor-pointer"
                >
                  {loading ? (
                    <span className="flex items-center gap-2 justify-center">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      Verifying & Resetting...
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-1.5">
                      Verify OTP & Reset Password <ArrowRight className="h-4 w-4" />
                    </span>
                  )}
                </Button>
              </form>
            )}

            {/* ── STEP 3: SUCCESS ─────────────────────────────── */}
            {step === "success" && (
              <div className="space-y-5 py-4 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-500 animate-bounce">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-foreground">Password Reset Successfully!</h3>
                  <p className="text-xs text-muted-foreground">
                    Your account has been secured with your new password. Redirecting to sign in...
                  </p>
                </div>
                <Button
                  onClick={() => router.push("/login")}
                  className="btn-primary-glow w-full h-11 rounded-xl font-bold cursor-pointer"
                >
                  Go to Sign In <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>
              </div>
            )}

            {/* Back to Sign In Link */}
            <div className="mt-6 text-center text-xs">
              <Link
                href="/login"
                className="font-bold text-muted-foreground hover:text-primary transition-colors flex items-center justify-center gap-1.5"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
              </Link>
            </div>
          </CardContent>

          {/* Bottom decorative bar */}
          <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-primary via-orange-400 to-indigo-500" />
        </Card>
      </div>
    </div>
  );
}
