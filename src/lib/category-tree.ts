import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";

type CategoryRow = { id: string; parentId: string | null };

function buildIndex(all: CategoryRow[]): Map<string, string[]> {
  const childrenByParent = new Map<string, string[]>();
  for (const c of all) {
    if (!c.parentId) continue;
    const arr = childrenByParent.get(c.parentId) ?? [];
    arr.push(c.id);
    childrenByParent.set(c.parentId, arr);
  }
  return childrenByParent;
}

export async function getAllCategoriesIndex(): Promise<Map<string, string[]>> {
  const all = await prisma.category.findMany({ select: { id: true, parentId: true } });
  return buildIndex(all);
}

// کش فقط ردیف‌های خام را نگه می‌دارد؛ Map بعد از سریالایز شدن به آبجکت ساده
// تبدیل می‌شود، بنابراین ساخت Map را بعد از خواندن کش انجام می‌دهیم.
const getCachedCategoryRows = unstable_cache(
  () => prisma.category.findMany({ select: { id: true, parentId: true } }),
  ["categories-index-rows"],
  { revalidate: 3600, tags: ["catalog"] }
);

/** درخت دستهها کم تغییر میکند؛ کش یکساعته مانع تکرار کوئری در هر درخواست میشود. */
export async function getCachedCategoriesIndex(): Promise<Map<string, string[]>> {
  return buildIndex(await getCachedCategoryRows());
}

export function collectDescendantIds(childrenByParent: Map<string, string[]>, rootId: string): string[] {
  const out: string[] = [];
  // محافظت در برابر رکوردهایی که parentId=self دارند (جلوگیری از حلقهٔ بیپایان).
  const visited = new Set<string>([rootId]);
  const queue = [rootId];
  while (queue.length) {
    const cur = queue.pop()!;
    for (const id of childrenByParent.get(cur) ?? []) {
      if (visited.has(id)) continue;
      visited.add(id);
      out.push(id);
      queue.push(id);
    }
  }
  return out;
}