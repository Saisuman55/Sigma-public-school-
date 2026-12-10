"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MailCheck,
  MessageCircle,
  Phone,
  RotateCcw,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ALLOWED_CLASSES,
  type AllowedClass,
  type CallbackMethod,
} from "@/lib/types";

const TURNSTILE_SITE_KEY =
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";
const DRAFT_STORAGE_KEY = "sps:admission-enquiry-draft";
const CALLBACK_METHODS: CallbackMethod[] = ["Phone", "WhatsApp", "Email"];

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: "light" | "dark" | "auto";
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

interface FormErrors {
  parentName?: string;
  mobile?: string;
  email?: string;
  studentName?: string;
  interestedClass?: string;
  dpdpConsent?: string;
}

export function AdmissionEnquiryForm({
  telHref,
  whatsappUrl,
}: {
  telHref?: string;
  whatsappUrl?: string;
} = {}) {
  const [parentName, setParentName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [studentName, setStudentName] = useState("");
  const [interestedClass, setInterestedClass] = useState<AllowedClass | "">("");
  const [callbackMethod, setCallbackMethod] = useState<CallbackMethod>("Phone");
  const [callbackTime, setCallbackTime] = useState(
    "Morning (9:00 AM – 12:00 PM)"
  );
  const [message, setMessage] = useState("");
  const [dpdpConsent, setDpdpConsent] = useState(false);
  const [honeypot, setHoneypot] = useState("");

  const [utmParams, setUtmParams] = useState({
    utm_source: "",
    utm_medium: "",
    utm_campaign: "",
    utm_content: "",
    landing_page: "",
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [buttonErrorShake, setButtonErrorShake] = useState(false);
  const [isLaunchingPlane, setIsLaunchingPlane] = useState(false);
  const [isClickAnimating, setIsClickAnimating] = useState(false);
  const clickAnimTimerRef = useRef<number | null>(null);
  const shakeTimerRef = useRef<number | null>(null);
  const planeTimerRef = useRef<number | null>(null);
  const confirmationRef = useRef<HTMLDivElement>(null);
  const [serverError, setServerError] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [copiedRef, setCopiedRef] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const idempotencyKeyRef = useRef<string>("");
  const hasRestoredDraftRef = useRef(false);
  const turnstileContainerRef = useRef<HTMLDivElement>(null);
  const turnstileWidgetIdRef = useRef<string | undefined>(undefined);

  const parentRef = useRef<HTMLInputElement>(null);
  const mobileRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const studentRef = useRef<HTMLInputElement>(null);
  const classRef = useRef<HTMLSelectElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    setUtmParams({
      utm_source: params.get("utm_source") || "",
      utm_medium: params.get("utm_medium") || "",
      utm_campaign: params.get("utm_campaign") || "",
      utm_content: params.get("utm_content") || "",
      landing_page: window.location.pathname,
    });

    try {
      const rawDraft = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (rawDraft) {
        const draft = JSON.parse(rawDraft) as Record<string, unknown>;
        if (draft && typeof draft === "object") {
          if (typeof draft.parentName === "string") setParentName(draft.parentName);
          if (typeof draft.mobile === "string") setMobile(draft.mobile);
          if (typeof draft.email === "string") setEmail(draft.email);
          if (typeof draft.studentName === "string") setStudentName(draft.studentName);
          if (
            typeof draft.interestedClass === "string" &&
            (draft.interestedClass === "" ||
              ALLOWED_CLASSES.includes(draft.interestedClass as AllowedClass))
          ) {
            setInterestedClass(draft.interestedClass as AllowedClass | "");
          }
          if (
            typeof draft.callbackMethod === "string" &&
            CALLBACK_METHODS.includes(draft.callbackMethod as CallbackMethod)
          ) {
            setCallbackMethod(draft.callbackMethod as CallbackMethod);
          }
          if (typeof draft.callbackTime === "string") {
            setCallbackTime(draft.callbackTime);
          }
          if (typeof draft.message === "string") setMessage(draft.message);
        }
      }
    } catch {
      // Ignore unavailable or malformed sessionStorage
    }

    const classParam = params.get("class");
    if (classParam && ALLOWED_CLASSES.includes(classParam as AllowedClass)) {
      setInterestedClass(classParam as AllowedClass);
    }

    hasRestoredDraftRef.current = true;
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!hasRestoredDraftRef.current || referenceNumber) return;
    try {
      sessionStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({
          parentName,
          mobile,
          email,
          studentName,
          interestedClass,
          callbackMethod,
          callbackTime,
          message,
        })
      );
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, [
    parentName,
    mobile,
    email,
    studentName,
    interestedClass,
    callbackMethod,
    callbackTime,
    message,
    referenceNumber,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onSelectClass = (event: Event) => {
      const detail = (event as CustomEvent<unknown>).detail;
      let candidate = "";
      if (typeof detail === "string") {
        candidate = detail;
      } else if (detail && typeof detail === "object") {
        const obj = detail as Record<string, unknown>;
        const raw =
          obj.className ?? obj.interestedClass ?? obj.class ?? obj.value;
        if (typeof raw === "string") {
          candidate = raw;
        }
      }
      if (ALLOWED_CLASSES.includes(candidate as AllowedClass)) {
        setInterestedClass(candidate as AllowedClass);
        setErrors((prev) =>
          prev.interestedClass ? { ...prev, interestedClass: undefined } : prev
        );
      }
    };
    window.addEventListener("sps:select-class", onSelectClass);
    return () => window.removeEventListener("sps:select-class", onSelectClass);
  }, []);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY || typeof window === "undefined") return;
    let cancelled = false;

    const renderWidget = () => {
      if (
        cancelled ||
        !turnstileContainerRef.current ||
        !window.turnstile ||
        turnstileWidgetIdRef.current
      ) {
        return;
      }
      turnstileWidgetIdRef.current = window.turnstile.render(
        turnstileContainerRef.current,
        {
          sitekey: TURNSTILE_SITE_KEY,
          theme: "light",
          callback: (token: string) => {
            setTurnstileToken(token);
            setServerError("");
          },
          "expired-callback": () => setTurnstileToken(""),
          "error-callback": () => setTurnstileToken(""),
        }
      );
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      const existingScript = document.querySelector<HTMLScriptElement>(
        'script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]'
      );
      if (existingScript) {
        existingScript.addEventListener("load", renderWidget);
      } else {
        const script = document.createElement("script");
        script.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.addEventListener("load", renderWidget);
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      if (turnstileWidgetIdRef.current && window.turnstile) {
        window.turnstile.remove(turnstileWidgetIdRef.current);
        turnstileWidgetIdRef.current = undefined;
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (clickAnimTimerRef.current) {
        window.clearTimeout(clickAnimTimerRef.current);
      }
      if (shakeTimerRef.current) {
        window.clearTimeout(shakeTimerRef.current);
      }
      if (planeTimerRef.current) {
        window.clearTimeout(planeTimerRef.current);
      }
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!referenceNumber || !confirmationRef.current) return;
    confirmationRef.current.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }, [referenceNumber]);

  const triggerButtonShake = () => {
    setButtonErrorShake(false);
    window.requestAnimationFrame(() => {
      setButtonErrorShake(true);
      if (shakeTimerRef.current) {
        window.clearTimeout(shakeTimerRef.current);
      }
      shakeTimerRef.current = window.setTimeout(() => {
        setButtonErrorShake(false);
      }, 380);
    });
  };

  const validateField = (
    field: keyof FormErrors,
    value: unknown
  ): string | undefined => {
    switch (field) {
      case "parentName":
        if (typeof value !== "string" || value.trim().length < 2) {
          return "Enter the parent or guardian full name.";
        }
        return undefined;
      case "mobile": {
        const cleaned =
          typeof value === "string" ? value.replace(/\D/g, "") : "";
        if (!/^[6-9]\d{9}$/.test(cleaned)) {
          return "Enter a valid 10-digit Indian mobile number starting with 6–9.";
        }
        return undefined;
      }
      case "email": {
        const trimmed = typeof value === "string" ? value.trim() : "";
        if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
          return "Enter a valid email address.";
        }
        return undefined;
      }
      case "studentName":
        if (typeof value !== "string" || value.trim().length < 2) {
          return "Enter the prospective student's full name.";
        }
        return undefined;
      case "interestedClass":
        if (
          typeof value !== "string" ||
          !ALLOWED_CLASSES.includes(value as AllowedClass)
        ) {
          return "Select a class between Pre-Nursery and Class X.";
        }
        return undefined;
      case "dpdpConsent":
        if (value !== true) {
          return "Confirm DPDP consent so the School Office can contact you.";
        }
        return undefined;
    }
  };

  const handleBlur = (field: keyof FormErrors, value: unknown) => {
    const err = validateField(field, value);
    setErrors((prev) => ({ ...prev, [field]: err }));
  };

  const clearError = (field: keyof FormErrors) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleResetForm = () => {
    setParentName("");
    setMobile("");
    setEmail("");
    setStudentName("");
    setInterestedClass("");
    setCallbackMethod("Phone");
    setCallbackTime("Morning (9:00 AM – 12:00 PM)");
    setMessage("");
    setDpdpConsent(false);
    setHoneypot("");
    setErrors({});
    setServerError("");
    setReferenceNumber("");
    setCopiedRef(false);
    setButtonErrorShake(false);
    setIsLaunchingPlane(false);
    idempotencyKeyRef.current = "";
    if (TURNSTILE_SITE_KEY && turnstileWidgetIdRef.current && window.turnstile) {
      setTurnstileToken("");
      window.turnstile.reset(turnstileWidgetIdRef.current);
    }
    try {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore sessionStorage errors
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");

    const nextErrors: FormErrors = {
      parentName: validateField("parentName", parentName),
      mobile: validateField("mobile", mobile),
      email: validateField("email", email),
      studentName: validateField("studentName", studentName),
      interestedClass: validateField("interestedClass", interestedClass),
      dpdpConsent: validateField("dpdpConsent", dpdpConsent),
    };

    setErrors(nextErrors);

    if (nextErrors.parentName) {
      triggerButtonShake();
      parentRef.current?.focus();
      return;
    }
    if (nextErrors.mobile) {
      triggerButtonShake();
      mobileRef.current?.focus();
      return;
    }
    if (nextErrors.email) {
      triggerButtonShake();
      emailRef.current?.focus();
      return;
    }
    if (nextErrors.studentName) {
      triggerButtonShake();
      studentRef.current?.focus();
      return;
    }
    if (nextErrors.interestedClass) {
      triggerButtonShake();
      classRef.current?.focus();
      return;
    }
    if (nextErrors.dpdpConsent) {
      triggerButtonShake();
      consentRef.current?.focus();
      return;
    }

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      triggerButtonShake();
      setServerError(
        "Please complete the human verification check before submitting."
      );
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `enq-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
    }

    setIsLaunchingPlane(true);
    if (planeTimerRef.current) {
      window.clearTimeout(planeTimerRef.current);
    }
    planeTimerRef.current = window.setTimeout(() => {
      setIsLaunchingPlane(false);
    }, 450);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          parent_name: parentName.trim(),
          mobile: mobile.replace(/\D/g, ""),
          email: email.trim(),
          student_name: studentName.trim(),
          interested_class: interestedClass,
          preferred_callback_method: callbackMethod,
          preferred_callback_time: callbackTime,
          message: message.trim(),
          dpdp_consent: dpdpConsent,
          website_url: honeypot,
          turnstile_token: turnstileToken,
          idempotency_key: idempotencyKeyRef.current,
          ...utmParams,
        }),
      });

      let data: { error?: string; reference_number?: string } | null = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok) {
        triggerButtonShake();
        setServerError(
          data?.error || "Unable to submit enquiry right now. Please try again."
        );
        if (TURNSTILE_SITE_KEY && turnstileWidgetIdRef.current && window.turnstile) {
          setTurnstileToken("");
          window.turnstile.reset(turnstileWidgetIdRef.current);
        }
        return;
      }

      if (!data?.reference_number) {
        triggerButtonShake();
        setServerError("Unexpected server response. Please try again.");
        return;
      }

      setReferenceNumber(data.reference_number);
      idempotencyKeyRef.current = "";
      try {
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore sessionStorage errors
      }
    } catch {
      triggerButtonShake();
      setServerError(
        "Network error while submitting your enquiry. Please try again."
      );
    } finally {
      setIsSubmitting(false);
      setIsLaunchingPlane(false);
    }
  };

  const handleCopyReference = async () => {
    if (!referenceNumber) return;
    try {
      await navigator.clipboard.writeText(referenceNumber);
      setCopiedRef(true);
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedRef(false);
      }, 2500);
    } catch {
      // Clipboard API unavailable
    }
  };

  if (referenceNumber) {
    return (
      <div
        ref={confirmationRef}
        role="status"
        aria-live="polite"
        className="animate-fade-up scroll-mt-28 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:p-8"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2
            className="animate-success-pop mt-0.5 h-6 w-6 shrink-0 text-emerald-700"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <h3 className="font-heading text-xl font-bold text-emerald-950">
              Admission Enquiry Received
            </h3>
            <p className="mt-2 text-sm text-emerald-900">
              Your enquiry has been recorded with Sigma Public School, Khordha.
              Keep this reference number for follow-up:
            </p>
            <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <p className="inline-block break-all rounded-lg border border-emerald-200 bg-[#E4DDD0] px-4 py-2.5 font-mono text-base font-bold text-[#102B52]">
                {referenceNumber}
              </p>
              <button
                type="button"
                onClick={handleCopyReference}
                className="sps-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#102B52]/30 bg-[#FAF8F4] px-4 py-2 text-xs font-bold text-[#102B52] shadow-xs hover:bg-[#D4CCB9] sm:w-auto cursor-pointer"
              >
                {copiedRef ? (
                  <>
                    <Check
                      className="animate-success-pop h-4 w-4 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                    <span>Copied Reference</span>
                  </>
                ) : (
                  <>
                    <Copy
                      className="h-4 w-4 shrink-0 text-[#1D4F91]"
                      aria-hidden="true"
                    />
                    <span>Copy Reference</span>
                  </>
                )}
              </button>
            </div>
            <p className="mt-3 text-xs text-emerald-800">
              Our School Office will reach out via {callbackMethod} during your
              preferred time window.
            </p>
            {email.trim() && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#D9A441]/60 bg-[#FAF8F4] px-4 py-3 text-sm font-semibold text-[#102B52] shadow-xs sm:items-center sm:text-base">
                <MailCheck
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#1D4F91] sm:mt-0"
                  aria-hidden="true"
                />
                <span className="min-w-0 break-words">
                  We have also mailed your enquiry confirmation to{" "}
                  <span className="break-all font-bold underline decoration-[#D9A441] decoration-2 underline-offset-2">
                    {email.trim()}
                  </span>
                  .
                </span>
              </div>
            )}
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sps-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-700 bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 sm:w-auto"
                >
                  <MessageCircle
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>WhatsApp Office</span>
                </a>
              )}
              {telHref && (
                <a
                  href={telHref}
                  className="sps-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#0B1F3D] bg-[#102B52] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#1D4F91] sm:w-auto"
                >
                  <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Call Office</span>
                </a>
              )}
              <Button
                type="button"
                variant="outline"
                size="default"
                onClick={handleResetForm}
                className="sps-btn group inline-flex min-h-11 w-full items-center justify-center gap-2 sm:w-auto"
              >
                <RotateCcw
                  className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:-rotate-90"
                  aria-hidden="true"
                />
                <span>Submit Another Enquiry</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-labelledby="enquiry-form-heading"
      className="flex flex-col gap-2"
    >
      {/* Hidden Spam Honeypot */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website_url">Leave this field empty</label>
        <input
          id="website_url"
          name="website_url"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="parent_name"
            className="block text-sm font-semibold text-[#102B52]"
          >
            Parent / Guardian Full Name <span className="text-red-600">*</span>
          </label>
          <input
            ref={parentRef}
            id="parent_name"
            name="parent_name"
            type="text"
            maxLength={120}
            required
            autoComplete="name"
            value={parentName}
            onChange={(e) => {
              setParentName(e.target.value);
              clearError("parentName");
            }}
            onBlur={() => handleBlur("parentName", parentName)}
            aria-invalid={Boolean(errors.parentName)}
            aria-describedby={errors.parentName ? "parent-name-err" : undefined}
            className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3.5 py-2.5 text-base text-[#1E2A3A] transition-colors duration-150 focus:border-[#1D4F91] sm:text-sm"
            placeholder="e.g., Rajesh Mohanty…"
          />
          <div className="mt-1.5 min-h-[20px]">
            {errors.parentName && (
              <p
                id="parent-name-err"
                className="animate-tab-enter text-xs font-medium text-red-700"
              >
                {errors.parentName}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="mobile"
            className="block text-sm font-semibold text-[#102B52]"
          >
            10-Digit Mobile Number <span className="text-red-600">*</span>
          </label>
          <input
            ref={mobileRef}
            id="mobile"
            name="mobile"
            type="tel"
            inputMode="numeric"
            spellCheck={false}
            maxLength={10}
            required
            autoComplete="tel"
            value={mobile}
            onChange={(e) => {
              setMobile(e.target.value.replace(/\D/g, "").slice(0, 10));
              clearError("mobile");
            }}
            onBlur={() => handleBlur("mobile", mobile)}
            aria-invalid={Boolean(errors.mobile)}
            aria-describedby={errors.mobile ? "mobile-err" : "mobile-help"}
            className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3.5 py-2.5 text-base text-[#1E2A3A] transition-colors duration-150 focus:border-[#1D4F91] sm:text-sm"
            placeholder="10-digit mobile number…"
          />
          <p id="mobile-help" className="mt-1 text-xs text-slate-600">
            Enter 10 digits without +91 prefix.
          </p>
          <div className="mt-1 min-h-[32px] lg:min-h-[20px]">
            {errors.mobile && (
              <p
                id="mobile-err"
                className="animate-tab-enter text-xs font-medium text-red-700"
              >
                {errors.mobile}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="student_name"
            className="block text-sm font-semibold text-[#102B52]"
          >
            Prospective Student Name <span className="text-red-600">*</span>
          </label>
          <input
            ref={studentRef}
            id="student_name"
            name="student_name"
            type="text"
            maxLength={120}
            required
            autoComplete="name"
            value={studentName}
            onChange={(e) => {
              setStudentName(e.target.value);
              clearError("studentName");
            }}
            onBlur={() => handleBlur("studentName", studentName)}
            aria-invalid={Boolean(errors.studentName)}
            aria-describedby={errors.studentName ? "student-name-err" : undefined}
            className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3.5 py-2.5 text-base text-[#1E2A3A] transition-colors duration-150 focus:border-[#1D4F91] sm:text-sm"
            placeholder="Student's full name…"
          />
          <div className="mt-1.5 min-h-[20px]">
            {errors.studentName && (
              <p
                id="student-name-err"
                className="animate-tab-enter text-xs font-medium text-red-700"
              >
                {errors.studentName}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="interested_class"
            className="block text-sm font-semibold text-[#102B52]"
          >
            Interested Class (Pre-Nursery to Class X){" "}
            <span className="text-red-600">*</span>
          </label>
          <select
            ref={classRef}
            id="interested_class"
            name="interested_class"
            required
            value={interestedClass}
            onChange={(e) => {
              setInterestedClass(e.target.value as AllowedClass);
              clearError("interestedClass");
            }}
            onBlur={() => handleBlur("interestedClass", interestedClass)}
            aria-invalid={Boolean(errors.interestedClass)}
            aria-describedby={errors.interestedClass ? "class-err" : undefined}
            className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3.5 py-2.5 text-base text-[#1E2A3A] transition-colors duration-150 focus:border-[#1D4F91] sm:text-sm"
          >
            <option value="">Select Class</option>
            {ALLOWED_CLASSES.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
          <div className="mt-1.5 min-h-[20px]">
            {errors.interestedClass && (
              <p
                id="class-err"
                className="animate-tab-enter text-xs font-medium text-red-700"
              >
                {errors.interestedClass}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <div>
          <label
            htmlFor="email"
            className="block text-sm font-semibold text-[#102B52] sm:min-h-[40px] lg:min-h-0"
          >
            Email Address <span className="text-red-600">*</span>
          </label>
          <input
            ref={emailRef}
            id="email"
            name="email"
            type="email"
            inputMode="email"
            maxLength={160}
            required
            spellCheck={false}
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearError("email");
            }}
            onBlur={() => handleBlur("email", email)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-err" : undefined}
            className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3.5 py-2.5 text-base text-[#1E2A3A] transition-colors duration-150 focus:border-[#1D4F91] sm:text-sm"
            placeholder="parent@example.com…"
          />
          <div className="mt-1.5 min-h-[32px] lg:min-h-[20px]">
            {errors.email && (
              <p
                id="email-err"
                className="animate-tab-enter text-xs font-medium text-red-700"
              >
                {errors.email}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="preferred_callback_method"
            className="block text-sm font-semibold text-[#102B52] sm:min-h-[40px] lg:min-h-0"
          >
            Preferred Callback Method
          </label>
          <select
            id="preferred_callback_method"
            name="preferred_callback_method"
            value={callbackMethod}
            onChange={(e) => {
              const nextMethod = e.target.value as CallbackMethod;
              setCallbackMethod(nextMethod);
              if (errors.email || email.trim().length > 0) {
                setErrors((prev) => ({
                  ...prev,
                  email: validateField("email", email),
                }));
              }
            }}
            className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3.5 py-2.5 text-base text-[#1E2A3A] transition-colors duration-150 focus:border-[#1D4F91] sm:text-sm"
          >
            <option value="Phone">Phone Call</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Email">Email</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="preferred_callback_time"
            className="block text-sm font-semibold text-[#102B52] sm:min-h-[40px] lg:min-h-0"
          >
            Preferred Callback Time
          </label>
          <select
            id="preferred_callback_time"
            name="preferred_callback_time"
            value={callbackTime}
            onChange={(e) => setCallbackTime(e.target.value)}
            className="mt-1.5 min-h-[48px] w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3.5 py-2.5 text-base text-[#1E2A3A] transition-colors duration-150 focus:border-[#1D4F91] sm:text-sm"
          >
            <option value="Morning (9:00 AM – 12:00 PM)">
              Morning (9:00 AM – 12:00 PM)
            </option>
            <option value="Afternoon (12:00 PM – 3:00 PM)">
              Afternoon (12:00 PM – 3:00 PM)
            </option>
            <option value="Evening (3:00 PM – 5:30 PM)">
              Evening (3:00 PM – 5:30 PM)
            </option>
          </select>
        </div>
      </div>

      <div>
        <label
          htmlFor="message"
          className="block text-sm font-semibold text-[#102B52]"
        >
          Message / Questions (Optional)
        </label>
        <textarea
          id="message"
          name="message"
          rows={3}
          maxLength={1000}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="mt-1.5 min-h-11 w-full rounded-xl border border-[#9E947E] bg-[#E4DDD0] px-3.5 py-2.5 text-base text-[#1E2A3A] transition-colors duration-150 focus:border-[#1D4F91] sm:text-sm"
          placeholder="Any specific question regarding admission or campus visit…"
        />
      </div>

      {/* DPDP Privacy Consent Checkbox */}
      <div className="mt-2 rounded-xl border border-[#DDD7CA] bg-[#D4CCB9] px-4 pt-4 pb-2">
        <label
          htmlFor="dpdp_consent"
          className="flex min-h-11 cursor-pointer items-start gap-3"
        >
          <input
            ref={consentRef}
            id="dpdp_consent"
            name="dpdp_consent"
            type="checkbox"
            checked={dpdpConsent}
            onChange={(e) => {
              setDpdpConsent(e.target.checked);
              clearError("dpdpConsent");
            }}
            aria-invalid={Boolean(errors.dpdpConsent)}
            aria-describedby={errors.dpdpConsent ? "consent-err" : undefined}
            className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-400 accent-[#102B52]"
          />
          <span className="text-xs leading-relaxed text-slate-700">
            I consent to Sigma Public School, Khordha storing and using the
            above details solely to respond to this admission enquiry in
            accordance with the{" "}
            <Link
              href="/privacy-policy"
              className="font-semibold text-[#1D4F91] underline"
            >
              Privacy Policy
            </Link>{" "}
            (DPDP Act). <span className="text-red-600">*</span>
          </span>
        </label>
        <div className="mt-1.5 min-h-[20px]">
          {errors.dpdpConsent && (
            <p
              id="consent-err"
              className="animate-tab-enter text-xs font-medium text-red-700"
            >
              {errors.dpdpConsent}
            </p>
          )}
        </div>
      </div>

      {TURNSTILE_SITE_KEY && (
        <div className="w-full overflow-x-auto pt-1">
          <div ref={turnstileContainerRef} className="min-h-[65px]" />
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          aria-live="polite"
          className="animate-tab-enter rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
        >
          {serverError}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 overflow-x-clip">
        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
          onClick={() => {
            setIsClickAnimating(true);
            if (clickAnimTimerRef.current) {
              window.clearTimeout(clickAnimTimerRef.current);
            }
            clickAnimTimerRef.current = window.setTimeout(() => {
              setIsClickAnimating(false);
            }, 520);
          }}
          className={`group relative min-h-[48px] w-full overflow-hidden sm:w-auto active:scale-[0.96] transition-transform duration-200 ${
            isClickAnimating ? "scale-[0.98]" : ""
          } ${buttonErrorShake ? "animate-button-shake" : ""}`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -translate-x-full bg-gradient-to-r from-transparent via-[#D9A441]/30 to-transparent opacity-0 group-hover:opacity-100 group-hover:animate-sheen-sweep"
          />
          {isClickAnimating && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-xl border-2 border-[#D9A441] animate-submit-ripple"
            />
          )}
          {isSubmitting && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-[#D9A441]/30 to-transparent animate-submit-shimmer"
            />
          )}
          {isSubmitting ? (
            <span className="relative z-10 inline-flex items-center gap-2">
              {isLaunchingPlane ? (
                <Send
                  className="h-4 w-4 text-[#D9A441] animate-plane-launch"
                  aria-hidden="true"
                />
              ) : (
                <Loader2 className="h-4 w-4 animate-spin text-[#D9A441]" aria-hidden="true" />
              )}
              <span>Submitting Enquiry…</span>
            </span>
          ) : (
            <span className="relative z-10 inline-flex items-center gap-2">
              <Send
                className={`h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                  isClickAnimating ? "animate-plane-launch" : ""
                }`}
                aria-hidden="true"
              />
              <span>{serverError ? "Try Again" : "Submit Admission Enquiry"}</span>
            </span>
          )}
        </Button>

        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={isSubmitting}
          onClick={handleResetForm}
          className="group min-h-[48px] w-full sm:w-auto"
          aria-label="Reset admission enquiry form"
        >
          <RotateCcw
            className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-90"
            aria-hidden="true"
          />
          <span>Reset Form</span>
        </Button>
      </div>
    </form>
  );
}
