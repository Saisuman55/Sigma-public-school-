"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, Lock, ShieldAlert } from "lucide-react";
import {
  createBrowserSupabaseClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const unauthorized = searchParams.get("error") === "unauthorized";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(
    unauthorized
      ? "Your account is not listed in the school's admin_users allowlist."
      : ""
  );
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [shake, setShake] = useState(false);

  const configured = isSupabaseConfigured();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError(
        "Supabase environment variables are not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
      );
      setShake(true);
      return;
    }

    setLoading(true);
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      setShake(true);
      return;
    }

    setLoading(false);
    setSuccess(true);
    router.push("/admin/enquiries");
    router.refresh();
  };

  return (
    <div className="min-h-dvh bg-[#D5CDBE] flex flex-col justify-center px-4 py-6 sm:py-10">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-[#B3AA96] bg-[#E4DDD0] p-5 shadow-sm sm:p-8">
        <div className="flex items-center gap-2.5 text-[#102B52]">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#102B52] text-[#D9A441]">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-bold">
              School Website CMS
            </h1>
            <p className="text-xs font-medium text-[#2B384A]">
              Sigma Public School, Khordha
            </p>
          </div>
        </div>

        {!configured && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <p>
              Supabase credentials are not configured yet. Set{" "}
              <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
              in <code className="font-mono">.env.local</code> to enable staff
              sign-in.
            </p>
          </div>
        )}

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-sm font-semibold text-[#102B52]"
            >
              Staff Email
            </label>
            <input
              id="admin-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3.5 py-2.5 text-base text-[#1E2A3A] sm:text-sm"
              placeholder="admin@sigmapublicschool.edu.in"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-sm font-semibold text-[#102B52]"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="admin-password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[48px] rounded-xl border border-[#9E947E] bg-[#E4DDD0] py-2.5 pl-3.5 pr-12 text-base text-[#1E2A3A] sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="sps-btn-icon absolute right-0.5 top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-[#102B52] hover:bg-[#D4CCB9] cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || success}
            aria-busy={loading}
            onAnimationEnd={() => setShake(false)}
            className={`sps-btn-primary inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#102B52] px-5 py-3 text-sm font-bold text-white hover:bg-[#1D4F91] disabled:opacity-60 cursor-pointer ${
              shake ? "animate-button-shake" : ""
            }`}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Signing In...</span>
              </>
            ) : success ? (
              <>
                <CheckCircle2 className="h-4 w-4 animate-success-pop text-emerald-300" aria-hidden="true" />
                <span>Signed In</span>
              </>
            ) : (
              <span>Sign In to CMS</span>
            )}
          </button>
        </form>

        <p className="mt-5 text-xs leading-relaxed text-[#2B384A]">
          Security Note: Staff accounts must be linked in{" "}
          <code className="font-mono">admin_users</code> and complete TOTP
          Multi-Factor Authentication (MFA / AAL2) in Supabase Auth.
        </p>

        <div className="mt-6 border-t border-[#B3AA96] pt-4">
          <Link
            href="/"
            className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-[#102B52] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Public Website</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#D5CDBE]" />}>
      <LoginForm />
    </Suspense>
  );
}
