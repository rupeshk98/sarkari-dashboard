"use client";

import { useState, useEffect, useMemo } from "react";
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
  User,
  ArrowRight,
  ShieldAlert,
  Loader2,
  Eye,
  EyeOff,
  Check,
  X,
  Crown,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const SignupPage = () => {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [registrationEnabled, setRegistrationEnabled] = useState<boolean | null>(null);
  const [isInitialSetup, setIsInitialSetup] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);

  useEffect(() => {
    const checkRegistrationStatus = async () => {
      try {
        const res = await fetch("/api/public/registration-status");
        if (res.ok) {
          const data = await res.json();
          setRegistrationEnabled(data.enabled ?? true);
          setIsInitialSetup(Boolean(data.isInitialSetup));
        } else {
          setRegistrationEnabled(true);
        }
      } catch (_err) {
        setRegistrationEnabled(true);
      } finally {
        setCheckingStatus(false);
      }
    };
    checkRegistrationStatus();
  }, []);

  // Password Strength Criteria Calculation
  const passwordCriteria = useMemo(() => {
    return {
      hasMinLength: password.length >= 8,
      hasUpperAndLower: /[a-z]/.test(password) && /[A-Z]/.test(password),
      hasNumber: /\d/.test(password),
      hasSpecialChar: /[^A-Za-z0-9]/.test(password),
    };
  }, [password]);

  const strengthScore = useMemo(() => {
    let score = 0;
    if (passwordCriteria.hasMinLength) score++;
    if (passwordCriteria.hasUpperAndLower) score++;
    if (passwordCriteria.hasNumber) score++;
    if (passwordCriteria.hasSpecialChar) score++;
    return score;
  }, [passwordCriteria]);

  const strengthLabel = useMemo(() => {
    if (!password) return { label: "", color: "" };
    if (strengthScore <= 1) return { label: "Weak", color: "text-rose-500" };
    if (strengthScore === 2) return { label: "Moderate", color: "text-amber-500" };
    if (strengthScore === 3) return { label: "Good", color: "text-blue-500" };
    return { label: "Rock-solid Security", color: "text-emerald-500" };
  }, [strengthScore, password]);

  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    if (registrationEnabled === false && !isInitialSetup) {
      toast.error("Registration is currently disabled by administrator.");
      return;
    }

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      toast.error("Please fill in all required fields.");
      return;
    }

    if (password.length < 8) {
      toast.error("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    if (!agreedTerms) {
      toast.error("Please confirm compliance with portal administrator policies.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        toast.error(error.message || "Failed to create administrator account.");
      } else {
        toast.success(
          isInitialSetup
            ? "Root Super-Admin profile created! Welcome aboard."
            : "Administrator profile created successfully!"
        );
        router.push("/");
        router.refresh();
      }
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred during profile registration.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={isInitialSetup ? "Root Master Account" : "Create Admin Profile"}
      subtitle={
        isInitialSetup
          ? "Initialize the primary root super-administrator profile for Fast Sarkari Alert"
          : "Register an authorized editorial profile to manage government alerts and updates"
      }
      currentTab="signup"
      badge={
        isInitialSetup
          ? { text: "Root Setup: Master Admin", variant: "gold" }
          : { text: "Admin Console Gateway", variant: "default" }
      }
    >
      {checkingStatus ? (
        <div className="flex flex-col items-center justify-center py-12 space-y-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-xs text-muted-foreground font-medium">Verifying registration policy...</p>
        </div>
      ) : registrationEnabled === false && !isInitialSetup ? (
        /* Disabled Registration State */
        <div className="space-y-6 animate-fade-in">
          <div className="flex items-start gap-4 rounded-2xl border border-destructive/30 bg-destructive/10 p-5 text-destructive dark:text-red-400">
            <ShieldAlert className="h-6 w-6 shrink-0 mt-0.5" />
            <div className="space-y-1.5 text-xs">
              <h3 className="font-bold text-sm text-foreground">Self-Registration Restricted</h3>
              <p className="leading-relaxed text-muted-foreground">
                Public administrative signup has been restricted by system policy. Only pre-authorized members or invitations can be provisioned.
              </p>
              <p className="text-muted-foreground pt-1">
                Please contact the lead administrator if you require console access.
              </p>
            </div>
          </div>

          <Button
            type="button"
            onClick={() => router.push("/login")}
            className="w-full h-11 rounded-xl text-sm font-medium bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer transition-colors"
          >
            Return to Sign In
          </Button>
        </div>
      ) : (
        /* Active Registration Form */
        <form onSubmit={handleSignup} className="space-y-4">
          {isInitialSetup && (
            <div className="flex items-center gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
              <Crown className="h-4 w-4 shrink-0 text-amber-500" />
              <span>
                <strong>System Notice:</strong> No administrators detected. This account will automatically receive Super-Admin root privileges.
              </span>
            </div>
          )}

          {/* Full Name */}
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-xs font-bold text-foreground/90">
              Full Name
            </Label>
            <div className="relative group">
              <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60 transition-colors group-focus-within:text-primary" />
              <Input
                id="name"
                type="text"
                autoComplete="name"
                autoFocus
                placeholder="Rupesh Kumar"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-11 pl-10.5 border-border/70 bg-background/60 backdrop-blur-sm text-sm focus-visible:ring-primary/25 rounded-xl transition-all"
                required
              />
            </div>
          </div>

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
              {password && (
                <span className={cn("text-[11px] font-bold transition-colors", strengthLabel.color)}>
                  {strengthLabel.label}
                </span>
              )}
            </div>
            <div className="relative group">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60 transition-colors group-focus-within:text-primary" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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

            {/* Password Strength Progress Bar */}
            {password.length > 0 && (
              <div className="space-y-2 pt-1 animate-fade-in">
                <div className="grid grid-cols-4 gap-1.5 h-1.5 w-full">
                  <div
                    className={cn(
                      "rounded-full transition-all duration-300",
                      strengthScore >= 1
                        ? strengthScore === 1
                          ? "bg-rose-500"
                          : strengthScore === 2
                          ? "bg-amber-500"
                          : strengthScore === 3
                          ? "bg-blue-500"
                          : "bg-emerald-500"
                        : "bg-muted"
                    )}
                  />
                  <div
                    className={cn(
                      "rounded-full transition-all duration-300",
                      strengthScore >= 2
                        ? strengthScore === 2
                          ? "bg-amber-500"
                          : strengthScore === 3
                          ? "bg-blue-500"
                          : "bg-emerald-500"
                        : "bg-muted"
                    )}
                  />
                  <div
                    className={cn(
                      "rounded-full transition-all duration-300",
                      strengthScore >= 3
                        ? strengthScore === 3
                          ? "bg-blue-500"
                          : "bg-emerald-500"
                        : "bg-muted"
                    )}
                  />
                  <div
                    className={cn(
                      "rounded-full transition-all duration-300",
                      strengthScore >= 4 ? "bg-emerald-500" : "bg-muted"
                    )}
                  />
                </div>

                {/* Password Criteria Checklist */}
                <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] text-muted-foreground pt-0.5">
                  <div className="flex items-center gap-1.5">
                    {passwordCriteria.hasMinLength ? (
                      <Check className="h-3 w-3 text-emerald-500 shrink-0" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40 shrink-0" />
                    )}
                    <span className={cn(passwordCriteria.hasMinLength && "text-foreground font-medium")}>
                      8+ characters
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {passwordCriteria.hasUpperAndLower ? (
                      <Check className="h-3 w-3 text-emerald-500 shrink-0" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40 shrink-0" />
                    )}
                    <span className={cn(passwordCriteria.hasUpperAndLower && "text-foreground font-medium")}>
                      Upper & lowercase
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {passwordCriteria.hasNumber ? (
                      <Check className="h-3 w-3 text-emerald-500 shrink-0" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40 shrink-0" />
                    )}
                    <span className={cn(passwordCriteria.hasNumber && "text-foreground font-medium")}>
                      At least 1 number
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {passwordCriteria.hasSpecialChar ? (
                      <Check className="h-3 w-3 text-emerald-500 shrink-0" />
                    ) : (
                      <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/40 shrink-0" />
                    )}
                    <span className={cn(passwordCriteria.hasSpecialChar && "text-foreground font-medium")}>
                      Special symbol
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="confirmPassword" className="text-xs font-bold text-foreground/90">
                Confirm Password
              </Label>
              {passwordsMatch && (
                <span className="text-[11px] font-bold text-emerald-500 flex items-center gap-1">
                  <Check className="h-3 w-3" /> Passwords match
                </span>
              )}
              {passwordsMismatch && (
                <span className="text-[11px] font-bold text-rose-500 flex items-center gap-1">
                  <X className="h-3 w-3" /> Does not match
                </span>
              )}
            </div>
            <div className="relative group">
              <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60 transition-colors group-focus-within:text-primary" />
              <Input
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="••••••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={cn(
                  "h-11 pl-10.5 pr-11 border-border/70 bg-background/60 backdrop-blur-sm text-sm rounded-xl transition-all",
                  passwordsMatch && "border-emerald-500/60 focus-visible:ring-emerald-500/25",
                  passwordsMismatch && "border-rose-500/60 focus-visible:ring-rose-500/25"
                )}
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/70 hover:text-foreground transition-colors cursor-pointer"
                aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Compliance Agreement Checkbox */}
          <div className="pt-1">
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={agreedTerms}
                onChange={(e) => setAgreedTerms(e.target.checked)}
                className="h-4 w-4 rounded border-border/80 text-primary focus:ring-primary/25 accent-primary cursor-pointer mt-0.5"
                required
              />
              <span className="text-xs text-muted-foreground leading-normal">
                I agree to the portal administrative guidelines, confidentiality, and data integrity security policies.
              </span>
            </label>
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
                Provisioning Admin Account...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <span>{isInitialSetup ? "Create Master Admin Profile" : "Register Admin Profile"}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            )}
          </Button>
        </form>
      )}

      {/* Footer Switcher */}
      <div className="mt-6 pt-5 border-t border-border/40 text-center text-xs">
        <span className="text-muted-foreground">Already have an admin profile? </span>
        <Link
          href="/login"
          className="font-bold text-primary hover:text-primary/80 transition-colors underline-offset-4 hover:underline"
        >
          Sign In
        </Link>
      </div>
    </AuthShell>
  );
};

export default SignupPage;
