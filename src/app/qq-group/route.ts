import { NextResponse } from "next/server";
import { SERVER_BACKEND } from "@/app/requests/misc";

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

  return new Response(
    "暂时无法获取 QQ 群链接，请稍后刷新重试。\nThe QQ group link is temporarily unavailable. Please refresh to try again.",
    { status: 503, headers }
  );
}
