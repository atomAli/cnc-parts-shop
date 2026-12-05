import type { NextConfig } from "next";

/**
 * صفحه‌های فهرست عمومی برای همهٔ بازدیدکننده‌ها یکسان‌اند، ولی چون به
 * searchParams (صفحه/برند) وابسته‌اند Next آن‌ها را پویا می‌سازد و روی هر
 * درخواست تابع اجرا می‌شود. کش کوتاه‌مدت CDN همان خروجی را برای
 * درخواست‌های تکراری (خزنده‌ها و ناوبری کاربران) بدون اجرای تابع برمی‌گرداند.
 */
const LISTING_CACHE = "max-age=300, stale-while-revalidate=600";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/category/:path*",
        headers: [{ key: "Vercel-CDN-Cache-Control", value: LISTING_CACHE }],
      },
      {
        source: "/products",
        headers: [{ key: "Vercel-CDN-Cache-Control", value: LISTING_CACHE }],
      },
      {
        source: "/brand/:path*",
        headers: [{ key: "Vercel-CDN-Cache-Control", value: LISTING_CACHE }],
      },
    ];
  },
};

export default nextConfig;
