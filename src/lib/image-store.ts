import { writeFile, mkdir, unlink } from "fs/promises";
import { join } from "path";
import { v4 as uuid } from "uuid";

export interface StoredImage {
  url: string;
}

const KEY_PREFIX = "uploads";

interface S3Config {
  endpoint: string;
  bucket: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  publicUrl?: string;
}

/**
 * تنظیمات فضای ابری S3-سازگار (پارس‌پک / MinIO / R2 / AWS).
 * اگر هر کدام از چهار مقدار اجباری خالی باشد، null برمی‌گردد تا مسیرهای
 * قبلی (Vercel Blob و دیسک محلی) بدون تغییر کار کنند.
 */
function s3Config(): S3Config | null {
  const endpoint = process.env.S3_ENDPOINT;
  const bucket = process.env.S3_BUCKET;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) return null;
  return {
    endpoint,
    bucket,
    region: process.env.S3_REGION || "default",
    accessKeyId,
    secretAccessKey,
    publicUrl: process.env.S3_PUBLIC_URL,
  };
}

function publicUrlFor(config: S3Config, key: string): string {
  if (config.publicUrl) {
    const base = config.publicUrl.replace(/\/+$/, "");
    return `${base}/${key}`;
  }
  const base = config.endpoint.replace(/\/+$/, "");
  return `${base}/${config.bucket}/${key}`;
}

/**
 * Stores an image byte array.
 * - When `S3_*` variables are set, uploads to the S3-compatible bucket
 *   (ParsPack cloud storage, MinIO, R2, …) and returns its public URL.
 * - When `BLOB_READ_WRITE_TOKEN` is set (Vercel Blob), uploads to the bucket
 *   and returns the absolute public URL. Kept during the Vercel → ParsPack
 *   migration so the current deployment keeps working.
 * - Otherwise falls back to writing into `public/uploads` (local dev) and
 *   returns a `/uploads/...` URL.
 */
export async function storeImage(
  buffer: Buffer,
  ext: string,
  contentType: string
): Promise<StoredImage> {
  const filename = `${uuid()}.${ext}`;

  const s3 = s3Config();
  if (s3) {
    const { S3Client, PutObjectCommand } = await import("@aws-sdk/client-s3");
    const client = new S3Client({
      endpoint: s3.endpoint,
      region: s3.region,
      credentials: {
        accessKeyId: s3.accessKeyId,
        secretAccessKey: s3.secretAccessKey,
      },
      // پارس‌پک/MinIO با مسیر bucket سرو می‌کنند، نه با hostname اختصاصی.
      forcePathStyle: true,
    });
    const key = `${KEY_PREFIX}/${filename}`;
    await client.send(
      new PutObjectCommand({
        Bucket: s3.bucket,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        // فایل‌ها با نام تصادفی و بدون بازنویسی، پس کش طولانی بی‌خطر است.
        CacheControl: "public, max-age=31536000, immutable",
      })
    );
    return { url: publicUrlFor(s3, key) };
  }

  const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
  if (blobToken) {
    const { put } = await import("@vercel/blob");
    const { url } = await put(filename, buffer, {
      access: "public",
      contentType,
      token: blobToken,
    });
    return { url };
  }

  const oidcToken = process.env.VERCEL_OIDC_TOKEN;
  if (oidcToken) {
    const { put } = await import("@vercel/blob");
    const { url } = await put(filename, buffer, {
      access: "public",
      contentType,
      oidcToken,
      storeId: process.env.BLOB_STORE_ID,
    });
    return { url };
  }

  const uploadDir = join(process.cwd(), "public", "uploads");
  await mkdir(uploadDir, { recursive: true });
  await writeFile(join(uploadDir, filename), buffer);
  return { url: `/uploads/${filename}` };
}

/** استخراج کلید از URL عمومی (فقط برای فایل‌هایی که خودمان ساختیم). */
function keyFromUrl(url: string): string | null {
  const match = url.match(/uploads\/[^/?#]+$/);
  return match ? match[0] : null;
}

/**
 * حذف تصویر از همان جایی که ذخیره شده است. برای پاک‌سازی هنگام جایگزینی
 * تصویر محصول در پنل ادمین یا اسکریپت‌های مهاجرت استفاده می‌شود.
 */
export async function deleteImage(url: string): Promise<boolean> {
  const key = keyFromUrl(url);

  const s3 = s3Config();
  if (s3) {
    if (!key) return false;
    const { S3Client, DeleteObjectCommand } = await import("@aws-sdk/client-s3");
    const client = new S3Client({
      endpoint: s3.endpoint,
      region: s3.region,
      credentials: {
        accessKeyId: s3.accessKeyId,
        secretAccessKey: s3.secretAccessKey,
      },
      forcePathStyle: true,
    });
    await client.send(
      new DeleteObjectCommand({ Bucket: s3.bucket, Key: key })
    );
    return true;
  }

  const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
  if (blobToken) {
    const { del } = await import("@vercel/blob");
    await del(url, { token: blobToken });
    return true;
  }

  if (key && url.startsWith("/uploads/")) {
    await unlink(join(process.cwd(), "public", "uploads", key.slice("uploads/".length)));
    return true;
  }

  return false;
}
