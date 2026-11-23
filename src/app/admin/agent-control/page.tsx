import { ExternalLink } from "lucide-react";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";

const AGENT_URL = "https://agent.shik.app/";

export default async function AdminAgentControlPage() {
  if (!(await requireAdmin())) redirect("/auth/login");

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">کنترل ایجنت</h1>

      <div className="bg-white rounded-xl shadow-sm border p-6 space-y-4">
        <p className="text-sm text-gray-600">
          از این بخش میتوانید به رابط کنترل ایجنت دسترسی پیدا کنید. این صفحه تنها برای ادمین سایت قابل دسترس است.
        </p>

        <div className="border border-gray-200 rounded-lg p-4 space-y-1">
          <div className="text-xs text-gray-500">آدرس ایجنت</div>
          <a
            href={AGENT_URL}
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className="text-sm text-blue-700 hover:text-blue-800 break-all"
          >
            {AGENT_URL}
          </a>
        </div>

        <a
          href={AGENT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <ExternalLink size={18} />
          ورود به ایجنت
        </a>
      </div>
    </div>
  );
}
