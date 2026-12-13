"use client";

import { useState } from "react";
import { Eye } from "lucide-react";

interface AdminDocViewButtonProps {
  docId: string;
  label?: string;
  fullWidth?: boolean;
}

export function AdminDocViewButton({
  docId,
  label = "View Secure Copy",
  fullWidth = false,
}: AdminDocViewButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleView = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/admissions/documents/${encodeURIComponent(docId)}/download`,
        { cache: "no-store", credentials: "same-origin" }
      );
      const data = (await res.json().catch(() => null)) as {
        signedUrl?: string;
        error?: string;
      } | null;

      if (!res.ok || !data?.signedUrl) {
        setError(data?.error || "Unable to open document.");
        return;
      }

      window.open(data.signedUrl, "_blank", "noopener,noreferrer");
    } catch {
      setError("Network error opening document.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={
        fullWidth
          ? "flex w-full flex-col items-stretch gap-1"
          : "inline-flex flex-col items-end gap-1"
      }
    >
      <button
        type="button"
        onClick={() => void handleView()}
        disabled={loading}
        className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-[#102B52] bg-white px-3 py-2 text-xs font-semibold text-[#102B52] transition hover:bg-[#EFECE4] disabled:opacity-60 whitespace-nowrap ${
          fullWidth ? "w-full" : ""
        }`}
      >
        <Eye className="h-3.5 w-3.5 shrink-0" />
        <span>{loading ? "Opening..." : label}</span>
      </button>
      {error && (
        <span className="text-[11px] font-medium text-red-700" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
