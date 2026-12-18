"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { MarketingHeader } from "./MarketingHeader";
import { MarketingFooter } from "./MarketingFooter";
import {
  MarketingLanguageProvider,
  useMarketingLanguage,
} from "./MarketingLanguageContext";
import { display, ethiopic } from "./marketingFonts";
import { FloatingOpalChat } from "@/components/chat/FloatingOpalChat";
import { FloatingTelegramButton } from "@/components/common/FloatingTelegramButton";
import { BackToTopButton } from "@/components/common/BackToTopButton";
import "./guide.css";

function Frame({
  children,
  chat,
}: {
  children: React.ReactNode;
  chat: boolean;
}) {
  const { language } = useMarketingLanguage();
  return (
    <div
      lang={language}
      className={`bg-marketing-canvas text-marketing-forest ${display.variable} ${ethiopic.variable}`}
    >
      <MarketingHeader />
      <main className="guide">{children}</main>
      <MarketingFooter />
      {!chat && (
        <>
          <FloatingTelegramButton />
          <FloatingOpalChat />
        </>
      )}
      <BackToTopButton />
    </div>
  );
}
export function Guide({
  children,
  chat = false,
}: {
  children: React.ReactNode;
  chat?: boolean;
}) {
  return (
    <MarketingLanguageProvider>
      <Frame chat={chat}>{children}</Frame>
    </MarketingLanguageProvider>
  );
}
export function Intro({
  title,
  copy,
  image,
  portrait = false,
  children,
}: {
  title: string;
  copy: string;
  image?: string;
  portrait?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className={portrait ? "bg-marketing-sage" : "bg-marketing-ivory"}>
      <div
        className={`wrap grid items-center gap-8 ${image ? "md:grid-cols-[1.2fr_1fr]" : ""}`}
      >
        <div>
          <h1>{title}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-marketing-muted">
            {copy}
          </p>
          {children && <div className="row mt-6">{children}</div>}
        </div>
        {image && (
          <Image
            priority
            width={720}
            height={480}
            sizes="(max-width:767px) 100vw, 44vw"
            src={`/images/${image}`}
            alt=""
            className={
              portrait
                ? "mx-auto h-80 w-auto object-contain md:h-96"
                : "aspect-[3/2] w-full rounded-xl object-cover"
            }
          />
        )}
      </div>
    </div>
  );
}
export function Booking() {
  const { t } = useMarketingLanguage();
  return (
    <Link className="action" href="/portal/consultations/new">
      {t("Book consultation", "የምክክር ቀጠሮ ይያዙ")} <ArrowUpRight size={18} />
    </Link>
  );
}
