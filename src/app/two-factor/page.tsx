"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth/AuthShell";
import { KeyRound, ArrowRight, RefreshCw, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

const TwoFactorPage = () => {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [isBackup, setIsBackup] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim();
    if (!cleanCode) {
      toast.error("Please enter your verification code.");
      return;
    }

    setLoading(true);
    try {
      if (isBackup) {
        await authClient.twoFactor.verifyBackupCode(
          { code: cleanCode },
          {
            onSuccess: () => {
              toast.success("Successfully authenticated with backup recovery code!");
              router.push("/");
              router.refresh();
            },
            onError: (ctx) => {
              toast.error(ctx.error.message || "Invalid backup recovery code.");
              setLoading(false);
            },
          }
        );
      } else {
        await authClient.twoFactor.verifyTotp(
          { code: cleanCode },
          {
            onSuccess: () => {
              toast.success("Two-factor code verified! Welcome back.");
              router.push("/");
              router.refresh();
            },
            onError: (ctx) => {
              toast.error(ctx.error.message || "Invalid authenticator code. Check clock sync or re-enter.");
              setLoading(false);
            },
          }
        );
      }
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred during two-factor verification.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={isBackup ? "Backup Recovery Code" : "Two-Factor Verification"}
      subtitle={
        isBackup
          ? "Enter one of your emergency recovery codes to regain console access"
          : "Enter the 6-digit dynamic code from your authenticator application"
      }
      currentTab="two-factor"
      badge={{
        text: "Two-Factor Authenticator",
        variant: "default",
      }}
    >
      <form onSubmit={handleVerify} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="code" className="text-xs font-bold text-foreground/90">
            {isBackup ? "8-Character Recovery Code" : "6-Digit Authenticator Code"}
          </Label>
          <div className="relative group">
            <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60 transition-colors group-focus-within:text-primary" />
            <Input
              id="code"
              type="text"
              autoComplete="one-time-code"
              placeholder={isBackup ? "XXXX-XXXX" : "000 000"}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="h-12 pl-10.5 border-border/70 bg-background/60 backdrop-blur-sm text-center font-mono tracking-widest text-lg focus-visible:ring-primary/25 rounded-xl transition-all"
              maxLength={isBackup ? 20 : 7}
              required
              autoFocus
            />
          </div>
          <p className="text-[11px] text-muted-foreground text-center pt-1">
            {isBackup
              ? "Each backup code can only be used once."
              : "Codes refresh every 30 seconds on your device."}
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
              Verifying Security Token...
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">
              <span>Verify & Continue</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          )}
        </Button>
      </form>

      {/* Switch Method & Back to Login */}
      <div className="mt-6 pt-5 border-t border-border/40 space-y-3 text-center text-xs">
        <button
          type="button"
          onClick={() => {
            setIsBackup(!isBackup);
            setCode("");
          }}
          className="inline-flex items-center gap-1.5 font-bold text-primary hover:text-primary/80 transition-colors underline-offset-4 hover:underline cursor-pointer"
        >
          <RefreshCw className="h-3 w-3" />
          <span>{isBackup ? "Use Authenticator App (TOTP)" : "Use Backup Recovery Code"}</span>
        </button>

        <div>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors font-medium"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>Return to Sign In</span>
          </Link>
        </div>
      </div>
    </AuthShell>
  );
};

export default TwoFactorPage;
