"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, LogOut, ShieldCheck } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export default function AdminMfaPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [verified, setVerified] = useState(false);
  const [shake, setShake] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrCodeSvg, setQrCodeSvg] = useState<string>("");
  const [secret, setSecret] = useState<string>("");
  const [code, setCode] = useState("");

  useEffect(() => {
    let active = true;
    const initMfa = async () => {
      const supabase = createBrowserSupabaseClient();
      if (!supabase) {
        if (active) {
          setError("Supabase is not configured.");
          setLoading(false);
        }
        return;
      }

      const { data: aalData } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aalData?.currentLevel === "aal2") {
        router.replace("/admin/enquiries");
        return;
      }

      const { data: factorsData, error: listErr } =
        await supabase.auth.mfa.listFactors();

      if (!active) return;

      if (listErr) {
        setError(listErr.message);
        setLoading(false);
        return;
      }

      const verifiedTotp = factorsData?.totp?.find(
        (f) => f.status === "verified"
      );

      if (verifiedTotp) {
        setFactorId(verifiedTotp.id);
        setLoading(false);
        return;
      }

      // Clean up any stale unverified TOTP factors from an interrupted onboarding
      // (`factorsData.totp` only includes verified factors; `all` includes unverified).
      const unverifiedTotp =
        factorsData?.all?.filter(
          (f) => f.factor_type === "totp" && f.status !== "verified"
        ) ?? [];
      for (const stale of unverifiedTotp) {
        await supabase.auth.mfa.unenroll({ factorId: stale.id });
      }

      // Enroll a new TOTP factor for first-time MFA onboarding
      const { data: enrolled, error: enrollErr } =
        await supabase.auth.mfa.enroll({
          factorType: "totp",
          friendlyName: `Sigma CMS (${new Date().toISOString().slice(0, 10)}-${Math.random().toString(36).slice(2, 6)})`,
        });

      if (!active) return;

      if (enrollErr || !enrolled) {
        setError(enrollErr?.message || "Unable to initialize MFA enrollment.");
        setLoading(false);
        return;
      }

      setFactorId(enrolled.id);
      setQrCodeSvg(enrolled.totp.qr_code);
      setSecret(enrolled.totp.secret);
      setLoading(false);
    };

    initMfa();
    return () => {
      active = false;
    };
  }, [router]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!factorId) return;
    setError("");
    setSubmitting(true);

    const supabase = createBrowserSupabaseClient();
    if (!supabase) {
      setError("Supabase is not configured.");
      setSubmitting(false);
      setShake(true);
      return;
    }

    const { error: verifyErr } = await supabase.auth.mfa.challengeAndVerify({
      factorId,
      code: code.replace(/\s+/g, ""),
    });

    if (verifyErr) {
      setError(verifyErr.message);
      setSubmitting(false);
      setShake(true);
      return;
    }

    setSubmitting(false);
    setVerified(true);
    router.replace("/admin/enquiries");
    router.refresh();
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    const supabase = createBrowserSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.replace("/admin/login");
  };

  return (
    <div className="min-h-dvh bg-[#D5CDBE] flex flex-col justify-center px-4 py-6 sm:py-10">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-[#B3AA96] bg-[#FAF8F4] p-5 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5 text-[#102B52]">
            <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#102B52] text-[#D9A441]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-heading text-lg font-bold">
                Two-Factor Verification (MFA)
              </h1>
              <p className="text-xs text-[#2B384A]">
                AAL2 assurance required for CMS access
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            aria-busy={signingOut}
            className="sps-btn inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[#B3AA96] px-3 py-2 text-xs font-semibold text-[#102B52] hover:bg-[#EFECE4] disabled:opacity-60 cursor-pointer"
          >
            {signingOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{signingOut ? "Signing out…" : "Sign out"}</span>
          </button>
        </div>

        {loading ? (
          <div className="mt-8 flex items-center justify-center gap-2 py-8 text-sm text-[#2B384A]">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Checking authenticator status…</span>
          </div>
        ) : (
          <form onSubmit={handleVerify} className="mt-6 space-y-4">
            {qrCodeSvg && (
              <div className="rounded-xl border border-[#DBD5C9] bg-[#EFECE4] p-4 text-center">
                <p className="text-xs font-semibold text-[#102B52]">
                  Scan this QR code in Google Authenticator / Authy:
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrCodeSvg}
                  alt="Authenticator QR Code"
                  width={220}
                  height={220}
                  className="mx-auto mt-3 max-w-[220px] w-full h-auto rounded-lg bg-white p-2"
                />
                {secret && (
                  <p className="mt-2 break-all font-mono text-[11px] text-[#2B384A]">
                    Manual key: {secret}
                  </p>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="mfa-code"
                className="block text-sm font-semibold text-[#102B52]"
              >
                6-Digit Authenticator Code
              </label>
              <input
                id="mfa-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                maxLength={8}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="mt-1.5 w-full min-h-[48px] rounded-xl border border-[#9E947E] bg-white px-3.5 py-2.5 text-base tracking-widest text-[#1E2A3A] sm:text-sm"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || verified || !factorId}
              aria-busy={submitting}
              onAnimationEnd={() => setShake(false)}
              className={`sps-btn-primary inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#102B52] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1D4F91] disabled:opacity-60 cursor-pointer ${
                shake ? "animate-button-shake" : ""
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Verifying…</span>
                </>
              ) : verified ? (
                <>
                  <CheckCircle2 className="h-4 w-4 animate-success-pop text-emerald-300" aria-hidden="true" />
                  <span>Verified</span>
                </>
              ) : (
                <span>Verify &amp; Continue</span>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
