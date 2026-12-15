import { t } from "../lib/i18n";
import type { ReactNode } from "react";
import { Toaster } from "sonner";
import { isDemo } from "../services/demo";
import { usersService } from "../services/users";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import MobileNav from "../components/MobileNav";

export default function Layout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col h-dvh overflow-hidden bg-stone-50">
      {isDemo() && (
        <aside className="flex shrink-0 items-center justify-center gap-4 bg-teal-50 px-4 py-2 text-sm text-teal-900">
          <span><strong>{t("Demo")}</strong> {t("· Changes clear when you exit or close this tab.")}</span>
          <button
            className="shrink-0 cursor-pointer font-semibold underline underline-offset-2"
            onClick={async () => {
              await usersService.logout();
              navigate("/", { replace: true });
            }}
          >
            {t("Exit demo")}
          </button>
        </aside>
      )}
      <Header />
      <section className="flex flex-1 overflow-hidden relative">
        {/* Desktop sidebar. On mobile the bottom nav takes its place. */}
        <div className="hidden md:flex">
          <Sidebar />
        </div>

        <article className="flex-1 flex flex-col overflow-hidden bg-white md:rounded-tl-4xl md:shadow-brand md:border-l md:border-t md:border-stone-100">
          {children}
        </article>
      </section>
      <MobileNav />
      <Toaster richColors position="bottom-right" />
    </div>
  );
}
