# مهاجرت از Vercel به پارس‌پک

این سند وضعیت آماده‌سازی و مراحل باقی‌مانده را نگه می‌دارد. مرحلهٔ ۱ (آماده‌سازی
کد) انجام شده و سایت فعلی روی Vercel بدون تغییر رفتار باقی می‌ماند.

## مرحلهٔ ۱ — تغییرات انجام‌شده در کد

| مورد | قبل | بعد |
|---|---|---|
| آنالیتیکس | `@vercel/analytics` در layout | حذف شد (پکیج هم حذف شد) |
| فونت | `next/font/google` | `next/font/local` با `src/app/fonts/Vazirmatn-Variable.woff2` |
| تصاویر | Vercel Blob | اولویت: S3 (`S3_*`) ← بعد Blob ← بعد `public/uploads` |
| هدر کش | فقط `Vercel-CDN-Cache-Control` | `CDN-Cache-Control` + `Vercel-CDN-Cache-Control` |
| اجرا | `next start` | `next start -H 0.0.0.0 -p 3000` |
| Docker | نداشت | `Dockerfile` + `.dockerignore` با `output: "standalone"` مشروط |

نکته: `output: "standalone"` فقط وقتی `BUILD_STANDALONE=1` باشد فعال می‌شود،
پس بیلد Vercel دست‌نخورده می‌ماند. تصویر Docker روی `node:24-bookworm-slim`
است و از `entrypoint.sh` برای بررسی متغیرهای اجباری استفاده می‌کند.

```bash
# ساخت و اجرای مستقیم
docker build --build-arg DATABASE_URL="$DATABASE_URL" -t shik .
docker run -p 3000:3000 --env-file .env.production shik

# یا با compose (فایل .env.production باید کنار docker-compose.yml باشد)
docker compose up -d --build
```

`src/lib/image-store.ts` حالا `deleteImage(url)` هم دارد و می‌تواند فایل S3،
Blob یا دیسک محلی را پاک کند.

## متغیرهای محیطی

اسامی موردنیاز در `.env.production.example` آمده است. مقادیر واقعی را در چت
نگذار؛ در پنل پارس‌پک وارد کن.

- `DATABASE_URL` (هم Runtime و هم Build — بیلد به دیتابیس وصل می‌شود)
- `NEXTAUTH_URL=https://shik.app`
- `NEXTAUTH_SECRET` (همان مقدار فعلی؛ عوض نشود تا کاربران logout نشوند)
- `SITE_URL=https://shik.app`
- `RESEND_API_KEY` / `SITE_EMAIL` (اگر ایمیل فعال است)
- `S3_ENDPOINT` / `S3_REGION` / `S3_BUCKET` / `S3_ACCESS_KEY_ID` /
  `S3_SECRET_ACCESS_KEY` / `S3_PUBLIC_URL`
- `STAGING_NOINDEX=1` فقط روی اپ آزمایشی (در تب Build Variables) تا
  `new.shik.app` در گوگل ایندکس نشود؛ روی production ست نشود.
- `BLOB_*` فقط تا پایان مهاجرت تصاویر

## مرحلهٔ ۲ — سرویس‌های پارس‌پک

1. پروژه + اپلیکیشن **Next.js** (نه Node خام).
2. لوکیشن: آلمان برای دسترسی مطمئن به سرویس‌های خارجی؛ ایران برای پینگ کمتر.
   فونت حالا محلی است، پس وابستگی به Google در بیلد وجود ندارد.
3. نسخهٔ Node: **۲۰.۱۹+ یا ۲۲/۲۴**. اگر پنل قدیمی‌تر بود، از `Dockerfile`
   استفاده کن (`node:24-bookworm-slim`).
4. PostgreSQL 18 با Volume اختصاصی و بکاپ خودکار، در همان لوکیشن اپ.
5. باکت فضای ابری S3 (عمومی) و در صورت تمایل دامنه/CDN روی آن.
6. دامنهٔ آزمایشی `new.shik.app` + SSL.

## مرحلهٔ ۳ — داده و تست

```bash
# دامپ از Neon (endpoint مستقیم، نه pooler)
pg_dump "$NEON_DATABASE_URL" --no-owner --no-privileges -Fc -f shik.dump
# ریستور روی پارس‌پک
pg_restore --no-owner --no-privileges -d "$PARS_DATABASE_URL" shik.dump
```

حداقل‌های قابل مقایسه: محصولات ۲۸۵۴، تصاویر ۱۱۴۱۷، دسته‌ها ۱۴۱، کاربران ۲۶۲،
پیش‌فاکتورها ۸۲، حجم دیتابیس ~۳۳MB.

۶ تصویر باقی‌ماندهٔ Vercel Blob باید به S3 منتقل و URLشان در
`product_images` به‌روز شود (مرحلهٔ بعد؛ اسکریپت مهاجرت نوشته می‌شود).

تست روی `new.shik.app`: خانه، دسته، برند، `/products`، محصول، وبلاگ، جستجو،
ورود کاربر/ادمین، سبد، checkout مهمان، پیش‌فاکتور، آپلود تصویر ادمین،
`sitemap.xml` / `sitemap-images.xml` / `robots.txt`.

## مرحلهٔ ۴ — Cutover

1. دامپ نهایی + ریستور دوباره.
2. DNS در Cloudflare: `@` و `www` → دامنهٔ اپ پارس‌پک (DNS-only تا SSL صادر شود).
3. بعد از فعال‌شدن، برای کش HTML یک **Cache Rule** بساز:
   - Cache eligible: `/category/*`, `/products`, `/brand/*`
   - Bypass: `/admin*`, `/api/*`, `/cart*`, `/profile*`, `/auth*`, داشبوردها
   - Edge TTL ~۳۰ دقیقه، سپس `cf-cache-status: HIT` را چک کن.
4. Rollback: برگرداندن CNAME به مقادیر Vercel (تا ۱–۲ هفته Vercel و Neon را
   نگه دار).

## مرحلهٔ ۵ — بعد از Cutover

- Search Console: بررسی دامنه و Submit دوبارهٔ `sitemap.xml`.
- حذف `BLOB_*` و کد Blob بعد از انتقال کامل تصاویر.
- فعال‌کردن بکاپ خودکار و مانیتورینگ منابع.
- وبهوک GitHub برای دیپلوی خودکار.
