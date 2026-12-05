import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { requireAdmin, unauthorized } from "@/lib/admin-auth";
import prisma from "@/lib/prisma";
import { recordPriceChange } from "@/lib/price-history";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (!session) return unauthorized();

  const { id } = await params;
  const product = await prisma.product.findUnique({
    where: { id },
    include: { category: true, brand: true, images: { orderBy: { order: "asc" } } },
  });

  if (!product) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(product);
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (!session) return unauthorized();

  const { id } = await params;
  const body = await req.json();

  const product = await prisma.product.update({
    where: { id },
    data: {
      name: body.name,
      description: body.description,
      price: body.price,
      discountPrice: body.discountPrice,
      stock: body.stock,
      sku: body.sku,
      isMeter: body.isMeter === null || body.isMeter === undefined || body.isMeter === ""
        ? null
        : body.isMeter === true || body.isMeter === "true",
      categoryId: body.categoryId,
      brandId: body.brandId,
      specifications: body.specifications ? JSON.stringify(body.specifications) : undefined,
      active: body.active,
      featured: body.featured,
      sourceUrl: body.sourceUrl || null,
    },
  });

  await recordPriceChange({
    productId: id,
    price: body.price,
    discountPrice: body.discountPrice ?? null,
  });

  if (body.images && Array.isArray(body.images)) {
    await prisma.productImage.deleteMany({ where: { productId: id } });
    if (body.images.length > 0) {
      await prisma.productImage.createMany({
        data: body.images.map((img: any, index: number) => ({
          productId: id,
          url: img.url,
          alt: img.alt || "",
          isPrimary: img.isPrimary ?? index === 0,
          order: index,
        })),
      });
    }
  }

  const updated = await prisma.product.findUnique({
    where: { id },
    include: { category: true, brand: true, images: { orderBy: { order: "asc" } } },
  });

  revalidateTag("catalog", "max");
  // صفحهٔ محصول حالا هفت روز کش می‌شود؛ ویرایش ادمین باید فوراً دیده شود.
  revalidatePath(`/products/${encodeURI(product.slug)}`);
  revalidatePath("/sitemap.xml");
  revalidatePath("/sitemap-images.xml");
  return NextResponse.json(updated);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdmin();
  if (!session) return unauthorized();

  const { id } = await params;
  const existing = await prisma.product.findUnique({
    where: { id },
    select: { slug: true },
  });

  const orderItemCount = await prisma.orderItem.count({ where: { productId: id } });
  if (orderItemCount > 0) {
    return NextResponse.json(
      { error: "این محصول در سفارشات استفاده شده و قابل حذف نیست" },
      { status: 400 }
    );
  }

  await prisma.productImage.deleteMany({ where: { productId: id } });
  await prisma.product.delete({ where: { id } });

  revalidateTag("catalog", "max");
  if (existing) revalidatePath(`/products/${encodeURI(existing.slug)}`);
  revalidatePath("/sitemap.xml");
  revalidatePath("/sitemap-images.xml");
  return NextResponse.json({ success: true });
}
