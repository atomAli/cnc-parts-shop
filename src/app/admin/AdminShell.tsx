"use client";

import { useSession } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Users,
  Award,
  Image,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  BadgeDollarSign,
  FileText,
  Receipt,
  BookOpen,
  PenLine,
  Bot,
} from "lucide-react";
import { signOut } from "next-auth/react";
import type { LucideIcon } from "lucide-react";

type MenuItem = { href: string; label: string; icon: LucideIcon; accent?: boolean };

const menuItems: MenuItem[] = [
  { href: "/admin", label: "داشبورد", icon: LayoutDashboard },
  // حسابداری: دکمهٔ اختصاصیِ سبز تا از بقیهٔ آیتم‌ها جدا باشد
  { href: "/admin/accounting-new", label: "حسابداری", icon: BookOpen, accent: true },
  { href: "/admin/products", label: "محصولات", icon: Package },
  { href: "/admin/prices", label: "مدیریت قیمت", icon: BadgeDollarSign },
  { href: "/admin/categories", label: "دسته‌بندی‌ها", icon: FolderTree },
  { href: "/admin/brands", label: "برندها", icon: Award },
  { href: "/admin/pre-invoices", label: "مدیریت فاکتورها", icon: FileText },
  { href: "/admin/invoices", label: "ثبت فاکتور", icon: Receipt },
  { href: "/admin/users", label: "کاربران", icon: Users },
  { href: "/admin/banners", label: "بنرها", icon: Image },
  { href: "/admin/blog", label: "وبلاگ", icon: PenLine },
  { href: "/admin/agent-control", label: "کنترل ایجنت", icon: Bot },
];

function navClass(item: MenuItem, isActive: boolean) {
  if (item.accent) {
    return isActive ? "bg-green-600 text-white" : "bg-green-800 text-white hover:bg-green-700";
  }
  return isActive
    ? "bg-blue-600 text-white"
    : "text-gray-400 hover:bg-gray-800 hover:text-white";
}

function PendingBadge({ count, active }: { count: number | null; active: boolean }) {
  if (!count || count <= 0) return null;
  return (
    <span
      className={
        "mr-auto min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center " +
        (active ? "bg-white text-blue-600" : "bg-red-500 text-white")
      }
    >
      {count.toLocaleString("fa-IR")}
    </span>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingInvoices, setPendingInvoices] = useState<number | null>(null);

  useEffect(() => {
    if (!session || (session.user as any)?.role !== "ADMIN") return;
    const load = () => {
      fetch("/api/admin/invoices/stats")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d) setPendingInvoices(d.byStatus.PENDING); })
        .catch(() => {});
    };
    load();
    const timer = setInterval(load, 300000);
    return () => clearInterval(timer);
  }, [session]);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login");
    }
    if (session && (session.user as any)?.role !== "ADMIN") {
      router.push("/");
    }
  }, [session, status, router]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!session || (session.user as any)?.role !== "ADMIN") {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-gray-900 text-white print:hidden">
        <div className="p-4 border-b border-gray-800">
          <Link href="/admin" className="flex items-center gap-2">
            <div className="bg-blue-600 text-white px-3 py-2 rounded-lg font-bold text-xl">
              CNC
            </div>
            <div>
              <div className="font-bold">پنل مدیریت</div>
              <div className="text-xs text-gray-400">فروشگاه قطعات</div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {menuItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${navClass(item, isActive)}`}
              >
                <item.icon size={20} />
                <span>{item.label}</span>
                {item.href === "/admin/pre-invoices" && (
                  <PendingBadge count={pendingInvoices} active={isActive} />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-800">
          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:bg-gray-800 hover:text-white w-full transition-colors"
          >
            <LogOut size={20} />
            <span>خروج</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="absolute right-0 top-0 h-full w-64 bg-gray-900 text-white print:hidden">
            <div className="p-4 flex items-center justify-between border-b border-gray-800">
              <Link href="/admin" className="flex items-center gap-2">
                <div className="bg-blue-600 text-white px-2 py-1 rounded-lg font-bold">
                  CNC
                </div>
                <span className="font-bold">مدیریت</span>
              </Link>
              <button onClick={() => setSidebarOpen(false)}>
                <X size={24} />
              </button>
            </div>

            <nav className="p-4 space-y-1">
              {menuItems.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${navClass(item, isActive)}`}
                  >
                    <item.icon size={20} />
                    <span>{item.label}</span>
                    {item.href === "/admin/pre-invoices" && (
                      <PendingBadge count={pendingInvoices} active={isActive} />
                    )}
                  </Link>
                );
              })}
            </nav>

            <div className="p-4 border-t border-gray-800">
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-gray-400 hover:bg-gray-800 hover:text-white w-full"
              >
                <LogOut size={20} />
                <span>خروج</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="bg-white shadow-sm h-16 flex items-center justify-between px-4 lg:px-6 print:hidden">
          <button
            className="lg:hidden p-2 hover:bg-gray-100 rounded-lg"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={24} />
          </button>

          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="text-sm text-gray-600 hover:text-blue-600 flex items-center gap-1"
            >
              مشاهده سایت
              <ChevronLeft size={16} />
            </Link>
            <div className="text-sm text-gray-600">
              {session.user?.name || "ادمین"}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 overflow-auto print:p-0 print:overflow-visible">{children}</main>
      </div>
    </div>
  );
}
