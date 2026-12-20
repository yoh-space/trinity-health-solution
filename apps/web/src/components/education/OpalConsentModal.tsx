"use client";

import { useRef, useLayoutEffect, useState } from "react";
import { ShieldCheck, X, ArrowRight, Lock } from "lucide-react";

interface OpalConsentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (options: { includeProfileContext: boolean }) => void;
  language: "en" | "am";
  hasSavedProfile: boolean;
}

export function OpalConsentModal({
  isOpen,
  onClose,
  onConfirm,
  language,
  hasSavedProfile,
}: OpalConsentModalProps) {
  const am = language === "am";

  const [shareProfile, setShareProfile] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const el = dialog.current;
    if (!isOpen || !el) return;
    el.showModal();
    return () => el.close();
  }, [isOpen]);
  if (!isOpen) return null;
  const handleAccept = () =>
    onConfirm({ includeProfileContext: hasSavedProfile && shareProfile });

  return (
    <dialog
      ref={dialog}
      onCancel={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="consent-title"
      className="m-auto max-h-[95dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-marketing-ivory p-0"
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-[#d6dfd2] bg-white p-6 sm:p-8 shadow-2xl text-[#183b2d]">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={am ? "ዝጋ" : "Close"}
          className="absolute right-5 top-5 rounded-full p-2 text-[#687f6f] hover:bg-[#f1f6f1] hover:text-[#183b2d] transition"
        >
          <X size={18} />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-2xl bg-[#eaf4eb] text-[#1c573e]">
            <ShieldCheck size={24} />
          </div>
          <div>
            <h2
              id="consent-title"
              className="text-lg font-bold tracking-tight text-[#163826]"
            >
              {am
                ? "የመረጃ አያያዝ እና የአገልግሎት ስምምነት"
                : "Data Sharing & Educational Guidance"}
            </h2>
            <p className="text-xs text-[#5e7765]">
              {am
                ? "ከመጀመሪያው ጥያቄዎ በፊት የሚፈለግ ፈቃድ"
                : "Quick one-time check before your inquiry"}
            </p>
          </div>
        </div>

        {/* Core Privacy & Scope Disclosure */}
        <div className="mt-5 space-y-3 rounded-2xl border border-[#e2ede0] bg-[#f8faf7] p-4 text-xs leading-relaxed text-[#3a5241]">
          <div className="flex items-start gap-2.5">
            <Lock size={15} className="text-[#1c573e] shrink-0 mt-0.5" />
            <p>
              {am
                ? "ጥያቄዎን ለመመለስ ከትሪኒቲ የታተሙ የጤና ትምህርቶች ጋር ተዛምዶ በGoogle Gemini ይዘጋጃል። የግል ስም፣ ስልክ፣ ወይም ሌላ የግል ሚስጥር አያካትቱ።"
                : "Your question, topic and relevant Trinity curriculum passages are processed by Google Gemini to formulate evidence-based educational guidance. Never include real names, phone numbers, or private credentials."}
            </p>
          </div>

          <p className="border-t border-[#e3ece2] pt-2 text-[11px] text-[#637d6a]">
            {am
              ? "ማስታወሻ፡ ኦፓል አጠቃላይ የትምህርት መረጃ ብቻ ይሰጣል፤ ቀጥተኛ ምርመራ ወይም የግል መድኃኒት ማዘዣ አይሰጥም። ለአስቸኳይ ምልክቶች ወዲያውኑ በአቅራቢያዎ ወደሚገኝ ጤና ጣቢያ ያምሩ።"
              : "Notice: Opal provides community health education only, not clinical diagnosis or medical prescriptions. In emergencies, consult your nearest healthcare facility immediately."}
          </p>
        </div>

        {hasSavedProfile && (
          <div className="mt-5 rounded-2xl border border-[#e5eee4] p-4 text-xs">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={shareProfile}
                onChange={(e) => setShareProfile(e.target.checked)}
                className="mt-0.5 size-4 accent-[#1c573e] rounded"
              />
              <div className="flex-1">
                <span className="font-bold text-[#183b2d]">
                  {am
                    ? "አጠቃላይ አውድ ማካተት (አማራጭ)"
                    : "Include general learning context (optional)"}
                </span>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#68826f]">
                  {am
                    ? "ለጄሚኒ የዕድሜ ክልልና ቡድን፣ ለምግብ ጥያቄ ደግሞ የጤና ሁኔታ፣ አመጋገብ፣ አለርጂና ግቦች ይጋራሉ።"
                    : "Share age group and audience with Gemini. For food questions this also includes recorded conditions, feeding stage and method, diet, allergies and supported goals. Names and contact details stay private."}
                </p>
              </div>
            </label>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[#cbd8cb] bg-white px-5 py-2.5 text-xs font-bold text-[#47604f] hover:bg-[#f3f7f2] transition"
          >
            {am ? "ይቅር" : "Cancel"}
          </button>
          <button
            type="button"
            onClick={handleAccept}
            className="flex items-center justify-center gap-2 rounded-full bg-[#1c573e] px-6 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#154631] transition active:scale-95"
          >
            <span>{am ? "ተስማምቻለሁ፤ ጥያቄውን ላክ" : "Accept & Send Inquiry"}</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </dialog>
  );
}
