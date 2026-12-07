import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import {
  GROUP_COOKIE,
  GROUP_MAX_AGE,
  PREVIEW_COOKIE,
  PREVIEW_PARAM,
  VISITOR_COOKIE,
  VISITOR_MAX_AGE,
} from "./config/group";
import { routing } from "./i18n/routing";
import { split } from "./lib/split";

const intlMiddleware = createMiddleware({
  ...routing,
  localeDetection: true,
  alternateLinks: false,
});

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  let response = intlMiddleware(request);
  const cookieOptions = {
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  } as const;

  let visitor = request.cookies.get(VISITOR_COOKIE)?.value;
  const issueVisitor = process.env.EVENT_REPORT === "1" && !visitor;
  if (issueVisitor) visitor = crypto.randomUUID();

  if (response.ok) {
    const target = new URL(response.headers.get("x-middleware-rewrite") ?? request.url);
    const [, locale, ...rest] = target.pathname.split("/");
    if (rest[0]) {
      const { segment, cookie, session } = split(request, event, visitor);
      const explicitPreview = request.nextUrl.searchParams.has(PREVIEW_PARAM);
      target.pathname = `/${locale}/${segment}/${rest.join("/")}`;
      response = NextResponse.rewrite(target, { headers: response.headers });
      if (explicitPreview || cookie !== request.cookies.get(GROUP_COOKIE)?.value) {
        response.cookies.set(GROUP_COOKIE, cookie ?? "", {
          ...cookieOptions,
          ...(cookie ? (session ? {} : { maxAge: GROUP_MAX_AGE }) : { maxAge: 0 }),
        });
      }
      // 显式开启和退出都写入会话状态，以最后生效的响应为准。
      if (explicitPreview) {
        response.cookies.set(PREVIEW_COOKIE, session ? segment : "", cookieOptions);
      }
    }
  }

  if (issueVisitor && visitor) {
    response.cookies.set(VISITOR_COOKIE, visitor, {
      ...cookieOptions,
      maxAge: VISITOR_MAX_AGE,
    });
  }
  return response;
}

export const config = {
  // Match only internationalized pathnames
  matcher: ["/", "/(zh|en)/:path*"],
};
