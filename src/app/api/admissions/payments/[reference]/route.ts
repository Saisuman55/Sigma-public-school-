import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    {
      error:
        "Online payment status lookup has been discontinued. Please use /admissions/apply or contact the School Office.",
    },
    { status: 410 }
  );
}
