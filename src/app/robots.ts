import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = SITE_URL;

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/cart",
          "/profile/",
          "/auth/",
          "/api/",
          "/*?*q=", // جستجو
          // ترکیب‌های فیلتر برند و صفحه‌بندی بی‌نهایت URL پویا می‌سازند و
          // noindex هستند؛ خزیدن آن‌ها فقط مصرف CPU را بالا می‌برد.
          "/*?*brand=",
          "/*?*page=",
        ],
      },
    ],
    sitemap: [`${baseUrl}/sitemap.xml`, `${baseUrl}/sitemap-images.xml`],
  };
}
