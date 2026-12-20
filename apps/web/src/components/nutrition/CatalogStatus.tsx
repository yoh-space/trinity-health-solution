import Link from "next/link";
import { useNutritionLabels } from "./Cookbook";
export function CatalogStatus({
  status,
  empty,
  reset,
}: {
  status: string;
  empty: boolean;
  reset: () => void;
}) {
  const { t } = useNutritionLabels();
  if (status === "LoadingFirstPage" || status === "LoadingMore")
    return <p role="status">{t("Loading foods…", "ምግቦችን በመጫን ላይ…")}</p>;
  if (status === "Exhausted" && empty)
    return (
      <div className="notice" role="status">
        <p>
          {t(
            "No approved foods are available right now. Try again later or request a plan from Trinity.",
            "አሁን የተፈቀዱ ምግቦች የሉም። ቆይተው ይሞክሩ ወይም ትሪኒቲን ይጠይቁ።",
          )}
        </p>
        <Link
          className="more"
          href="/portal/consultations/new?topic=meal-planning"
        >
          {t("Request a plan", "ዕቅድ ይጠይቁ")}
        </Link>
      </div>
    );
  return (
    <div role="status">
      {t("No matches in the loaded foods.", "ከተጫኑት ምግቦች ውስጥ አልተገኘም።")}{" "}
      <button type="button" className="more" onClick={reset}>
        {t("Clear filters", "ማጣሪያዎችን አጽዳ")}
      </button>
    </div>
  );
}
