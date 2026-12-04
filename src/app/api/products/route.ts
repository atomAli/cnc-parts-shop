import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { normalizeFa } from "@/lib/search";
import { kWFromName } from "@/lib/kw";
import { getSearchCandidates, rankProducts } from "@/lib/search-catalog";
import { getAllCategoriesIndex, collectDescendantIds } from "@/lib/category-tree";
import { localImages } from "@/lib/local-images";

interface ProductRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number | null;
  discountPrice: number | null;
  stock: number;
  isMeter?: boolean | null;
category?: {
      id: string;
      slug: string;
      name: string;
      order?: number;
      parent?: { slug: string; name: string } | null;
    } | null;
  brand?: { id: string; slug: string; name: string } | null;
  images?: {
    id: string;
    url: string;
    alt: string | null;
    isPrimary: boolean;
    order?: number;
    productId?: string;
  }[];
}

function mapProduct(p: ProductRow) {
  const local = localImages(p.slug, true);
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description,
    price: p.price,
    discountPrice: p.discountPrice,
    subcategory: p.category?.slug || "",
    isMeter: p.isMeter ?? null,
    kW: kWFromName(p.name),
    categoryOrder: p.category?.order || 0,
    category: {
      id: p.category?.id || "",
      slug: p.category?.slug || "",
      name: p.category?.name || "",
      parentSlug: p.category?.parent?.slug || "",
      parentName: p.category?.parent?.name || "",
    },
    brand: p.brand
      ? { id: p.brand.id, slug: p.brand.slug, name: p.brand.name }
      : { id: "", slug: "", name: "" },
    images: (local ?? (p.images || [])).map((img) => ({
      id: img.id || "",
      url: img.url,
      alt: img.alt ?? "",
      isPrimary: img.isPrimary,
    })),
    stock: p.stock,
  };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const subcategory = searchParams.get("subcategory");
  const sub = searchParams.get("sub");
  const search = searchParams.get("search");
  const brand = searchParams.get("brand");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "12");

  const sort = searchParams.get("sort") || "newest";

  const subSlug = subcategory || sub;
  const skip = (page - 1) * limit;

  const where: Prisma.ProductWhereInput = { active: true };

  if (subSlug || category) {
    const slug = (subSlug || category) ?? "";
    const cat = await prisma.category.findUnique({ where: { slug }, select: { id: true } });
    if (cat) {
      const index = await getAllCategoriesIndex();
      where.categoryId = { in: [cat.id, ...collectDescendantIds(index, cat.id)] };
    }
  }

  if (brand) {
    where.brand = { slug: brand };
  }

  const nq = normalizeFa(search || "");

  if (nq) {
    const candidates = await getSearchCandidates(where);
    const ranked = rankProducts(nq, candidates);
    const total = ranked.length;
    const pageProducts = ranked.slice(skip, skip + limit).map((r) => r.product);

    // توضیحات در نتایج جستجو سنگین است؛ فقط برای همان صفحه خوانده میشود.
    const descriptions = pageProducts.length
      ? new Map(
          (
            await prisma.product.findMany({
              where: { id: { in: pageProducts.map((p) => p.id) } },
              select: { id: true, description: true },
            })
          ).map((p) => [p.id, p.description])
        )
      : new Map<string, string | null>();

    return NextResponse.json({
      products: pageProducts.map((p) =>
        mapProduct({ ...p, description: descriptions.get(p.id) ?? null })
      ),
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  }

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: { include: { parent: true } },
        brand: true,
        images: { where: { isPrimary: true }, take: 1 },
      },
      skip,
      take: limit,
      orderBy: sort === "updated" ? { updatedAt: "desc" } : { createdAt: "desc" },
    }),
    prisma.product.count({ where }),
  ]);

  return NextResponse.json({
    products: products.map(mapProduct),
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  });
}