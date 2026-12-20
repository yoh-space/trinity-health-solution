"use client";
import { ClientDialog } from "../common/ClientDialog";
import { BookOpen } from "lucide-react";
import { portalTab } from "./portalRoutes";
import { useStaffAccess } from "@/lib/useStaffAccess";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { useUser, useClerk } from "@clerk/nextjs";
import {
  Home,
  ClipboardList,
  PlusCircle,
  Calendar,
  User,
  ShieldCheck,
  LogOut,
  X,
  ChevronRight,
  ExternalLink,
} from "lucide-react";

interface ClientSidebarProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function ClientSidebar({
  onTabChange,
  mobileOpen,
  onCloseMobile,
}: ClientSidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab =
    pathname === "/portal/profile"
      ? "health"
      : pathname === "/portal/consultations/new"
        ? "new-request"
        : portalTab(searchParams.get("tab"));
  const isAdmin = useStaffAccess().role === "admin";
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();

  const displayName = user?.fullName || user?.firstName || "Client Account";
  const displayContact =
    user?.primaryEmailAddress?.emailAddress ||
    user?.primaryPhoneNumber?.phoneNumber ||
    "Your account";

  const navGroups = [
    {
      group: "My care",
      items: [
        {
          id: "overview",
          label: "Overview",
          icon: Home,
          href: "/portal",
          isTab: true,
        },
        {
          id: "requests",
          label: "Care requests",
          icon: ClipboardList,
          href: "/portal?tab=requests",
          isTab: true,
        },
        {
          id: "new-request",
          label: "Request care",
          icon: PlusCircle,
          href: "/portal/consultations/new",
          isTab: true,
        },
        {
          id: "appointments",
          label: "Appointments",
          icon: Calendar,
          href: "/portal?tab=appointments",
          isTab: true,
        },
      ],
    },
    {
      group: "Account",
      items: [
        {
          id: "saved",
          label: "Saved lessons",
          icon: BookOpen,
          href: "/portal?tab=saved",
          isTab: true,
        },
        {
          id: "health",
          label: "My health profile",
          icon: ShieldCheck,
          href: "/portal/profile",
          isTab: false,
        },
        {
          id: "profile",
          label: "My details",
          icon: User,
          href: "/portal?tab=profile",
          isTab: true,
        },
      ],
    },
  ];

  const handleNavClick = (item: (typeof navGroups)[0]["items"][0]) => {
    onCloseMobile();
    if (item.isTab && onTabChange) onTabChange(item.id);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white text-marketing-forest">
      <div>
        <div className="flex h-20 items-center justify-between border-b border-marketing-line px-5">
          <Link
            href="/"
            onClick={onCloseMobile}
            aria-label="Trinity Health Solution home"
          >
            <Image
              src="/images/logo-trinity-web.png"
              alt="Trinity Health Solution Logo"
              width={160}
              height={50}
              priority
              className="h-12 w-auto object-contain"
            />
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            className="grid size-8 place-items-center rounded-lg border border-marketing-line text-marketing-muted hover:bg-marketing-sage lg:hidden"
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
        </div>

        <div className="px-4 pt-3 pb-1">
          <div className="rounded-xl border border-marketing-line bg-marketing-sage px-3.5 py-2">
            <p className="text-[11px] font-bold text-marketing-muted">
              My care space
            </p>
          </div>
        </div>

        <nav className="max-h-[calc(100vh-175px)] space-y-6 overflow-y-auto p-4">
          {navGroups.map((group) => (
            <div key={group.group}>
              <p className="px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-marketing-muted">
                {group.group}
              </p>
              <div className="mt-2 space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = currentTab === item.id;
                  return (
                    <Link
                      key={item.id}
                      aria-current={active ? "page" : undefined}
                      href={item.href}
                      onClick={() => handleNavClick(item)}
                      className={`group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                        active
                          ? "bg-marketing-primary text-white shadow-xs"
                          : "text-marketing-muted hover:bg-marketing-sage hover:text-marketing-forest"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon
                          size={16}
                          className={
                            active ? "text-white" : "text-marketing-primary"
                          }
                        />
                        <span>{item.label}</span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          {isAdmin && (
            <div className="border-t border-marketing-line pt-4">
              <Link
                href="/admin"
                onClick={onCloseMobile}
                className="flex items-center justify-between rounded-xl bg-marketing-sage px-3.5 py-2.5 text-xs font-bold text-marketing-primary hover:bg-marketing-sage"
              >
                <span className="flex items-center gap-2.5">
                  <ShieldCheck size={16} />
                  Admin workspace
                </span>
                <ChevronRight size={14} />
              </Link>
            </div>
          )}
        </nav>
      </div>

      <div className="border-t border-marketing-line bg-marketing-sage p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {user?.imageUrl ? (
              <Image
                unoptimized
                width={36}
                height={36}
                src={user.imageUrl}
                alt={displayName}
                className="size-9 rounded-full object-cover ring-1 ring-marketing-primary"
              />
            ) : (
              <div className="grid size-9 place-items-center rounded-full bg-marketing-primary text-xs font-bold text-white">
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-marketing-forest">
                {isLoaded ? displayName : "Loading account"}
              </p>
              <p className="truncate text-[10px] text-marketing-muted">
                {displayContact}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => signOut({ redirectUrl: "/" })}
            className="grid size-8 shrink-0 place-items-center rounded-lg border border-marketing-line text-marketing-muted hover:border-marketing-line hover:bg-marketing-sage"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-marketing-line lg:block">
        {sidebarContent}
      </aside>
      {mobileOpen && (
        <ClientDialog drawer label="Care navigation" onClose={onCloseMobile}>
          {sidebarContent}
        </ClientDialog>
      )}
    </>
  );
}
