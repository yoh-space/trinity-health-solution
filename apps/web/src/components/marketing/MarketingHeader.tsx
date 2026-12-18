"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  ChevronDown,
  Globe,
  Menu,
  MessageCircle,
  PhoneCall,
  Smartphone,
  X,
} from "lucide-react";
import { ClientProfileMenu } from "@/components/common/ClientProfileMenu";
import { Wordmark } from "./Wordmark";
import { useMarketingLanguage } from "./MarketingLanguageContext";
import { marketingNavigation } from "./marketingNavigation";
import styles from "./MarketingHeader.module.css";

export function MarketingHeader() {
  const { language, t, toggleLanguage } = useMarketingLanguage();
  const pathname = usePathname();
  const home = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [contact, setContact] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [group, setGroup] = useState<string | null>(null);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const transparent = home && !scrolled;
  const links = marketingNavigation(t);

  function close() {
    setGroup(null);
    setMobile(false);
  }

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 15);
    update();
    window.addEventListener("scroll", update, { passive: true });
    const section = home ? document.getElementById("contact") : null;
    const observer = new IntersectionObserver(
      ([entry]) => setContact(entry.isIntersecting),
      { rootMargin: "-18% 0px -45%" },
    );
    if (section) observer.observe(section);
    const layout = window.matchMedia("(min-width: 1160px)");
    layout.addEventListener("change", close);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      layout.removeEventListener("change", close);
    };
  }, [home]);

  useEffect(() => {
    if (!mobile && !group) return;
    function dismiss(event: Event) {
      if (!header.current?.contains(event.target as Node)) close();
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [mobile, group]);

  const booking = (
    <Link
      href="/portal/consultations/new"
      onClick={close}
      className={styles.booking}
    >
      <Calendar size={17} aria-hidden />
      {t("Book Consultation", "የምክክር ቀጠሮ ይያዙ")}
    </Link>
  );

  function navigation(compact: boolean) {
    return (
      <ul className={styles.links}>
        {links.map(({ id, label, href, items }) => {
          const expanded = group === id;
          const panelId = `${compact ? "mobile" : "desktop"}-${id}`;
          const active =
            id === "contact"
              ? home && contact
              : pathname === href ||
                pathname.startsWith(href + "/") ||
                (id === "services" && pathname === "/ask-opal");
          return (
            <li
              key={id}
              className="relative"
              data-active={active}
              onBlur={(event) => {
                if (
                  !compact &&
                  expanded &&
                  !event.currentTarget.contains(event.relatedTarget)
                )
                  setGroup(null);
              }}
            >
              {items ? (
                <>
                  <button
                    type="button"
                    className={styles.item}
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={(event) => {
                      trigger.current = event.currentTarget;
                      setGroup(expanded ? null : id);
                    }}
                  >
                    {label}
                    <ChevronDown size={16} aria-hidden />
                  </button>
                  <div id={panelId} hidden={!expanded} className={styles.panel}>
                    {items.map(
                      ({ href: target, icon: Icon, label: title, detail }) => (
                        <Link key={target} href={target} onClick={close}>
                          <Icon size={20} strokeWidth={1.65} aria-hidden />
                          <span>
                            {title}
                            <small>{detail}</small>
                          </span>
                        </Link>
                      ),
                    )}
                    {id === "services" && (
                      <Link
                        href={href}
                        onClick={close}
                        className="border-t border-marketing-line"
                      >
                        {t("Explore all services", "ሁሉንም አገልግሎቶች ይመልከቱ")}
                        <ArrowRight size={16} aria-hidden />
                      </Link>
                    )}
                  </div>
                </>
              ) : (
                <Link
                  className={styles.item}
                  href={href}
                  onClick={close}
                  aria-current={
                    active
                      ? id === "contact"
                        ? "location"
                        : "page"
                      : undefined
                  }
                >
                  {label}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <header
      ref={header}
      lang={language}
      className={`${styles.header} ${home ? "-mb-[75px]" : ""} ${transparent ? "border-marketing-canvas/25 bg-transparent text-marketing-canvas" : "border-marketing-line bg-marketing-canvas text-marketing-forest"}`}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        if (group) {
          setGroup(null);
          trigger.current?.focus();
        } else if (mobile) {
          close();
          toggle.current?.focus();
        }
      }}
    >
      <nav
        aria-label={t("Main navigation", "ዋና ምናሌ")}
        className="mx-auto flex h-[74px] max-w-7xl items-center justify-between gap-1 px-3 sm:px-8 lg:px-12"
      >
        <div
          className={
            transparent ? "[&_img]:brightness-0 [&_img]:invert" : undefined
          }
          onFocus={close}
          onClick={close}
        >
          <Wordmark />
        </div>
        <div className={styles.desktop}>{navigation(false)}</div>
        <div className="flex items-center gap-1 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              close();
              toggleLanguage();
            }}
            className="flex min-h-10 cursor-pointer items-center gap-1.5 px-1 text-sm font-semibold hover:underline"
            aria-label={t("Switch to Amharic", "ወደ እንግሊዝኛ ይቀይሩ")}
          >
            <Globe size={16} aria-hidden className="hidden min-[390px]:block" />
            <span lang={t("am", "en")}>{t("አማርኛ", "English")}</span>
          </button>
          <div onFocus={close} onPointerDown={close}>
            <ClientProfileMenu />
          </div>
          <div className={styles.desktop}>{booking}</div>
          <button
            type="button"
            ref={toggle}
            aria-label={t("Navigation menu", "ምናሌ")}
            aria-expanded={mobile}
            aria-controls="mobile-navigation"
            className={styles.toggle}
            onClick={() => {
              setMobile(!mobile);
              setGroup(null);
            }}
          >
            {mobile ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
        </div>
        <div id="mobile-navigation" className={styles.drawer} hidden={!mobile}>
          {booking}
          {navigation(true)}
          <div className={styles.utilities}>
            <Link href="/ask-opal" onClick={close}>
              <MessageCircle size={18} aria-hidden />
              {t("Ask Opal", "ኦፓልን ይጠይቁ")}
            </Link>
            <Link href="/#mobile-app" onClick={close}>
              <Smartphone size={18} aria-hidden />
              {t("Download Android app", "የአንድሮይድ መተግበሪያን ያውርዱ")}
            </Link>
            <a href="tel:+251988720194" onClick={close}>
              <PhoneCall size={18} aria-hidden />
              {t("Call our care team", "ለጤና ቡድናችን ይደውሉ")}
              <strong>+251 98 872 0194</strong>
            </a>
            <a href="tel:952" onClick={close}>
              {t("National health hotline", "ብሔራዊ የጤና ስልክ")}
              <strong>952</strong>
            </a>
          </div>
        </div>
      </nav>
    </header>
  );
}
