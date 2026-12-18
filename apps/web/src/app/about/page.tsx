"use client";
import Link from "next/link";
import { Booking, Guide, Intro } from "@/components/marketing/Guide";
import { ContactSection } from "@/components/marketing/ContactSection";
import { useMarketingLanguage } from "@/components/marketing/MarketingLanguageContext";
function Story() {
  const { t } = useMarketingLanguage();
  return (
    <>
      <Intro
        title={t("Rooted in Bahir Dar. Here for families.", "ከባህር ዳር ለቤተሰቦች።")}
        copy={t(
          "Trinity Health Solution brings maternal care, child feeding guidance and practical nutrition education together for families across Ethiopia.",
          "ትሪኒቲ ሄልዝ ሶሉሽን ለኢትዮጵያ ቤተሰቦች የእናቶች እንክብካቤ፣ የህፃናት አመጋገብ ምክርና ተግባራዊ ትምህርት ያቀርባል።",
        )}
        image="maternal-care-hero.png"
        portrait
      >
        <Booking />
        <a className="more" href="#contact">
          {t("Contact us", "ያግኙን")}
        </a>
      </Intro>
      <div className="wrap grid gap-10 md:grid-cols-2">
        <h2>
          {t(
            "Our work starts with everyday questions.",
            "ሥራችን የሚጀምረው ከዕለት ተዕለት ጥያቄዎች ነው።",
          )}
        </h2>
        <div className="stack">
          <p>
            {t(
              "What can I cook with the food I have? When should I ask for help with breastfeeding? Our aim is to make answers easy to understand in Amharic and English, and to help families reach a care team when they need one.",
              "ባለኝ ምግብ ምን ላዘጋጅ? ጡት በማጥባት ረገድ መቼ ድጋፍ ልጠይቅ? ዓላማችን በአማርኛና በእንግሊዝኛ ግልጽ መልስ ማቅረብና ቤተሰቦችን ከጤና ባለሙያ ጋር ማገናኘት ነው።",
            )}
          </p>
          <p>
            {t(
              "Our nutrition tools use food composition records. Opal offers health education. For diagnosis or treatment, speak with a qualified professional.",
              "የአመጋገብ መሣሪያዎቻችን የምግብ ይዘት መረጃን ይጠቀማሉ። ኦፓል የጤና ትምህርት ይሰጣል። ለምርመራና ለሕክምና ባለሙያ ያማክሩ።",
            )}
          </p>
          <div className="row">
            <Link className="more" href="/services">
              {t("Our services", "አገልግሎቶቻችን")}
            </Link>
            <a className="more" href="mailto:partnerships@trinityhealth.et">
              {t("Partner with us", "አብረን እንሥራ")}
            </a>
          </div>
        </div>
      </div>
      <ContactSection />
    </>
  );
}
export default function About() {
  return (
    <Guide>
      <Story />
    </Guide>
  );
}
