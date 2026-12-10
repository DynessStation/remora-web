import { defineMiddleware } from "astro:middleware";

// Alihkan URL lama (versi HTML statis) ke URL baru, supaya link lama dan
// peringkat Google tidak hilang.
export const onRequest = defineMiddleware(async (ctx, next) => {
  const { pathname, searchParams } = ctx.url;
  const slug = searchParams.get("slug");

  if ((pathname === "/detailberita" || pathname === "/detailberita.html" || pathname.startsWith("/snap/detailberita")) && slug) {
    return ctx.redirect(`/artikel/${encodeURIComponent(slug)}`, 301);
  }
  if (pathname.endsWith(".html")) {
    const base = pathname.slice(0, -5).replace(/\/index$/, "/") || "/";
    const target = base === "/detailberita" ? "/artikel" : base;
    return ctx.redirect(target + ctx.url.search, 301);
  }
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return ctx.redirect(pathname.slice(0, -1) + ctx.url.search, 301);
  }

  const res = await next();
  const type = res.headers.get("content-type") || "";
  if (type.includes("text/html") && !res.headers.has("cache-control")) {
    res.headers.set("Cache-Control", "public, max-age=60");
  }
  return res;
});
