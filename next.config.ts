import type { NextConfig } from "next";

/**
 * صفحه‌های فهرست عمومی برای همهٔ بازدیدکننده‌ها یکسان‌اند، ولی چون به
 * searchParams (صفحه/برند) وابسته‌اند Next آن‌ها را پویا می‌سازد و روی هر
 * درخواست تابع اجرا می‌شود. کش CDN همان خروجی را برای درخواست‌های تکراری
 * (خزنده‌ها و ناوبری کاربران) بدون اجرای تابع برمی‌گرداند.
 *
 * بازهٔ ۳۰ دقیقه‌ای تعداد بازسازی‌ها را کم می‌کند؛ تغییرات ادمین هم حداکثر
 * نیم ساعت بعد در فهرست دیده می‌شوند (صفحهٔ جزئیات محصول با revalidatePath
 * فوراً به‌روز می‌شود).
 *
 * دو هدر نوشته می‌شود تا هم روی Vercel (تا زمان مهاجرت) و هم پشت CDN
 * استاندارد (Cloudflare) کار کند. هر دو فقط روی کش CDN اثر دارند و
 * کش مرورگر کاربران را تغییر نمی‌دهند.
 */
const LISTING_CACHE = "max-age=1800, stale-while-revalidate=3600";

/** فقط با `BUILD_STANDALONE=1` فعال می‌شود؛ Vercel به این خروجی نیازی ندارد. */
const standalone = process.env.BUILD_STANDALONE === "1";

const nextConfig: NextConfig = {
  ...(standalone
    ? {
        output: "standalone" as const,
        // فایل‌های تولیدشده/موتور Prisma در خروجی standalone کپی شوند.
        outputFileTracingIncludes: {
          "/**": [
            "./node_modules/.prisma/client/**/*",
            "./node_modules/@prisma/client/**/*",
          ],
        },
      }
    : {}),
  async headers() {
    return [
      // روی اپ آزمایشی (new.shik.app) متغیر Build با مقدار ۱ ست می‌شود تا
      // نسخهٔ تکراری در گوگل ایندکس نشود. روی production خالی است.
      ...(process.env.STAGING_NOINDEX === "1"
        ? [
            {
              source: "/:path*",
              headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
            },
          ]
        : []),
      {
        source: "/category/:path*",
        headers: [
          { key: "CDN-Cache-Control", value: LISTING_CACHE },
          { key: "Vercel-CDN-Cache-Control", value: LISTING_CACHE },
        ],
      },
      {
        source: "/products",
        headers: [
          { key: "CDN-Cache-Control", value: LISTING_CACHE },
          { key: "Vercel-CDN-Cache-Control", value: LISTING_CACHE },
        ],
      },
      {
        source: "/brand/:path*",
        headers: [
          { key: "CDN-Cache-Control", value: LISTING_CACHE },
          { key: "Vercel-CDN-Cache-Control", value: LISTING_CACHE },
        ],
      },
    ];
  },
};

export default nextConfig;
