import { NextRequest, NextResponse } from "next/server";

function unauthorized() {
  return new NextResponse("Tilawa preview access required.", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="Tilawa Preview", charset="UTF-8"',
      "Cache-Control": "no-store",
    },
  });
}

export function proxy(request: NextRequest) {
  const expectedPassword = process.env.PREVIEW_ACCESS_PASSWORD;

  // Fail closed: never expose the preview if its access secret is missing.
  if (!expectedPassword) {
    return new NextResponse("Preview access is not configured.", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Basic ")) return unauthorized();

  try {
    const decoded = atob(authorization.slice(6));
    const separator = decoded.indexOf(":");
    const username = decoded.slice(0, separator);
    const password = decoded.slice(separator + 1);

    if (separator < 0 || username !== "tilawa" || password !== expectedPassword) {
      return unauthorized();
    }
  } catch {
    return unauthorized();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
