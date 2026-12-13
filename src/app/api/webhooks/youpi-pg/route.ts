import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Online payment webhooks have been discontinued." },
    { status: 410 }
  );
}
