import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import {
  getFilterNames,
  getProductListData,
  type FilterNames,
  type ProductListFilters,
  type ProductListData,
} from "@/lib/product-list";

/**
 * لیستهای محصولات عمومیاند و برای هر بازدید نیازی به تکرار کوئریهای دیتابیس
 * ندارند. کش کوتاهمدت بار Functionها را روی ترافیک تکراری (crawlerها و
 * ناوبری کاربران) کم میکند؛ هنگام ویرایش کاتالوگ کش بلافاصله باطل میشود.
 */
export const CATALOG_TAG = "catalog";

export function getCachedProductListData(filters: ProductListFilters): Promise<ProductListData> {
  return unstable_cache(
    () => getProductListData(filters),
    ["product-list", JSON.stringify(filters)],
    { revalidate: 300, tags: [CATALOG_TAG] }
  )();
}

export function getCachedFilterNames(filters: ProductListFilters): Promise<FilterNames> {
  return unstable_cache(
    () => getFilterNames(filters),
    ["filter-names", JSON.stringify(filters)],
    { revalidate: 300, tags: [CATALOG_TAG] }
  )();
}

/** فهرست زیردسته‌های یک دسته؛ در هر بازدید صفحه تکرار نمی‌شود. */
export function getCachedSubcategories(
  parentId: string
): Promise<{ name: string; slug: string }[]> {
  return unstable_cache(
    () =>
      prisma.category.findMany({
        where: { parentId, active: true },
        select: { name: true, slug: true },
        orderBy: { order: "asc" },
      }),
    ["subcategories", parentId],
    { revalidate: 3600, tags: [CATALOG_TAG] }
  )();
}
