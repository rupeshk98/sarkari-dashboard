"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthShell } from "@/components/auth/AuthShell";
import {
  Mail,
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
  AlertTriangle,
  KeyRound,
} from "lucide-react";
import { toast } from "sonner";

const LoginPage = () => {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [capsLockActive, setCapsLockActive] = useState(false);
  const [loading, setLoading] = useState(false);

  // Monitor Caps Lock state for better user experience
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.getModifierState("CapsLock")) {
      setCapsLockActive(true);
    } else {
      setCapsLockActive(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();

    if (!cleanEmail || !password) {
      toast.error("Please provide both email address and password.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await authClient.signIn.email({
        email: cleanEmail,
        password,
        rememberMe,
      });

      if (error) {
        toast.error(error.message || "Invalid credentials. Please verify your email and password.");
      } else if ((data as any)?.twoFactorRedirect) {
        toast.info("Two-Factor Authentication is required for this account.");
        router.push("/two-factor");
      } else {
        toast.success("Welcome back! Redirecting to dashboard...");
        router.push("/");
        router.refresh();
      }
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred during authentication.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Welcome Back"
      subtitle="Sign in to your administrative account to manage jobs, notifications, and portal settings"
      currentTab="login"
      badge={{
        text: "Authorized Access Only",
        variant: "default",
      }}
    >
      <form onSubmit={handleLogin} className="space-y-4">
        {/* Email Address */}
        <div className="space-y-1.5">
          <Label htmlFor="email" className="text-xs font-bold text-foreground/90">
            Email Address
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
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-xs font-bold text-foreground/90">
              Password
            </Label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-primary hover:text-primary/80 transition-colors underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative group">
            <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60 transition-colors group-focus-within:text-primary" />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={handleKeyDown}
              onKeyUp={handleKeyDown}
              className="h-11 pl-10.5 pr-11 border-border/70 bg-background/60 backdrop-blur-sm text-sm focus-visible:ring-primary/25 rounded-xl transition-all"
              required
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

          {/* Caps Lock Warning Alert */}
          {capsLockActive && (
            <div className="flex items-center gap-1.5 text-xs text-amber-500 font-medium pt-1 animate-fade-in">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>Caps Lock is currently enabled</span>
            </div>
          )}
        </div>

        {/* Remember Me & 2FA Notice */}
        <div className="flex items-center justify-between pt-1">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-border/80 text-primary focus:ring-primary/25 accent-primary cursor-pointer"
            />
            <span className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">
              Remember this device
            </span>
          </label>

          <span className="text-[11px] font-medium text-muted-foreground/70 flex items-center gap-1">
            <KeyRound className="h-3 w-3 text-primary/70" />
            TOTP 2FA Ready
          </span>
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          disabled={loading}
          className="w-full h-11 rounded-xl text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 mt-4 cursor-pointer transition-colors relative overflow-hidden group"
        >
          {loading ? (
            <span className="flex items-center gap-2 justify-center">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              Verifying Session...
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">
              <span>Sign In to Console</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          )}
        </Button>
      </form>

      {/* Footer Switcher */}
      <div className="mt-6 pt-5 border-t border-border/40 text-center text-xs">
        <span className="text-muted-foreground">New administrator or editor? </span>
        <Link
          href="/signup"
          className="font-bold text-primary hover:text-primary/80 transition-colors underline-offset-4 hover:underline"
        >
          Create Admin Profile
        </Link>
      </div>
    </AuthShell>
  );
};

export default LoginPage;
