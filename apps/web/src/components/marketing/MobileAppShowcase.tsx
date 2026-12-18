"use client";

import { useState } from "react";
import Image from "next/image";
import { Download, QrCode, ExternalLink } from "lucide-react";
import { useMarketingLanguage } from "./MarketingLanguageContext";
import { ReleaseQrCode } from "./ReleaseQrCode";

const LATEST_RELEASE_APK_URL =
  "https://github.com/yoh-space/trinity-health-solution/releases/latest/download/trinity-health-release.apk";
const ALL_RELEASES_URL =
  "https://github.com/yoh-space/trinity-health-solution/releases";

export function MobileAppShowcase() {
  const { language, t } = useMarketingLanguage();

  const screens = [
    { id: "home", label: t("Home", "ዋና ገጽ") },
    { id: "learn", label: t("Lessons", "ትምህርቶች") },
    { id: "food", label: t("Food", "ምግብ") },
  ];
  const [selected, setSelected] = useState(0);
  const screen = screens[selected];
  return (
    <section
      id="mobile-app"
      lang={language}
      className="bg-marketing-forest text-marketing-ivory"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 sm:px-8 md:grid-cols-[3fr_2fr] lg:px-12">
        <div className="max-w-xl">
          <h2>
            {t(
              "Health in your hands. Even without internet.",
              "የጤና እውቀት በእጅዎ። ያለ ኢንተርኔት ግንኙነትም ጭምር።",
            )}
          </h2>

          <p className="mt-4 text-base leading-7 text-marketing-ivory/85">
            {t(
              "Read lessons without internet, find family-friendly meal ideas, and ask Opal health questions in Amharic or English.",
              "ያለ ኢንተርኔት ትምህርቶችን ያንብቡ፣ ለቤተሰብ የሚሆኑ የምግብ ሀሳቦችን ያግኙ፣ እና ኦፓልን በአማርኛ ወይም በእንግሊዝኛ ይጠይቁ።",
            )}
          </p>

          {/* Spec Highlights Grid */}

          <div className="mt-8 flex flex-wrap items-center gap-5">
            <a
              href={LATEST_RELEASE_APK_URL}
              className="inline-flex items-center gap-3 rounded-lg bg-marketing-honey px-5 py-4 font-semibold text-marketing-forest hover:bg-marketing-wheat"
            >
              <Download size={18} aria-hidden />
              {t("Download the Android app", "የአንድሮይድ መተግበሪያን ያውርዱ")}
            </a>
            <a
              href={ALL_RELEASES_URL}
              className="inline-flex items-center gap-2 py-3 hover:underline"
            >
              {t("Other versions", "ሌሎች ስሪቶች")}
              <ExternalLink aria-hidden size={16} />
            </a>
          </div>
          <p className="mt-3 text-sm text-marketing-ivory/80">
            {t(
              "About 52 MB · Android 7.0 or later",
              "ወደ 52 ሜጋባይት · አንድሮይድ 7.0 ወይም ከዚያ በኋላ",
            )}
          </p>
          <details className="mt-6">
            <summary className="flex w-fit items-center gap-3 py-3 text-marketing-wheat hover:underline">
              <QrCode aria-hidden size={20} />
              {t("Scan to download", "ለማውረድ ይቃኙ")}
            </summary>
            <div className="w-48">
              <ReleaseQrCode />
            </div>
          </details>
        </div>
        <figure className="mx-auto flex flex-col items-center gap-5">
          <Image
            key={screen.id}
            width={1080}
            height={2400}
            sizes="216px"
            className="w-54 rounded-[1.6rem] border-4 border-marketing-ivory/30"
            src={`/images/app-screen-${screen.id}.png`}
            alt={
              t("Trinity app preview", "የትሪኒቲ መተግበሪያ") + " · " + screen.label
            }
          />
          <figcaption className="flex flex-wrap justify-center gap-2">
            {screens.map(({ id, label }, index) => (
              <button
                key={id}
                type="button"
                aria-pressed={index === selected}
                onClick={() => setSelected(index)}
                className="min-h-11 cursor-pointer border-b-2 border-transparent px-3 text-sm hover:text-marketing-wheat aria-pressed:border-marketing-honey aria-pressed:text-marketing-wheat"
              >
                {label}
              </button>
            ))}
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
