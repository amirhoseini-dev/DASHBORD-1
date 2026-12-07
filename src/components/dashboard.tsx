"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeftRight, ArrowRight, Bell, Check, ChevronDown, CircleHelp, Command, Globe2, LayoutDashboard, LifeBuoy, Menu, Search, Settings2, Sparkles, UsersRound, WalletCards, X } from "lucide-react";
import type { CurrencyCode } from "@/lib/currency";
import type { DashboardData, Recipient, Transfer } from "@/lib/types";
import { Overview } from "./overview";
import { BalancesPage, ExchangePage, RecipientsPage, SettingsPage, TransfersPage } from "./sections";
import { HelpModal, RecipientModal, SendModal, TopupModal, TransferDetailModal } from "./modals";
import { Avatar, BrandMark, formatDate } from "./ui";

type Page = "overview" | "transfers" | "recipients" | "balances" | "exchange" | "settings";
type ModalState = { type: "send"; recipientId?: number } | { type: "recipient" } | { type: "topup"; currency?: CurrencyCode } | { type: "detail"; transfer: Transfer } | { type: "help" } | null;
const navItems = [
  { key: "overview" as Page, label: "Overview", icon: LayoutDashboard },
  { key: "transfers" as Page, label: "Transfers", icon: ArrowLeftRight },
  { key: "recipients" as Page, label: "Recipients", icon: UsersRound },
  { key: "balances" as Page, label: "Balances", icon: WalletCards },
  { key: "exchange" as Page, label: "Exchange rates", icon: Globe2 },
];
const titles: Record<Page, string> = { overview: "Overview", transfers: "Transfers", recipients: "Recipients", balances: "Balances", exchange: "Exchange rates", settings: "Settings" };

export function Dashboard({ initialData, initialAsOf }: { initialData: DashboardData; initialAsOf: string }) {
  const [data, setData] = useState(initialData);
  const [asOf, setAsOf] = useState(initialAsOf);
  const [page, setPage] = useState<Page>("overview");
  const [modal, setModal] = useState<ModalState>(null);
  const [query, setQuery] = useState("");
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const refresh = useCallback(async () => {
    const response = await fetch("/api/dashboard", { cache: "no-store" });
    if (!response.ok) throw new Error("Unable to refresh the dashboard.");
    setData(await response.json());
    setAsOf(new Date().toISOString());
  }, []);
  useEffect(() => {
    const handler = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); searchRef.current?.focus(); } };
    window.addEventListener("keydown", handler); return () => window.removeEventListener("keydown", handler);
  }, []);
  useEffect(() => { if (!toast) return; const timer = window.setTimeout(() => setToast(""), 3500); return () => window.clearTimeout(timer); }, [toast]);
  function navigate(next: Page) { setPage(next); setSidebarOpen(false); setNoticeOpen(false); setProfileOpen(false); }
  function exportTransfers() {
    const rows = [["Date", "Reference", "Recipient", "Source currency", "Amount", "Destination currency", "Recipient gets", "Fee", "Status", "Note"], ...data.transfers.map(t => [new Date(t.createdAt).toISOString().slice(0,10), t.reference, t.recipientName, t.sourceCurrency, t.amount, t.destinationCurrency, t.receiveAmount, t.fee, t.status, t.note])];
    const csv = rows.map(row => row.map(value => { const safe = /^[=+\-@]/.test(value) ? `'${value}` : value; return `"${safe.replace(/"/g, '""')}"`; }).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "crossborder-transfers.csv"; anchor.click(); URL.revokeObjectURL(url); setToast("Your transfer history was exported.");
  }
  async function removeRecipient(person: Recipient) {
    if (!window.confirm(`Remove ${person.name} from your recipients? Their existing transfer history will be kept.`)) return;
    try { const response = await fetch(`/api/recipients?id=${person.id}`, { method: "DELETE" }); const result = await response.json(); if (!response.ok) throw new Error(result.error); await refresh(); setToast(`${person.name} was removed.`); } catch (error) { setToast(error instanceof Error ? error.message : "Unable to remove recipient."); }
  }
  const inTransit = data.transfers.filter(t => t.status === "processing" || t.status === "pending");
  const send = () => setModal({ type: "send" });
  const topup = (currency?: CurrencyCode) => setModal({ type: "topup", currency });
  const detail = (transfer: Transfer) => setModal({ type: "detail", transfer });
  return <div className="app-shell">
    {sidebarOpen && <button className="sidebar-scrim" aria-label="Close menu" onClick={() => setSidebarOpen(false)}/>}
    <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}><div className="sidebar-brand"><BrandMark/><span>crossborder<span className="brand-period">.</span></span><button className="mobile-sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Close menu"><X size={18}/></button></div>
      <div className="workspace-label">WORKSPACE</div><button className="workspace-switch" onClick={() => navigate("settings")}><span className="workspace-icon">N<span>✳</span></span><span className="workspace-text"><strong>Northstar Studio</strong><small>Business account</small></span><ChevronDown size={15}/></button>
      <div className="nav-label">MAIN MENU</div><nav className="side-nav" aria-label="Main navigation">{navItems.map(item => <button key={item.key} className={page === item.key ? "nav-item active" : "nav-item"} onClick={() => navigate(item.key)}><item.icon size={19} strokeWidth={1.8}/><span>{item.label}</span>{page === item.key && <span className="nav-active-dot"/>}</button>)}</nav>
      <div className="nav-label other-label">PREFERENCES</div><div className="side-nav"><button className={page === "settings" ? "nav-item active" : "nav-item"} onClick={() => navigate("settings")}><Settings2 size={19} strokeWidth={1.8}/><span>Settings</span></button><button className="nav-item" onClick={() => setModal({ type: "help" })}><CircleHelp size={19} strokeWidth={1.8}/><span>Help & support</span></button></div>
      <div className="sidebar-spacer"/><div className="sidebar-help"><div className="help-icon"><Sparkles size={16}/></div><strong>We&apos;re here for you</strong><p>Need a hand? We&apos;ve got you covered.</p><button onClick={() => setModal({ type: "help" })}>Visit help center <ArrowRight size={14}/></button><div className="help-decoration">✳</div></div><div className="sidebar-profile"><Avatar name="Alex Morgan"/><div><strong>Alex Morgan</strong><small>alex@northstar.example</small></div><button aria-label="Account settings" onClick={() => navigate("settings")}><ChevronDown size={16}/></button></div>
    </aside>
    <div className="app-main"><header className="topbar"><div className="topbar-left"><button className="mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open menu"><Menu size={21}/></button><span className="breadcrumb-muted">Workspace</span><span className="breadcrumb-slash">/</span><strong>{titles[page]}</strong><span className="demo-badge"><span/> Demo workspace</span></div><div className="topbar-right"><label className="top-search"><Search size={17}/><input ref={searchRef} placeholder="Search anything..." value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === "Enter") navigate("transfers"); }} aria-label="Search transfers"/><span><Command size={12}/> K</span></label><div className="popover-container"><button className={`header-icon ${noticeOpen ? "header-icon-active" : ""}`} onClick={() => { setNoticeOpen(!noticeOpen); setProfileOpen(false); }} aria-label="Notifications" aria-expanded={noticeOpen}><Bell size={19}/>{inTransit.length > 0 && <i/>}</button>{noticeOpen && <div className="popover notification-popover"><div className="popover-title"><strong>Notifications</strong><span>{inTransit.length} in progress</span></div>{inTransit.length ? inTransit.slice(0,3).map(t => <button className="notification-item" key={t.id} onClick={() => { setNoticeOpen(false); detail(t); }}><span className="notification-icon"><ArrowLeftRight size={16}/></span><span><strong>Transfer to {t.recipientName}</strong><small>{t.status === "pending" ? "Your transfer is pending" : "Your transfer is processing"} · {formatDate(t.createdAt, { month: "short", day: "numeric" })}</small></span></button>) : <p className="popover-empty">You&apos;re all caught up.</p>}<button className="popover-link" onClick={() => navigate("transfers")}>View all transfers <ArrowRight size={14}/></button></div>}</div><div className="topbar-divider"/><div className="popover-container"><button className="top-profile" onClick={() => { setProfileOpen(!profileOpen); setNoticeOpen(false); }} aria-expanded={profileOpen}><Avatar name="Alex Morgan" size="small"/><span className="top-profile-name">Alex Morgan</span><ChevronDown size={14}/></button>{profileOpen && <div className="popover profile-popover"><strong>Alex Morgan</strong><small>alex@northstar.example</small><div className="profile-demo"><span/> Demo account</div><button onClick={() => navigate("settings")}><Settings2 size={15}/> Workspace settings</button><button onClick={() => { setProfileOpen(false); setModal({ type: "help" }); }}><LifeBuoy size={15}/> Help & support</button></div>}</div></div></header>
      <main className="main-content">{page === "overview" && <Overview data={data} asOf={asOf} onNavigate={navigate} onSend={send} onTopup={() => topup()} onDetail={detail}/>} {page === "transfers" && <TransfersPage transfers={data.transfers} query={query} setQuery={setQuery} onSend={send} onExport={exportTransfers} onDetail={detail}/>} {page === "recipients" && <RecipientsPage recipients={data.recipients} onAdd={() => setModal({ type: "recipient" })} onSend={recipientId => setModal({ type: "send", recipientId })} onRemove={removeRecipient}/>} {page === "balances" && <BalancesPage balances={data.balances} onTopup={topup} onNavigate={() => navigate("transfers")}/>} {page === "exchange" && <ExchangePage onSend={send}/>} {page === "settings" && <SettingsPage onHelp={() => setModal({ type: "help" })}/>}</main>
    </div>
    {modal?.type === "send" && <SendModal data={data} initialRecipientId={modal.recipientId} onClose={() => setModal(null)} onSaved={refresh} onAddRecipient={() => setModal({ type: "recipient" })}/>}
    {modal?.type === "recipient" && <RecipientModal onClose={() => setModal(null)} onSaved={async () => { await refresh(); setToast("Recipient added successfully."); }}/>} {modal?.type === "topup" && <TopupModal data={data} initialCurrency={modal.currency} onClose={() => setModal(null)} onSaved={async () => { await refresh(); setToast("Demo funds added to your balance."); }}/>} {modal?.type === "detail" && <TransferDetailModal transfer={modal.transfer} onClose={() => setModal(null)}/>} {modal?.type === "help" && <HelpModal onClose={() => setModal(null)}/>}
    {toast && <div className="toast" role="status"><Check size={16}/>{toast}<button onClick={() => setToast("")} aria-label="Dismiss"><X size={15}/></button></div>}
  </div>;
}
