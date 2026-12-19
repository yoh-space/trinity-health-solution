"use client";
import { Drawer } from "../../desk/Drawer";
export function EditorDrawer({
  open,
  title,
  subtitle,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return open ? (
    <Drawer wide title={title} close={onClose}>
      {subtitle && (
        <p className="mb-5 text-sm text-marketing-muted">{subtitle}</p>
      )}
      {children}
    </Drawer>
  ) : null;
}
