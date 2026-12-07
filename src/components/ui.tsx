"use client";

import type { ReactNode } from "react";
import { ArrowUpRight, Check, Clock3, LoaderCircle } from "lucide-react";
import type { TransferStatus } from "@/lib/types";

export function BrandMark({ small = false }: { small?: boolean }) {
  return <span className={`brand-mark ${small ? "brand-mark-small" : ""}`} aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M7 12.5 13 6.5h9.5v5H15L10.5 16 7 12.5Z" fill="white"/><path d="m25 19.5-6 6H9.5v-5H17l4.5-4.5 3.5 3.5Z" fill="white"/><path d="M20 7h3.5v3.5M12 25H8.5v-3.5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg></span>;
}

export function Flag({ code, className = "" }: { code: string; className?: string }) {
  let artwork: ReactNode;
  switch (code.toUpperCase()) {
    case "US": artwork = <><rect width="36" height="24" fill="#fff"/>{[0,4,8,12,16,20].map(y => <rect key={y} y={y} width="36" height="2" fill="#e34b53"/>)}<rect width="15" height="12" fill="#385991"/>{[2,5,8,11].map(x => [2,5,8].map(y => <circle key={`${x}-${y}`} cx={x} cy={y} r=".6" fill="white"/>))}</>; break;
    case "GB": artwork = <><rect width="36" height="24" fill="#224a84"/><path d="M0 0 36 24M36 0 0 24" stroke="white" strokeWidth="6"/><path d="M0 0 36 24M36 0 0 24" stroke="#e94a52" strokeWidth="2"/><path d="M18 0v24M0 12h36" stroke="white" strokeWidth="8"/><path d="M18 0v24M0 12h36" stroke="#e94a52" strokeWidth="4"/></>; break;
    case "EU": artwork = <><rect width="36" height="24" fill="#3154a4"/>{Array.from({ length: 10 }).map((_,i) => <circle key={i} cx={18+7*Math.cos(i*Math.PI/5)} cy={12+7*Math.sin(i*Math.PI/5)} r="1" fill="#ffda55"/>)}</>; break;
    case "FR": artwork = <><rect width="12" height="24" fill="#31549a"/><rect x="12" width="12" height="24" fill="#fff"/><rect x="24" width="12" height="24" fill="#ed5960"/></>; break;
    case "DE": artwork = <><rect width="36" height="8" fill="#25252b"/><rect y="8" width="36" height="8" fill="#df474e"/><rect y="16" width="36" height="8" fill="#f5c750"/></>; break;
    case "IT": artwork = <><rect width="12" height="24" fill="#41a775"/><rect x="12" width="12" height="24" fill="#fff"/><rect x="24" width="12" height="24" fill="#e85a60"/></>; break;
    case "CA": artwork = <><rect width="36" height="24" fill="white"/><rect width="8" height="24" fill="#e4434f"/><rect x="28" width="8" height="24" fill="#e4434f"/><path d="m18 4 1.5 4 2-1-.5 3 2.5-.5-1.5 3 1 1-4 1v4h-2v-4l-4-1 1-1-1.5-3 2.5.5-.5-3 2 1L18 4Z" fill="#e4434f"/></>; break;
    case "IN": artwork = <><rect width="36" height="8" fill="#f2994a"/><rect y="8" width="36" height="8" fill="white"/><rect y="16" width="36" height="8" fill="#38a36a"/><circle cx="18" cy="12" r="2.6" fill="none" stroke="#345294" strokeWidth=".8"/><circle cx="18" cy="12" r=".6" fill="#345294"/></>; break;
    case "SG": artwork = <><rect width="36" height="12" fill="#e64d59"/><rect y="12" width="36" height="12" fill="white"/><circle cx="10" cy="6" r="3.8" fill="white"/><circle cx="11.3" cy="5" r="3" fill="#e64d59"/><circle cx="14.5" cy="4" r=".7" fill="white"/><circle cx="15" cy="7" r=".7" fill="white"/></>; break;
    default: artwork = <><rect width="36" height="24" fill="#e5e7ef"/><circle cx="18" cy="12" r="7" fill="#aaaec0"/></>;
  }
  return <span className={`flag ${className}`}><svg viewBox="0 0 36 24" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{artwork}</svg></span>;
}

const avatarColors = ["peach", "lilac", "blue", "mint", "sand", "rose"];
export function Avatar({ name, size = "normal" }: { name: string; size?: "small" | "normal" | "large" }) {
  const index = Array.from(name).reduce((sum, char) => sum + char.charCodeAt(0), 0) % avatarColors.length;
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join("");
  return <span className={`avatar avatar-${avatarColors[index]} avatar-${size}`} aria-label={name}>{initials}</span>;
}

export function StatusBadge({ status }: { status: TransferStatus }) {
  const labels: Record<TransferStatus, string> = { completed: "Completed", processing: "Processing", pending: "Pending", failed: "Failed" };
  return <span className={`status status-${status}`}><span className="status-dot"/>{labels[status]}</span>;
}

export function StatusIcon({ status }: { status: TransferStatus }) {
  return status === "completed" ? <Check size={16}/> : status === "processing" ? <LoaderCircle size={16}/> : <Clock3 size={16}/>;
}

export function formatDate(value: string, options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }) {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(new Date(value));
}

export function EmptyState({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-icon"><ArrowUpRight size={22}/></span><strong>{title}</strong><p>{text}</p>{action}</div>;
}
