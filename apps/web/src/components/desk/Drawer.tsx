"use client";
import { useRef, useLayoutEffect, type ReactNode } from "react";
import { X } from "lucide-react";
import "./desk.css";

export function Drawer({
  children,
  title,
  close,
  closeLabel="Close drawer",
  nav = false,
  wide = false,
}: {
  children: ReactNode;
  title: string;
  close: () => void;
  closeLabel?:string;
  nav?: boolean;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`desk-sheet ${nav ? "desk-mobile" : wide ? "desk-wide" : ""}`}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="sheet-inner">
        <div className="sheet-bar">
          <strong>{title}</strong>
          <button
            type="button"
            className="desk-icon"
            aria-label={closeLabel}
            onClick={close}
          >
            <X size={19} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </dialog>
  );
}
