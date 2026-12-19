"use client";
import { useStaffAccess } from "@/lib/useStaffAccess";

import { useState, useRef, useEffect } from "react";
import { useUser, useClerk } from "@clerk/nextjs";
import Link from "next/link";
import Image from "next/image";
import {
  User,
  LogOut,
  ChevronDown,
  LayoutDashboard,
  ClipboardList,
  Calendar,
  Bookmark,
  Settings,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { useMarketingLanguage } from "@/components/marketing/MarketingLanguageContext";

export function ClientProfileMenu() {
  const isAdmin = useStaffAccess().role === "admin";
  const { user, isSignedIn, isLoaded } = useUser();
  const { signOut, openUserProfile, openSignIn } = useClerk();
  const { language, t } = useMarketingLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!isLoaded) {
    return (
      <div className="h-9 w-24 animate-pulse rounded-full bg-marketing-sage" />
    );
  }

  // If NOT signed in: Display prominent Sign In Tab
  if (!isSignedIn || !user) {
    return (
      <>
        <button
          type="button"
          onClick={() =>
            openSignIn({
              fallbackRedirectUrl: "/portal",
              signUpFallbackRedirectUrl: "/portal",
            })
          }
          className="flex items-center gap-2 rounded-full border border-marketing-line bg-marketing-canvas px-3.5 py-1.5 text-xs font-bold text-marketing-primary shadow-2xs transition hover:border-marketing-primary hover:bg-marketing-sage active:scale-95"
          title={t("Sign in with Google or phone", "በጉግል ወይም በስልክ ይግቡ")}
        >
          <div className="flex size-5 items-center justify-center rounded-full bg-marketing-sage text-marketing-primary">
            <User size={13} />
          </div>
          <span>{language === "am" ? "ግባ" : "Sign In"}</span>
        </button>
      </>
    );
  }

  // User is signed in: Check if admin

  const displayName = user.fullName || user.firstName || t("Client", "ደንበኛ");
  const displayContact =
    user.primaryEmailAddress?.emailAddress ||
    user.primaryPhoneNumber?.phoneNumber ||
    t("Verified Client", "የተረጋገጠ ደንበኛ");

  return (
    <div
      className="relative"
      ref={menuRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setMenuOpen(false);
      }}
      onKeyDown={(event) => {
        if (menuOpen && event.key === "Escape") {
          event.stopPropagation();
          setMenuOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      {/* Profile Trigger Button */}
      <button
        type="button"
        ref={trigger}
        onClick={() => setMenuOpen(!menuOpen)}
        className="flex items-center gap-2 rounded-full border border-marketing-line bg-marketing-canvas p-1 pr-2.5 text-xs font-semibold text-marketing-forest shadow-2xs transition hover:border-marketing-primary hover:bg-marketing-sage active:scale-98"
        aria-expanded={menuOpen}
        aria-label={t("Client profile menu", "የመለያ ምናሌ")}
      >
        {/* Avatar */}
        {user.imageUrl ? (
          <Image
            unoptimized
            width={28}
            height={28}
            src={user.imageUrl}
            alt={displayName}
            className="size-7 rounded-full object-cover ring-1 ring-marketing-line"
          />
        ) : (
          <div className="flex size-7 items-center justify-center rounded-full bg-marketing-primary text-[11px] font-bold text-marketing-canvas">
            {displayName.charAt(0).toUpperCase()}
          </div>
        )}

        <div className="hidden flex-col items-start text-left sm:flex">
          <span className="max-w-[100px] truncate font-bold text-marketing-forest">
            {user.firstName || t("Client", "ደንበኛ")}
          </span>
        </div>

        <ChevronDown
          size={14}
          className={`text-marketing-muted transition-transform duration-200 ${
            menuOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Profile Options Modal / Dropdown */}
      {menuOpen && (
        <div className="absolute -right-12 sm:right-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto origin-top-right rounded-2xl border border-marketing-line bg-marketing-canvas p-2 shadow-xl ring-1 ring-marketing-forest/5 z-50 motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 duration-150">
          {/* User Header Summary */}
          <div className="border-b border-marketing-sage p-3 pb-3.5">
            <div className="flex items-center gap-3">
              {user.imageUrl ? (
                <Image
                  unoptimized
                  width={44}
                  height={44}
                  src={user.imageUrl}
                  alt={displayName}
                  className="size-11 rounded-full object-cover ring-2 ring-marketing-primary/20"
                />
              ) : (
                <div className="flex size-11 items-center justify-center rounded-full bg-marketing-primary text-base font-bold text-marketing-canvas shadow-xs">
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-marketing-forest">
                  {displayName}
                </p>
                <p className="truncate text-[11px] text-marketing-muted">
                  {displayContact}
                </p>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-marketing-primary" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-marketing-forest">
                    {isAdmin
                      ? t("Admin & Client", "አስተዳዳሪ እና ደንበኛ")
                      : t("Verified Client", "የተረጋገጠ ደንበኛ")}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Option Items */}
          <div className="py-1.5 space-y-0.5">
            {/* 1. My Dashboard */}
            <Link
              href="/portal"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-marketing-forest transition hover:bg-marketing-sage hover:text-marketing-forest"
            >
              <LayoutDashboard size={15} className="text-marketing-primary" />
              <div className="flex flex-1 items-center justify-between">
                <span>
                  {language === "am" ? "የተገልጋይ ፖርታል ዳሽቦርድ" : "My Dashboard"}
                </span>
              </div>
            </Link>

            {/* 2. My Care Requests */}
            <Link
              href="/portal?tab=requests"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-marketing-forest transition hover:bg-marketing-sage hover:text-marketing-forest"
            >
              <ClipboardList size={15} className="text-marketing-primary" />
              <span>
                {language === "am" ? "የእኔ የጤና ጥያቄዎች" : "My Care Requests"}
              </span>
            </Link>

            {/* 3. My Profile */}
            <Link
              href="/portal?tab=profile"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-marketing-forest transition hover:bg-marketing-sage hover:text-marketing-forest"
            >
              <User size={15} className="text-marketing-primary" />
              <span>
                {language === "am" ? "የእኔ ፕሮፋይል" : "Profile & Health Info"}
              </span>
            </Link>

            {/* 4. Appointments */}
            <Link
              href="/portal?tab=appointments"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-marketing-forest transition hover:bg-marketing-sage hover:text-marketing-forest"
            >
              <Calendar size={15} className="text-marketing-primary" />
              <span>{language === "am" ? "የቀጠሮ ቀናት" : "My Appointments"}</span>
            </Link>

            <Link
              href="/portal/saved"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-marketing-forest hover:bg-marketing-sage"
            >
              <Bookmark
                size={15}
                aria-hidden
                className="text-marketing-primary"
              />
              <span>{t("Saved Lessons", "የተቀመጡ ትምህርቶች")}</span>
            </Link>

            {/* 5. Account Settings (Clerk profile modal) */}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                openUserProfile();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-marketing-forest transition hover:bg-marketing-sage hover:text-marketing-forest"
            >
              <Settings size={15} className="text-marketing-primary" />
              <span>
                {language === "am" ? "የመለያ ቅንብሮች" : "Account & Security"}
              </span>
            </button>

            {/* 6. Admin Desk shortcut if admin */}
            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-marketing-primary bg-marketing-sage transition hover:bg-marketing-sage"
              >
                <ShieldCheck size={15} className="text-marketing-primary" />
                <div className="flex flex-1 items-center justify-between">
                  <span>
                    {language === "am" ? "የአስተዳዳሪ ዴስክ" : "Admin Operations"}
                  </span>
                  <ArrowRight size={12} />
                </div>
              </Link>
            )}
          </div>

          {/* Divider */}
          <div className="border-t border-marketing-sage pt-1 mt-1">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                signOut({ redirectUrl: "/" });
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-marketing-alert transition hover:bg-marketing-ivory"
            >
              <LogOut size={15} />
              <span>{language === "am" ? "ውጣ" : "Sign Out"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
