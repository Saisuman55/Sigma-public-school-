const DEFAULT_DISPLAY_ADDRESS = "T.L.C. Road, B.D.A. Colony, Khordha, Odisha";

export function cn(
  ...inputs: Array<string | undefined | null | false>
): string {
  return inputs.filter(Boolean).join(" ");
}

export function isPlaceholderValue(value: string | null | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (trimmed === "") return true;
  return /to be updated/i.test(trimmed);
}

export function formatDisplayAddress(
  address: string | null | undefined
): string {
  if (!address || isPlaceholderValue(address.replace(/\s*(?:[—–-]|,)\s*PIN:\s*To be updated[^,]*/gi, ""))) {
    if (!address) return DEFAULT_DISPLAY_ADDRESS;
  }
  const cleaned = address
    .replace(/\s*(?:[—–-]|,)\s*PIN:\s*To be updated[^,]*/gi, "")
    .replace(/[\s,;—–-]+$/g, "")
    .trim();

  if (!cleaned || isPlaceholderValue(cleaned)) {
    return DEFAULT_DISPLAY_ADDRESS;
  }

  return cleaned;
}

export function normalizeTelHref(phone: string | null | undefined): string {
  if (!phone || isPlaceholderValue(phone)) return "";
  const trimmed = phone.trim();
  const hasLeadingPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";
  return `tel:${hasLeadingPlus ? "+" : ""}${digits}`;
}

export function isSafeLinkUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || isPlaceholderValue(trimmed)) return false;
  if (/^(n\/a|na|none|pending(\s+upload)?)$/i.test(trimmed)) return false;
  if (/[\r\n\t]/.test(trimmed)) return false;

  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//") && !trimmed.startsWith("/\\");
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}
