import { NextResponse } from "next/server";
import { SERVER_BACKEND } from "@/app/requests/misc";

const FALLBACK_QQ_GROUP_URL = "https://qm.qq.com/q/2IdJVeOgi4"; // Mirror 酱西大院

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    const response = await fetch(`${SERVER_BACKEND}/api/misc/contact_us`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (response.ok) {
      const url = (await response.json())?.data?.QQGroupLink;
      if (typeof url === "string" && /^https:\/\/(?:qm|qun)\.qq\.com\/.+/.test(url)) {
        return NextResponse.redirect(url, { headers });
      }
    }
  } catch (error) {
    console.error("Failed to get QQ group link:", error);
  }

  return NextResponse.redirect(FALLBACK_QQ_GROUP_URL, { headers });
}
