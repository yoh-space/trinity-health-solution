"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useClerk, useUser } from "@clerk/nextjs";
import { useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  LayoutDashboard,
  Inbox,
  Users,
  CalendarDays,
  ContactRound,
  BookOpen,
  Stethoscope,
  Package,
  Apple,
  Menu,
  LogOut,
  PanelLeft,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import { NotificationBell } from "../common/NotificationBell";
import { Drawer } from "./Drawer";
import "./desk.css";

type Item = [string, string, LucideIcon];
const care: Item[] = [
  ["overview", "Overview", LayoutDashboard],
  ["triage", "Requests", Inbox],
  ["appointments", "Consultations", CalendarDays],
  ["roster", "Team", Users],
];
const publishing: Item[] = [
  ["curriculum", "Learning library", BookOpen],
  ["services-studio", "Services", Stethoscope],
  ["products-studio", "Products", Package],
  ["nutrition-studio", "Nutrition", Apple],
];
const staff: Item[] = [
  ["/staff", "Overview", LayoutDashboard],
  ["/staff/requests", "Requests", Inbox],
  ["/staff/clients", "Assigned cases", ContactRound],
  ["/staff/appointments", "Consultations", CalendarDays],
];
export function adminTab(value: string | null) {
  return (
    [...care, ...publishing].find(([key]) => key === value)?.[0] ?? "overview"
  );
}
export function Workspace({
  children,
  tab,
  role,
}: {
  children: ReactNode;
  tab?: string;
  role: string;
}) {
  const path = usePathname();
  const admin = !!tab;
  const { user } = useUser();
  const { signOut, openUserProfile } = useClerk();
  const [mobile, setMobile] = useState(false);
  const [compact, setCompact] = useState(false);
  const items = admin
    ? care
    : [
        ...staff,
        ...(role === "admin" ? [["/staff/team", "Team", Users] as Item] : []),
      ];
  const active =
    tab ?? (path.startsWith("/staff/clients/") ? "/staff/clients" : path);
  const title = [...items, ...publishing].find(([key]) => key === active)?.[1];
  const links = (group: Item[]) =>
    group.map(([id, label, Icon]) => (
      <Link
        key={id}
        href={
          id.startsWith("/")
            ? id
            : id === "overview"
              ? "/admin"
              : "/admin?tab=" + id
        }
        aria-label={label}
        title={label}
        aria-current={active === id ? "page" : undefined}
        onClick={() => setMobile(false)}
      >
        <Icon size={18} />
        <span>{label}</span>
      </Link>
    ));
  const nav = (
    <nav className="desk-nav" aria-label="Workspace">
      <Link
        className="desk-brand"
        href="/"
        aria-label="Trinity Health Solution"
      >
        <span className="desk-mark">
          <Stethoscope size={22} />
        </span>
        <span>
          Trinity<small>Health Solution</small>
        </span>
      </Link>
      <div className="desk-group">
        <small>Care desk</small>
        {links(items)}
      </div>
      {admin && (
        <div className="desk-group">
          <small>Publishing</small>
          {links(publishing)}
        </div>
      )}
      <div className="desk-group desk-more">
        <small>Workspaces</small>
        {role === "admin" &&
          links([
            [
              admin ? "/staff" : "/admin",
              admin ? "Staff desk" : "Admin desk",
              ArrowUpRight,
            ],
          ])}
        {links([["/portal", "Client portal", ArrowUpRight]])}
        <details>
          <summary aria-label="Resources">
            <BookOpen size={18} />
            <span>Resources</span>
          </summary>
          {links([
            ["/learn", "Learn", ArrowUpRight],
            ["/ask-opal", "Ask Opal", ArrowUpRight],
            ["/", "Website", ArrowUpRight],
          ])}
        </details>
      </div>
      <button
        title="Sign out"
        aria-label="Sign out"
        onClick={() => signOut({ redirectUrl: "/" })}
      >
        <LogOut size={17} />
        <span>Sign out</span>
      </button>
    </nav>
  );
  return (
    <div className={`desk ${compact ? "desk-compact" : ""}`}>
      <aside className="desk-rail">{nav}</aside>
      {mobile && (
        <Drawer title="Navigation" nav close={() => setMobile(false)}>
          {nav}
        </Drawer>
      )}
      <div className="desk-stage">
        <header className="desk-bar">
          <button
            className="desk-icon grid lg:hidden"
            aria-label="Open navigation"
            onClick={() => setMobile(true)}
          >
            <Menu size={20} />
          </button>
          <button
            className="desk-icon hidden lg:grid"
            aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!compact}
            onClick={() => setCompact(!compact)}
          >
            <PanelLeft size={18} />
          </button>
          <span className="hidden sm:inline">
            {admin ? "Administration" : "Staff desk"}
          </span>
          <ChevronRight className="hidden sm:block" size={14} />
          <strong>{title}</strong>
          <div className="ml-auto">
            <NotificationBell scope={admin ? "admin" : "staff"} />
          </div>
          <button
            className="desk-person"
            aria-label="Account settings"
            onClick={() => openUserProfile()}
          >
            <b>
              {user?.firstName?.[0] ?? "T"}
              {user?.lastName?.[0]}
            </b>
            <span className="hidden sm:block">
              {user?.fullName || "Account"}
              <small>{role === "admin" ? "Administrator" : role}</small>
            </span>
          </button>
        </header>
        <main className="desk-page" key={active}>
          {children}
        </main>
      </div>
    </div>
  );
}
