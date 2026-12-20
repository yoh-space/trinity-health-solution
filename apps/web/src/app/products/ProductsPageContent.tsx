"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuery } from "convex/react";
import { anyApi } from "convex/server";
import { Heart, Baby, Droplets, BookOpen, ShoppingBag } from "lucide-react";
import { Guide, Intro, Booking } from "@/components/marketing/Guide";
import { useMarketingLanguage } from "@/components/marketing/MarketingLanguageContext";
interface Product {
  coverImageUrl?: string;
  inStock?: boolean;
  id: string;
  category: "lactation" | "weaning" | "wash" | "learning";
  badgeEn: string;
  badgeAm: string;
  titleEn: string;
  titleAm: string;
  subtitleEn: string;
  subtitleAm: string;
  descriptionEn: string;
  descriptionAm: string;
  highlightsEn: string[];
  highlightsAm: string[];
  idealForEn: string;
  idealForAm: string;
  formatEn: string;
  formatAm: string;
}

const PRODUCTS: Product[] = [
  {
    id: "lactation-tea",
    category: "lactation",
    badgeEn: "Lactation Essential",
    badgeAm: "የጡት ወተት ማሳደጊያ",
    titleEn: "Trinity Mama Natural Lactation Tea",
    titleAm: "ትሪኒቲ ማማ የተፈጥሮ የጡት ወተት ሻይ",
    subtitleEn: "Herbal Galactagogue Blend",
    subtitleAm: "የተፈጥሮ እፅዋት ቅልቅል",
    descriptionEn:
      "A soothing blend of fenugreek (አብሽ), moringa, fennel seeds, and anise designed to naturally stimulate prolactin production and maintain healthy, consistent milk supply for nursing mothers.",
    descriptionAm:
      "የጡት ወተት መጠንን በተፈጥሮ መንገድ ለማሳደግ የሚረዳ ከአብሽ፣ ሞሪንጋ፣ ከሙን እና አኒስ ዘሮች የተቀመመ ተፈጥሯዊ የሻይ ቅልቅል ለአጥቢ እናቶች።",
    highlightsEn: [
      "100% natural, caffeine-free & sugar-free",
      "Stimulates healthy milk flow and hydration",
      "Soothes postpartum digestion and colic in infants",
      "Laboratory tested for maternal & infant safety",
    ],
    highlightsAm: [
      "100% ተፈጥሯዊ፣ ካፌይን እና ስኳር የሌለው",
      "የወተት ፍሰትን እና የእናትየዋን ፈሳሽ መጠን ያሳድጋል",
      "ከወሊድ በኋላ የምግብ መፈጨትን እና የሆድ መነፋትን ያስታግሳል",
      "ለእናቶችና ህፃናት ደህንነት የተመረመረ",
    ],
    idealForEn:
      "Nursing mothers seeking to boost or maintain breast milk volume.",
    idealForAm: "የጡት ወተት መጠናቸው እንዲጨምር ለሚፈልጉ አጥቢ እናቶች።",
    formatEn: "Pack of 30 biodegradable tea sachets",
    formatAm: "የ30 ቀን መጠጫ ከረጢቶች",
  },
  {
    id: "postpartum-nutri-porridge",
    category: "lactation",
    badgeEn: "Maternal Recovery",
    badgeAm: "የአራስ እናቶች ማገገሚያ",
    titleEn: "Postpartum Nutri-Recovery Blend",
    titleAm: "የአራስ እናቶች የተመጣጠነ ገንፎ ዱቄት",
    subtitleEn: "Iron-Rich Whole Grains & Seeds",
    subtitleAm: "በአይረን የበለጸገ የጥራጥሬ ቅልቅል",
    descriptionEn:
      "Nutrient-dense flour milled from roasted barley, red teff, flaxseed, pumpkin seed, and sesame. Formulated to replenish maternal iron stores, accelerate tissue repair, and provide sustained energy.",
    descriptionAm:
      "ከተቆላ ገብስ፣ ቀይ ጤፍ፣ የተልባ ፍሬ፣ የዱባ ፍሬ እና ሰሊጥ የተቀመመ የተመጣጠነ የገንፎ ዱቄት። በወሊድ የጠፋውን ደም ለመተካት እና ጉልበት ለመስጠት የተዘጋጀ።",
    highlightsEn: [
      "High natural iron & zinc content for anemia recovery",
      "Omega-3 fatty acids for maternal brain and hormonal health",
      "Easily digestible for sensitive postpartum digestion",
      "Quick 5-minute boiling preparation",
    ],
    highlightsAm: [
      "የደም ማነስን ለመከላከል ከፍተኛ የተፈጥሮ አይረን እና ዚንክ",
      "ለአዕምሮ እና ለሆርሞን ሚዛን የሚረዱ ኦሜጋ-3 ቅባቶች",
      "ከወሊድ በኋላ በቀላሉ የሚፈጭ እና ሆድ የማይከብድ",
      "በ5 ደቂቃ ውስጥ ተፈልቶ የሚደርስ",
    ],
    idealForEn:
      "Mothers in the first 6 months postpartum and recovering from delivery.",
    idealForAm: "ከወሊድ በኋላ ባሉት የመጀመሪያ 6 ወራት ውስጥ ላሉ አራስ እናቶች።",
    formatEn: "1 kg sealed protective pouch",
    formatAm: "1 ኪ.ግ የታሸገ ከረጢት",
  },
  {
    id: "first-bite-weaning-cereal",
    category: "weaning",
    badgeEn: "Infant Nutrition",
    badgeAm: "የህፃናት ተጨማሪ ምግብ",
    titleEn: "First-Bite Multigrain Weaning Blend",
    titleAm: "የመጀመሪያ ቅምሻ የህፃናት ሙልቲግራይን ዱቄት",
    subtitleEn: "Fortified Infant Porridge (6+ Months)",
    subtitleAm: "ከ6 ወር በላይ ላሉ ህፃናት ተጨማሪ ምግብ",
    descriptionEn:
      "A gentle, easily digestible complementary cereal crafted from pre-cooked roasted teff, chickpeas, and oats, enriched with essential vitamins to support healthy brain and physical growth from 6 months onwards.",
    descriptionAm:
      "ለስላሳ እና በቀላሉ የሚፈጭ ከተቆላ ጤፍ፣ ሽምብራ እና አጃ የተዘጋጀ ተጨማሪ ምግብ። ከ6 ወር በላይ ላሉ ህፃናት የአዕምሮ እና የአካል እድገትን ለማፋጠን ቫይታሚኖች የተጨመሩበት።",
    highlightsEn: [
      "Optimal texture transition from liquid to semi-solid",
      "Zero added salt, refined sugar, or artificial preservatives",
      "Micro-milled to prevent infant choking hazards",
      "Meets WHO complementary feeding calorie density guidelines",
    ],
    highlightsAm: [
      "ከፈሳሽ ወደ ወፍራም ምግብ ለመሸጋገር ተስማሚ የሆነ ልስላሴ",
      "ምንም አይነት ጨው፣ ስኳር ወይም ኬሚካል ያልተጨመረበት",
      "ህፃናት እንዳይታነቁ በደቃቁ የተፈጨ",
      "የዓለም ጤና ድርጅት የህፃናት ተጨማሪ ምግብ መስፈርትን ያሟላ",
    ],
    idealForEn:
      "Infants aged 6 to 24 months transitioning into complementary feeding.",
    idealForAm: "ከ6 ወር እስከ 24 ወር የእድሜ ክልል ውስጥ ላሉ ህፃናት።",
    formatEn: "500g resealable freshness pack",
    formatAm: "500 ግራም እንደገና የሚታሸግ ከረጢት",
  },
  {
    id: "feeding-measuring-set",
    category: "weaning",
    badgeEn: "Care Tool",
    badgeAm: "የእንክብካቤ እቃ",
    titleEn: "Calibrated Safe Feeding Bowl & Spoon Set",
    titleAm: "የተስተካከለ ልኬት ያለው የህፃናት ሳህንና ማንኪያ",
    subtitleEn: "BPA-Free Infant Feeding Hardware",
    subtitleAm: "ከኬሚካል ነፃ የሆነ የህፃናት መመገቢያ",
    descriptionEn:
      "A pediatric-designed silicone bowl with clear volumetric portion markers (50ml, 100ml, 150ml) and a heat-sensitive soft spoon that turns white if the food is too hot for infant consumption.",
    descriptionAm:
      "የምግብ መጠንን በትክክል ለመለካት የሚያስችሉ ምልክቶች (50ml, 100ml, 150ml) ያሉት የህፃናት ሳህን እና ምግቡ ሲግል ቀለሙን የሚቀይር ለስላሳ ማንኪያ።",
    highlightsEn: [
      "100% Food-Grade silicone, free from BPA, phthalates & lead",
      "Heat-sensor spoon prevents mouth burns",
      "Suction base prevents accidental spills and table tipping",
      "Dishwasher and boiling-water sterilizer safe",
    ],
    highlightsAm: [
      "100% ለምግብ ተስማሚ ሲሊኮን፣ ከቢፒኤ እና መርዛማ ኬሚካሎች የጸዳ",
      "የምግብ ሙቀትን የሚያሳይ ማንኪያ የህፃናትን አፍ እንዳይቃጠል ይጠብቃል",
      "ከጠረጴዛ ጋር የሚጣበቅ መሰረት ምግቡ እንዳይደፋ ይከላከላል",
      "በፈላ ውሃ በቀላሉ የሚጸዳ",
    ],
    idealForEn: "Families starting solid food exploration with peace of mind.",
    idealForAm: "ልጃቸውን ተጨማሪ ምግብ መመገብ ለሚጀምሩ ቤተሰቦች።",
    formatEn: "1 Suction Bowl + 1 Heat-Sensor Soft Spoon",
    formatAm: "1 ሳህን + 1 የሙቀት ዳሳሽ ማንኪያ",
  },
  {
    id: "safedrop-water-kit",
    category: "wash",
    badgeEn: "Safe Water / WASH",
    badgeAm: "አስተማማኝ የመጠጥ ውሃ",
    titleEn: "SafeDrop Household Water Purification Kit",
    titleAm: "ሴፍድሮፕ የቤት ውስጥ ውሃ ማጣሪያ ኪት",
    subtitleEn: "Chlorine Treatment & Rapid Safety Strips",
    subtitleAm: "የውሃ ማከሚያ ኪኒኖች እና መመርመሪያ",
    descriptionEn:
      "A compact household kit containing 60 rapid-dissolving water purification tablets (treating up to 1,200 liters of water) plus test strips to protect infants from waterborne cholera, typhoid, and diarrheal illness.",
    descriptionAm:
      "እስከ 1,200 ሊትር ውሃ ማከም የሚችሉ 60 ኪኒኖችን እና የውሃ ንጽህና መመርመሪያዎችን የያዘ ኪት። ህፃናትን ከተቅማጥ እና ውሃ ወለድ ተላላፊ በሽታዎች ለመጠበቅ።",
    highlightsEn: [
      "Destroys 99.99% of bacteria, viruses, and waterborne cysts",
      "Each tablet purifies a standard 20-liter jerrican in 30 minutes",
      "No electricity or boiling fuel required",
      "Essential for emergency displacement or seasonal water shortages",
    ],
    highlightsAm: [
      "99.99% ባክቴሪያዎችን እና ቫይረሶችን ያጠፋል",
      "አንድ ኪኒን 20 ሊትር ጀሪካን ውሃ በ30 ደቂቃ ውስጥ ያጠራል",
      "ማገዶ ወይም ኤሌክትሪክ አያስፈልገውም",
      "ውሃ በሚቋረጥበት ወይም ድንገተኛ አደጋ ባለበት ወቅት አስፈላጊ",
    ],
    idealForEn:
      "Households relying on untreated water sources or emergency supplies.",
    idealForAm: "ንጹህ የቧንቧ ውሃ ለማያገኙ ወይም ለድንገተኛ ጊዜ ቤተሰቦች።",
    formatEn: "60 Tablets (Treats 1,200 Liters) + 10 Test Strips",
    formatAm: "60 ኪኒኖች (1,200 ሊትር ያጠራል) + 10 መመርመሪያዎች",
  },
  {
    id: "visual-nutrition-cards",
    category: "learning",
    badgeEn: "Educational Toolkit",
    badgeAm: "የትምህርት መገልገያ",
    titleEn: "Visual Infant Nutrition Flipcard Deck",
    titleAm: "የህፃናት አመጋገብ ምስላዊ መመሪያ ካርዶች",
    subtitleEn: "Amharic & English Illustrated Guides",
    subtitleAm: "በአማርኛ እና በእንግሊዝኛ የተዘጋጀ ምስላዊ መመሪያ",
    descriptionEn:
      "A durable, spill-resistant flip deck with vibrant illustrations guiding caregivers through feeding frequencies, proper food consistency, and locally available four-star food groups without requiring literacy.",
    descriptionAm:
      "ውሃ የማይበላሸው በምስሎች የተደገፈ የመመሪያ ካርድ። በእያንዳንዱ እድሜ የሚሰጡ የምግብ አይነቶችን፣ ልስላሴንና የ4ቱን የምግብ ምድቦች በቀላሉ በምስል ያሳያል።",
    highlightsEn: [
      "Waterproof laminated pages for messy kitchen use",
      "Bilingual Amharic and English with easy pictorial guides",
      "Covers 6–8 months, 9–11 months, and 12–23 months feeding stages",
      "Ideal for mothers, fathers, grandparents, and caregivers",
    ],
    highlightsAm: [
      "ውሃ የማይበላሸው እና በወጥ ቤት ውስጥ የማይቆሽሽ",
      "በአማርኛ እና በእንግሊዝኛ በምስል የተብራራ",
      "ከ6-8፣ ከ9-11 እና ከ12-23 ወራት ያሉትን ደረጃዎች ያካትታል",
      "ለእናቶች፣ ለአባቶች፣ ለአያቶች እና ለተንከባካቢዎች ተስማሚ",
    ],
    idealForEn:
      "Caregivers and community workers seeking intuitive feeding guides.",
    idealForAm: "ቀላል እና ግልጽ የህፃናት አመጋገብ መመሪያ ለሚፈልጉ ወላጆች።",
    formatEn: "24 Laminated Double-Sided Cards on Binder Ring",
    formatAm: "24 ባለሁለት ገጽ ምስላዊ ካርዶች",
  },
];

function ProductsInner() {
  const { language, t } = useMarketingLanguage();
  const liveProducts = useQuery(anyApi.products.listPublished);

  const [selectedCategory, setSelectedCategory] = useState<
    "all" | "lactation" | "weaning" | "wash" | "learning"
  >("all");

  const activeProducts: Product[] =
    liveProducts && liveProducts.length > 0
      ? liveProducts.map((p: any) => ({
          id: p.slug || p._id,
          category: p.category,
          badgeEn: p.badgeEn,
          badgeAm: p.badgeAm,
          titleEn: p.titleEn,
          titleAm: p.titleAm,
          subtitleEn: p.subtitleEn,
          subtitleAm: p.subtitleAm,
          descriptionEn: p.descriptionEn,
          descriptionAm: p.descriptionAm,
          highlightsEn: p.highlightsEn,
          highlightsAm: p.highlightsAm,
          idealForEn: p.idealForEn,
          idealForAm: p.idealForAm,
          formatEn: p.formatEn,
          formatAm: p.formatAm,
          coverImageUrl: p.coverImageUrl,
          inStock: p.inStock,
        }))
      : PRODUCTS;

  const [search, setSearch] = useState("");
  const categories = {
    all: t("All", "ሁሉም"),
    lactation: t("Lactation", "ጡት ማጥባት"),
    weaning: t("Child feeding", "የህፃናት አመጋገብ"),
    wash: t("Safe water", "ንጹህ ውሃ"),
    learning: t("Learning", "ትምህርት"),
  };
  const filtered = activeProducts.filter(
    (p) =>
      (selectedCategory === "all" || p.category === selectedCategory) &&
      [p.titleEn, p.titleAm, p.subtitleEn, p.subtitleAm, p.badgeEn, p.badgeAm]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  return (
    <>
      <Intro
        title={t("Everyday essentials for families.", "ለቤተሰብ የዕለት ተዕለት ግብዓቶች።")}
        copy={t(
          "Explore feeding, hygiene and learning supplies. Contact our team for current prices, ingredients and availability.",
          "የምግብ፣ የንጽህናና የትምህርት አቅርቦቶችን ይመልከቱ። ለዋጋ፣ ለይዘትና ለአቅርቦት መረጃ ያግኙን።",
        )}
        image="child-feeding.jpg"
      >
        <a className="action" href="https://t.me/Trinity_health_solution">
          {t("Ask on Telegram", "በቴሌግራም ይጠይቁ")}
        </a>
        <a className="more" href="tel:+251988720194">
          +251 98 872 0194
        </a>
      </Intro>
      <div className="wrap stack">
        <div className="row justify-between">
          <div className="row">
            {(Object.keys(categories) as Array<keyof typeof categories>).map(
              (c) => (
                <button
                  className="chip"
                  aria-pressed={selectedCategory === c}
                  key={c}
                  onClick={() => setSelectedCategory(c)}
                >
                  {categories[c]}
                </button>
              ),
            )}
          </div>
          <label className="field w-full sm:w-72">
            <span className="sr-only">
              {t("Search products", "ምርቶችን ይፈልጉ")}
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("Search products", "ምርቶችን ይፈልጉ")}
            />
          </label>
        </div>
        <p role="status" className="hint">
          {filtered.length} {t("products", "ምርቶች")}
        </p>
        {!filtered.length && (
          <button
            className="more"
            onClick={() => {
              setSearch("");
              setSelectedCategory("all");
            }}
          >
            {t("Reset filters", "ሁሉንም አሳይ")}
          </button>
        )}
        <div className="grid gap-x-12 gap-y-8 md:grid-cols-2 items-start">
          {filtered.map((p) => {
            const Icon =
              {
                lactation: Heart,
                weaning: Baby,
                wash: Droplets,
                learning: BookOpen,
              }[p.category] ?? ShoppingBag;
            return (
              <article
                key={p.id}
                className="stack reveal border-t border-marketing-line pt-6"
              >
                {p.coverImageUrl ? (
                  <a href={p.coverImageUrl} target="_blank" rel="noreferrer">
                    <Image
                      unoptimized
                      width={600}
                      height={400}
                      className="aspect-[3/2] w-full object-contain rounded-xl bg-marketing-ivory"
                      src={p.coverImageUrl}
                      alt={t(p.titleEn, p.titleAm)}
                    />
                  </a>
                ) : (
                  <div className="row text-marketing-primary">
                    <Icon strokeWidth={1.5} />
                    {categories[p.category]}
                  </div>
                )}
                <h3 className="text-2xl">{t(p.titleEn, p.titleAm)}</h3>
                <p>{t(p.formatEn, p.formatAm)}</p>
                {p.inStock !== undefined && (
                  <strong>
                    {p.inStock
                      ? t("In stock", "ይገኛል")
                      : t("Out of stock", "አልቋል")}
                  </strong>
                )}
                <details className="fold">
                  <summary>{t("Product details", "የምርት ዝርዝር")}</summary>
                  <div className="stack">
                    {liveProducts?.length ? (
                      <>
                        <p>{t(p.descriptionEn, p.descriptionAm)}</p>
                        <ul className="list-disc pl-5">
                          {(language === "am"
                            ? p.highlightsAm
                            : p.highlightsEn
                          )?.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      </>
                    ) : (
                      <p>{t(p.subtitleEn, p.subtitleAm)}</p>
                    )}
                    <p>{t(p.idealForEn, p.idealForAm)}</p>
                    <small>
                      {t(
                        "Check the label for allergens and preparation instructions before use.",
                        "ከመጠቀምዎ በፊት የአለርጂና የዝግጅት መረጃውን ያንብቡ።",
                      )}
                    </small>
                    <p className="select-all font-semibold">{t(p.titleEn,p.titleAm)}</p>
                    <div className="row">
                      <a
                        className="more"
                        href="https://t.me/Trinity_health_solution"
                      >
                        {t("Ask on Telegram", "በቴሌግራም ይጠይቁ")}
                      </a>
                      <a className="more" href="tel:+251988720194">
                        {t("Call", "ይደውሉ")}
                      </a>
                    </div>
                  </div>
                </details>
              </article>
            );
          })}
        </div>
        <div className="notice row justify-between">
          <Link className="more" href="/ask-opal">
            {t("Ask Opal", "ኦፓልን ይጠይቁ")}
          </Link>
          <a href="mailto:partnerships@trinityhealth.et" className="more">
            {t("Bulk orders and partnerships", "የጅምላ ትዕዛዝና አጋርነት")}
          </a>
        </div>
      </div>
    </>
  );
}
export function ProductsPageContent() {
  return (
    <Guide>
      <ProductsInner />
    </Guide>
  );
}
