import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error:
        "Online payment collection has been discontinued. Please complete the admission application directly or contact the School Office.",
    },
    { status: 410 }
  );
}
