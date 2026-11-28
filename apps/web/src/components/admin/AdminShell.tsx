"use client";

import { useState, ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { useUser } from "@clerk/nextjs";
import { Menu } from "lucide-react";
import { AdminSidebar } from "./AdminSidebar";
import { NotificationBell } from "@/components/common/NotificationBell";

export function AdminShell({
  children,
  activeTab,
  onTabChange,
}: {
  children: ReactNode;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
}) {
  const { user, isLoaded } = useUser();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  if (!isLoaded || user?.publicMetadata?.role !== "admin") {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f7faf6] px-6 text-center text-[#163826]">
        <div className="max-w-md rounded-2xl border border-[#dbe7da] bg-white p-8 shadow-sm">
          <h1 className="text-lg font-bold">{isLoaded ? "Administrator access required" : "Checking administrator access"}</h1>
          <p className="mt-2 text-sm text-[#637769]">
            {isLoaded
              ? "Your account is signed in but is not assigned the administrator role."
              : "Please wait while we confirm your administrator role."}
          </p>
          {isLoaded && (
            <Link href="/" className="mt-5 inline-flex rounded-xl bg-[#1c573e] px-4 py-2 text-sm font-semibold text-white">
              Return to Trinity Health Solution
            </Link>
          )}
        </div>
      </div>
    );
  }

  const getBreadcrumbTitle = (tab?: string) => {
    if (!tab || tab === "overview") return "Overview";
    if (tab === "roster") return "Manage Team";
    if (tab === "triage") return "Care Triage Queue";
    if (tab === "services-studio") return "Services Studio";
    if (tab === "products-studio") return "Products Studio";
    if (tab === "curriculum") return "Curriculum Studio";
    if (tab === "appointments") return "Consultations";
    return tab.replace("-", " ");
  };

  return (
    <div className="min-h-screen bg-[#f7faf6] text-[#163826]">
      {/* Persistent Sidebar */}
      <AdminSidebar
        activeTab={activeTab}
        onTabChange={onTabChange}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Main Workspace Frame (offset for sidebar on large screens) */}
      <div className="flex flex-col lg:pl-64">
        {/* Top Navbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#dce6dc] bg-white/90 px-5 backdrop-blur-md sm:px-8 lg:px-10">
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger */}
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="grid size-9 place-items-center rounded-xl border border-[#d2ddd0] bg-white text-[#2a4c37] lg:hidden"
              aria-label="Open sidebar navigation"
            >
              <Menu size={18} />
            </button>

            {/* Mobile Logo Image */}
            <Link href="/" className="flex items-center lg:hidden" aria-label="Trinity Health Solution home">
              <Image
                src="/images/logo-trinity-web.png"
                alt="Trinity Health Solution Logo"
                width={110}
                height={32}
                priority
                className="h-8 w-auto object-contain"
              />
            </Link>

            {/* Breadcrumb / Title */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#546b5d]">
                Trinity Admin
              </span>
              <span className="text-[#c1cdc0]">/</span>
              <span className="text-xs font-bold capitalize text-[#1a3a28]">
                {getBreadcrumbTitle(activeTab)}
              </span>
            </div>
          </div>
          <NotificationBell scope="admin" />
        </header>

        {/* Content Body */}
        <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
