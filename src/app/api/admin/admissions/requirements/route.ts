import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  PAYMENT_ADMIN_ROLES,
  PAYMENT_VIEW_ROLES,
  requireStrictPaymentApi,
} from "@/lib/payments/admin-auth";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { ALLOWED_CLASSES } from "@/lib/types";

const updateReqSchema = z
  .object({
    requirement_key: z.string().trim().min(2).max(60),
    is_required: z.boolean(),
    max_file_size_mb: z.number().int().min(1).max(20),
    applicable_classes: z.array(z.enum(ALLOWED_CLASSES)).min(1),
    is_active: z.boolean(),
  })
  .strict();

export async function GET() {
  const guard = await requireStrictPaymentApi(PAYMENT_VIEW_ROLES);
  if (!guard.ok) return guard.response;

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data, error } = await supabaseAdmin
    .from("admission_document_requirements")
    .select("*")
    .order("display_order", { ascending: true });

  if (error) {
    return NextResponse.json({ error: "Unable to load requirements." }, { status: 500 });
  }
  return NextResponse.json({ requirements: data ?? [] });
}

export async function PUT(request: NextRequest) {
  const guard = await requireStrictPaymentApi(PAYMENT_ADMIN_ROLES);
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const parsed = updateReqSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid requirement update." },
      { status: 400 }
    );
  }

  const supabaseAdmin = createServiceRoleClient();
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { error } = await supabaseAdmin
    .from("admission_document_requirements")
    .update({
      is_required: parsed.data.is_required,
      max_file_size_mb: parsed.data.max_file_size_mb,
      applicable_classes: parsed.data.applicable_classes,
      is_active: parsed.data.is_active,
    })
    .eq("requirement_key", parsed.data.requirement_key);

  if (error) {
    return NextResponse.json({ error: "Failed to update requirement." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
