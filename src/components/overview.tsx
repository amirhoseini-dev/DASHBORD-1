"use client";

import { ArrowDownLeft, ArrowRight, ArrowUpRight, ChevronDown, CircleHelp, Clock3, MoreHorizontal, Plus, Wallet, Zap } from "lucide-react";
import { useMemo, useState } from "react";
import { currencies, formatMoney } from "@/lib/currency";
import type { DashboardData, Transfer } from "@/lib/types";
import { Flag } from "./ui";
import { TransferTable } from "./transfer-table";

function usdValue(amount: string | number, currency: keyof typeof currencies) { return Number(amount) / currencies[currency].perUsd; }

function ActivityChart({ transfers, asOf }: { transfers: Transfer[]; asOf: string }) {
  const [period, setPeriod] = useState("6months");
  const points = useMemo(() => {
    const now = new Date(asOf);
    if (period === "30days") {
      return Array.from({ length: 4 }, (_, i) => {
        const end = new Date(now); end.setUTCDate(now.getUTCDate() - (3 - i) * 7);
        const start = new Date(end); start.setUTCDate(end.getUTCDate() - 7);
        const value = transfers.filter(t => { const d = new Date(t.createdAt); return d > start && d <= end && t.status !== "failed"; }).reduce((sum, t) => sum + usdValue(t.amount, t.sourceCurrency), 0);
        return { label: i === 3 ? "This week" : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(start), value };
      });
    }
    return Array.from({ length: 6 }, (_, i) => {
      const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (5 - i), 1));
      const value = transfers.filter(t => { const d = new Date(t.createdAt); return d.getUTCFullYear() === date.getUTCFullYear() && d.getUTCMonth() === date.getUTCMonth() && t.status !== "failed"; }).reduce((sum, t) => sum + usdValue(t.amount, t.sourceCurrency), 0);
      return { label: new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(date), value };
    });
  }, [period, transfers, asOf]);
  const max = Math.max(1000, Math.ceil(Math.max(...points.map(p => p.value)) / 2000) * 2000);
  const coords = points.map((point, i) => ({ x: 52 + i * (610 / (points.length - 1)), y: 133 - (point.value / max) * 110 }));
  const line = coords.map((point, i) => i === 0 ? `M ${point.x} ${point.y}` : `C ${(coords[i-1].x + point.x)/2} ${coords[i-1].y}, ${(coords[i-1].x + point.x)/2} ${point.y}, ${point.x} ${point.y}`).join(" ");
  const area = `${line} L ${coords[coords.length-1].x} 133 L ${coords[0].x} 133 Z`;
  const total = points.reduce((sum, p) => sum + p.value, 0);
  return <section className="panel chart-panel">
    <div className="panel-heading"><div><h2>Transfer activity</h2><p>Your money movement over time</p></div><label className="select-wrap"><span className="sr-only">Chart period</span><select value={period} onChange={e => setPeriod(e.target.value)}><option value="6months">Last 6 months</option><option value="30days">Last 4 weeks</option></select><ChevronDown size={14}/></label></div>
    <div className="chart-summary"><div><strong>{formatMoney(total)}</strong><span> sent in this period</span></div><div className="chart-legend"><i/> Money sent <span>· USD equivalent</span></div></div>
    <div className="chart-wrap"><svg viewBox="0 0 680 165" role="img" aria-label={`Transfer activity, ${formatMoney(total)} sent`} preserveAspectRatio="none">
      <defs><linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#7759ed" stopOpacity=".16"/><stop offset="100%" stopColor="#7759ed" stopOpacity="0"/></linearGradient></defs>
      {[0,1,2,3].map(i => { const y = 23 + i * 36.7; return <g key={i}><line x1="52" x2="662" y1={y} y2={y} stroke="#eceef4" strokeDasharray="3 4"/><text x="0" y={y+4} className="axis-label">{i === 3 ? "$0" : `$${Math.round((max*(3-i)/3)/1000)}k`}</text></g>; })}
      <path d={area} fill="url(#chartGradient)"/><path d={line} fill="none" stroke="#7255e8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      {coords.map((point, i) => <g key={i}><circle cx={point.x} cy={point.y} r="4.5" fill="white" stroke="#7255e8" strokeWidth="2.5"/><text x={point.x} y="158" textAnchor="middle" className="axis-label">{points[i].label}</text></g>)}
    </svg></div>
  </section>;
}

export function Overview({ data, asOf, onNavigate, onSend, onTopup, onDetail }: { data: DashboardData; asOf: string; onNavigate: (page: "transfers" | "balances") => void; onSend: () => void; onTopup: () => void; onDetail: (transfer: Transfer) => void }) {
  const totalBalance = data.balances.reduce((sum, balance) => sum + usdValue(balance.amount, balance.currency), 0);
  const thirtyDaysAgo = new Date(asOf).getTime() - 30 * 24 * 60 * 60 * 1000;
  const recent = data.transfers.filter(t => new Date(t.createdAt).getTime() >= thirtyDaysAgo && t.status !== "failed");
  const sent = recent.reduce((sum, t) => sum + usdValue(t.amount, t.sourceCurrency), 0);
  const inTransit = data.transfers.filter(t => t.status === "processing" || t.status === "pending");
  const transitTotal = inTransit.reduce((sum, t) => sum + usdValue(t.amount, t.sourceCurrency), 0);
  const sortedBalances = [...data.balances].sort((a,b) => ["USD", "EUR", "GBP"].indexOf(a.currency) - ["USD", "EUR", "GBP"].indexOf(b.currency));
  return <>
    <div className="page-heading overview-heading"><div><div className="eyebrow"><span className="eyebrow-dot"/> YOUR GLOBAL ACCOUNT</div><h1>Good to see you, Alex <span className="wave">✳</span></h1><p>Here’s what’s happening with your money today.</p></div><div className="heading-actions"><button className="button button-secondary" onClick={onTopup}><Plus size={17}/> Add money</button><button className="button button-primary" onClick={onSend}><ArrowUpRight size={17}/> Send money</button></div></div>
    <div className="stats-grid">
      <section className="stat-card stat-balance"><div className="balance-orbit orbit-one"/><div className="balance-orbit orbit-two"/><div className="balance-orbit orbit-three"/><div className="stat-head"><div className="stat-label"><span className="stat-icon stat-icon-light"><Wallet size={17}/></span> Total balance <CircleHelp size={14} className="hint-icon"/></div><button className="icon-button stat-more" aria-label="View balances" onClick={() => onNavigate("balances")}><MoreHorizontal size={19}/></button></div><div className="balance-number">{formatMoney(totalBalance)}</div><div className="balance-caption">Your total balance in USD</div><div className="balance-card-footer"><div className="mini-flags">{sortedBalances.map(b => <Flag key={b.currency} code={currencies[b.currency].countryCode}/>)}</div><span>Across {data.balances.length} currencies</span><button onClick={() => onNavigate("balances")} aria-label="View all balances"><ArrowUpRight size={18}/></button></div></section>
      <section className="stat-card"><div className="stat-head"><div className="stat-label"><span className="stat-icon stat-icon-purple"><ArrowUpRight size={18}/></span> Money sent</div><button className="icon-button" aria-label="View transfers" onClick={() => onNavigate("transfers")}><MoreHorizontal size={19}/></button></div><div className="stat-number">{formatMoney(sent)}</div><div className="stat-description"><span className="positive-pill"><ArrowUpRight size={13}/> {recent.length} transfers</span><span>in the last 30 days</span></div><div className="stat-bottom"><span>Moving money made simple</span><div className="tiny-bars" aria-hidden="true">{[30,46,40,65,53,76,66,100,79,94].map((n,i)=><i key={i} style={{height:`${n}%`}}/>)}</div></div></section>
      <section className="stat-card"><div className="stat-head"><div className="stat-label"><span className="stat-icon stat-icon-orange"><Clock3 size={17}/></span> In transit</div><button className="icon-button" aria-label="View transfers in transit" onClick={() => onNavigate("transfers")}><MoreHorizontal size={19}/></button></div><div className="stat-number">{formatMoney(transitTotal)}</div><div className="stat-description"><span className="transit-pill"><span/> {inTransit.length} in progress</span><span>payments on the way</span></div><div className="stat-bottom"><span>We’ll keep you updated</span><span className="round-arrow"><ArrowUpRight size={15}/></span></div></section>
    </div>
    <div className="overview-grid"><ActivityChart transfers={data.transfers} asOf={asOf}/><section className="panel balances-panel"><div className="panel-heading"><div><h2>Your balances</h2><p>Money ready to move</p></div><button className="text-link" onClick={() => onNavigate("balances")}>View all <ArrowRight size={14}/></button></div><div className="balance-list">{sortedBalances.map(balance => <button className="balance-row" key={balance.currency} onClick={() => onNavigate("balances")}><Flag code={currencies[balance.currency].countryCode}/><span className="balance-name"><strong>{balance.currency}</strong><small>{currencies[balance.currency].name}</small></span><span className="balance-value"><strong>{formatMoney(balance.amount, balance.currency)}</strong><small>Available</small></span></button>)}</div><button className="add-balance-button" onClick={onTopup}><span><Plus size={15}/></span> Add money to a balance <ArrowRight size={15}/></button></section></div>
    <section className="panel recent-panel"><div className="panel-heading recent-heading"><div><div className="title-with-count"><h2>Recent transfers</h2><span className="count-pill">{data.transfers.length}</span></div><p>A look at your latest transactions</p></div><button className="button button-small button-secondary" onClick={() => onNavigate("transfers")}>View all transfers <ArrowRight size={15}/></button></div><TransferTable transfers={data.transfers.slice(0, 5)} onDetail={onDetail}/></section>
    <div className="overview-footnote"><span><Zap size={13}/> Built for money on the move.</span><span><ArrowDownLeft size={13}/> Exchange rates and transactions are simulated in this demo.</span></div>
  </>;
}
