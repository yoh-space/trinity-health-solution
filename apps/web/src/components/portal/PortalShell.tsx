"use client";
import { useEffect } from "react";

import { useState, ReactNode, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { Menu } from "lucide-react";
import { ClientSidebar } from "./ClientSidebar";
import { ClientProfileMenu } from "@/components/common/ClientProfileMenu";
import { NotificationBell } from "@/components/common/NotificationBell";
import { MarketingLanguageProvider } from "@/components/marketing/MarketingLanguageContext";

function PortalHeader({ onOpenMobile }: { onOpenMobile: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab") || "overview";

  const getTitle = () => {
    if (pathname === "/portal/profile") return "Health profile";
    if (pathname.includes("/appointments") || tab === "appointments")
      return "Appointments & Visits";
    if (pathname.includes("/consultations/new") || tab === "new-request")
      return "Send a question";
    if (pathname.includes("/saved") || tab === "saved")
      return "Saved Curriculum Guides";
    if (tab === "requests") return "My Care Requests";
    if (tab === "profile") return "My Profile & Settings";
    return "Care Space Overview";
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-marketing-line bg-white/95 px-5 backdrop-blur-md sm:px-8 lg:px-10">
      <div className="flex items-center gap-3">
        {/* Mobile Hamburger Toggle */}
        <button
          type="button"
          onClick={onOpenMobile}
          className="grid size-9 place-items-center rounded-xl border border-marketing-line bg-white text-marketing-muted transition hover:bg-marketing-sage lg:hidden"
          aria-label="Open portal navigation"
        >
          <Menu size={18} />
        </button>

        {/* Mobile Header Logo */}
        <Link
          href="/"
          className="flex items-center lg:hidden"
          aria-label="Trinity Health Solution home"
        >
          <Image
            src="/images/logo-trinity-web.png"
            alt="Trinity Health Solution Logo"
            width={110}
            height={32}
            priority
            className="h-8 w-auto object-contain"
          />
        </Link>

        {/* Breadcrumb Navigation */}
        <div className="hidden items-center gap-2 text-xs md:flex">
          <Link
            href="/portal"
            className="font-bold text-marketing-primary hover:underline"
          >
            Client Portal
          </Link>
          <span className="text-marketing-muted">/</span>
          <span className="font-semibold text-marketing-muted">
            {getTitle()}
          </span>
        </div>
      </div>

      {/* Client profile menu */}
      <div className="flex items-center gap-3">
        <NotificationBell scope="client" />
        <ClientProfileMenu />
      </div>
    </header>
  );
}

export function PortalShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    const desktop = matchMedia("(min-width:1024px)");
    function close() {
      if (desktop.matches) setMobileOpen(false);
    }
    desktop.addEventListener("change", close);
    return () => desktop.removeEventListener("change", close);
  }, []);

  return (
    <MarketingLanguageProvider>
      <div className="client-portal min-h-screen bg-marketing-sage text-marketing-forest">
        {/* Left Sidebar */}
        <Suspense fallback={null}>
          <ClientSidebar
            mobileOpen={mobileOpen}
            onCloseMobile={() => setMobileOpen(false)}
          />
        </Suspense>

        {/* Main Workspace Frame (offset by sidebar on desktop) */}
        <div className="flex flex-col lg:pl-64">
          <Suspense
            fallback={
              <div className="h-16 border-b border-marketing-line bg-white" />
            }
          >
            <PortalHeader onOpenMobile={() => setMobileOpen(true)} />
          </Suspense>

          <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
            {children}
          </main>
        </div>
      </div>
    </MarketingLanguageProvider>
  );
}
