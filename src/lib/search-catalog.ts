import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import { scoreQuery, normalizeFa } from "@/lib/search";
import type { Prisma } from "@prisma/client";

/**
 * برای جستجو فقط فیلدهای لازم را میخوانیم؛ include کاملِ محصول (توضیحات،
 * مشخصات و همهٔ تصاویر) در هر کیبورد چند مگابایت داده و CPU مصرف میکرد.
 */
const productSelect = {
  id: true,
  name: true,
  slug: true,
  sku: true,
  price: true,
  discountPrice: true,
  stock: true,
  isMeter: true,
  brand: { select: { id: true, slug: true, name: true } },
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
      order: true,
      parent: { select: { slug: true, name: true } },
    },
  },
  images: {
    where: { isPrimary: true },
    take: 1,
    select: { id: true, url: true, alt: true, isPrimary: true },
  },
} as const;

export type SearchableProduct = Prisma.ProductGetPayload<{
  select: typeof productSelect;
}>;

const BATCH = 400;

export async function getSearchCandidates(
  where: Prisma.ProductWhereInput
): Promise<SearchableProduct[]> {
  const results: SearchableProduct[] = [];
  let skip = 0;
  for (;;) {
    const batch = await prisma.product.findMany({
      where,
      select: productSelect,
      orderBy: { id: "asc" },
      skip,
      take: BATCH,
    });
    results.push(...batch);
    if (batch.length < BATCH) break;
    skip += BATCH;
    if (skip > 50000) break;
  }
  return results;
}

/**
 * جستجوی زنده در هر کیبورد یک اسکن کامل کاتالوگ میخواست؛ کش کوتاهمدت
 * همین اسکن را بین درخواستهای تکراری به اشتراک میگذارد.
 */
export function getCachedSearchCandidates(
  where: Prisma.ProductWhereInput
): Promise<SearchableProduct[]> {
  return unstable_cache(
    () => getSearchCandidates(where),
    ["search-candidates", JSON.stringify(where)],
    { revalidate: 300, tags: ["catalog"] }
  )();
}

export interface RankInput {
  name: string;
  sku?: string | null;
  brand?: { name: string } | null;
  category?: { name: string } | null;
}

export function rankProducts<T extends RankInput>(
  query: string,
  products: T[]
): { product: T; score: number }[] {
  const nq = normalizeFa(query);
  if (!nq) return [];
  return products
    .map((product) => ({
      product,
      score: scoreQuery(nq, {
        name: product.name,
        sku: product.sku,
        brandName: product.brand?.name || "",
        categoryName: product.category?.name || "",
      }),
    }))
    .filter((x) => x.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score || a.product.name.localeCompare(b.product.name, "fa")
    );
}