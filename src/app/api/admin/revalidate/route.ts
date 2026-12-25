import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/admin-guard";

const REVALIDATE_PATHS = [
  "/",
  "/admissions",
  "/mandatory-public-disclosure",
  "/about",
  "/contact",
  "/news",
  "/gallery",
  "/academics",
  "/facilities",
  "/activities",
  "/calendar",
  "/admissions/enquiry",
  "/rte-admissions",
  "/privacy-policy",
  "/terms",
] as const;

export async function POST() {
  const guard = await requireAdminApi([
    "SUPER_ADMIN",
    "SCHOOL_ADMIN",
    "CONTENT_EDITOR",
    "CMS_EDITOR",
  ]);
  if (!guard.ok) {
    return guard.response;
  }

  for (const path of REVALIDATE_PATHS) {
    revalidatePath(path);
  }

  return NextResponse.json({
    revalidated: true,
    paths: REVALIDATE_PATHS,
  });
}
