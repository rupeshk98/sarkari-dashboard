"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ShieldCheck, KeyRound, ArrowRight, RefreshCw } from "lucide-react";
import { toast } from "sonner";

const TwoFactorPage = () => {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [isBackup, setIsBackup] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code) {
      toast.error("Please enter the verification code");
      return;
    }

    setLoading(true);
    try {
      if (isBackup) {
        // Verify Backup Code
        await authClient.twoFactor.verifyBackupCode(
          { code: code.trim() },
          {
            onSuccess: () => {
              toast.success("Successfully logged in using backup code!");
              router.push("/");
              router.refresh();
            },
            onError: (ctx) => {
              toast.error(ctx.error.message || "Invalid backup code");
              setLoading(false);
            },
          }
        );
      } else {
        // Verify TOTP Code
        await authClient.twoFactor.verifyTotp(
          { code: code.trim() },
          {
            onSuccess: () => {
              toast.success("Code verified! Welcome back.");
              router.push("/");
              router.refresh();
            },
            onError: (ctx) => {
              toast.error(ctx.error.message || "Invalid verification code");
              setLoading(false);
            },
          }
        );
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred during verification");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-12">
      {/* ── Abstract Background Glows ─────────────────────── */}
      <div className="absolute top-1/4 left-1/2 -z-10 h-[350px] w-[350px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/20 blur-[130px]" />
      <div className="absolute bottom-1/4 left-1/3 -z-10 h-[280px] w-[280px] rounded-full bg-indigo-500/10 blur-[100px]" />

      <div className="w-full max-w-[440px] space-y-6">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2 animate-fade-in">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-primary to-indigo-500 shadow-lg shadow-primary/25 animate-float">
            <ShieldCheck className="h-6 w-6 text-white" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Fast Sarkari Alert
          </h2>
          <p className="text-xs font-semibold text-muted-foreground tracking-wide uppercase">
            Two-Factor Authentication
          </p>
        </div>

        {/* 2FA Card */}
        <Card className="sch-card relative overflow-hidden border-border/50 bg-card/65 backdrop-blur-xl shadow-2xl">
          <CardHeader className="space-y-1 pb-6">
            <CardTitle className="text-xl font-bold text-foreground">
              {isBackup ? "Verify Backup Code" : "Security Verification"}
            </CardTitle>
            <CardDescription className="text-sm font-medium">
              {isBackup
                ? "Enter one of your 8-character backup recovery codes to log in"
                : "Enter the 6-digit code from your authenticator app (Authy, Google Authenticator, etc.)"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleVerify} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="code" className="text-xs font-bold text-foreground/80">
                  {isBackup ? "Backup Recovery Code" : "Verification Code"}
                </Label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                  <Input
                    id="code"
                    type="text"
                    placeholder={isBackup ? "XXXX-XXXX" : "000000"}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="h-11 pl-10 border-border/60 bg-background/50 focus-visible:ring-primary/30 text-center font-mono tracking-widest text-lg"
                    maxLength={isBackup ? 20 : 6}
                    required
                    autoFocus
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
                    Verifying...
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-1.5">
                    Confirm Verification <ArrowRight className="h-4 w-4" />
                  </span>
                )}
              </Button>
            </form>

            <div className="mt-6 text-center text-xs">
              <button
                type="button"
                onClick={() => {
                  setIsBackup(!isBackup);
                  setCode("");
                }}
                className="flex items-center gap-1.5 mx-auto font-bold text-primary hover:text-primary/80 transition-colors underline-offset-4 hover:underline cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                {isBackup ? "Use Authenticator App" : "Use Backup Recovery Code"}
              </button>
            </div>
          </CardContent>

          {/* Bottom decorative bar */}
          <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-primary via-orange-400 to-indigo-500" />
        </Card>
      </div>
    </div>
  );
};

export default TwoFactorPage;
