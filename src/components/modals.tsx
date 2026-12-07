"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check, CheckCircle2, ChevronDown, CircleHelp, Globe2, Info, Landmark, LoaderCircle, Plus, ShieldCheck, X } from "lucide-react";
import { countries, currencies, formatMoney, getQuote, type CurrencyCode } from "@/lib/currency";
import type { DashboardData, Transfer } from "@/lib/types";
import { Avatar, Flag, formatDate, StatusBadge } from "./ui";

function Modal({ title, subtitle, onClose, children }: { title: string; subtitle?: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><section className="modal" role="dialog" aria-modal="true" aria-label={title}><div className="modal-header"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button className="modal-close" aria-label="Close dialog" onClick={onClose}><X size={19}/></button></div>{children}</section></div>;
}

async function submitJson(url: string, body: unknown) {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Something went wrong. Please try again.");
  return result;
}

export function SendModal({ data, initialRecipientId, onClose, onSaved, onAddRecipient }: { data: DashboardData; initialRecipientId?: number; onClose: () => void; onSaved: () => Promise<void>; onAddRecipient: () => void }) {
  const [recipientId, setRecipientId] = useState(initialRecipientId ?? data.recipients[0]?.id ?? 0);
  const [sourceCurrency, setSourceCurrency] = useState<CurrencyCode>(data.balances.find(b => b.currency === "USD")?.currency ?? data.balances[0]?.currency ?? "USD");
  const [amount, setAmount] = useState("1000");
  const [note, setNote] = useState("");
  const [step, setStep] = useState<"details" | "review" | "success">("details");
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const recipient = data.recipients.find(person => person.id === recipientId);
  const balance = data.balances.find(item => item.currency === sourceCurrency);
  const amountNumber = Number(amount);
  const quote = getQuote(Number.isFinite(amountNumber) && amountNumber > 0 ? amountNumber : 0, sourceCurrency, recipient?.currency ?? "USD");
  function review(event: FormEvent) {
    event.preventDefault(); setError("");
    if (!recipient) return setError("Choose a recipient before continuing.");
    if (!Number.isFinite(amountNumber) || amountNumber < 1 || amountNumber > 1000000 || Math.round(amountNumber * 100) / 100 !== amountNumber) return setError("Enter an amount between 1 and 1,000,000 with up to two decimal places.");
    if (!balance || Number(balance.amount) < quote.total) return setError("Your selected balance doesn't have enough funds for this transfer and fee.");
    setStep("review");
  }
  async function send() {
    setError(""); setBusy(true);
    try {
      const result = await submitJson("/api/transfers", { recipientId, sourceCurrency, amount: amountNumber, note });
      setReference(result.reference); setStep("success"); await onSaved();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to create transfer."); } finally { setBusy(false); }
  }
  if (step === "success") return <Modal title="Transfer created" onClose={onClose}><div className="success-state"><span className="success-icon"><Check size={29}/></span><h3>Your money is on the move.</h3><p>Your demo transfer to {recipient?.name} has been created and is processing.</p><div className="success-reference"><span>Transfer reference</span><strong>{reference}</strong></div><button className="button button-primary full-width" onClick={onClose}>Done <Check size={17}/></button></div></Modal>;
  return <Modal title={step === "details" ? "Send money" : "Review your transfer"} subtitle={step === "details" ? "A little less distance between you and them." : "Everything look good? You're ready to go."} onClose={onClose}>
    <div className="step-indicator"><span className="step-active">1 <b>Details</b></span><i/><span className={step === "review" ? "step-active" : ""}>2 <b>Review</b></span></div>
    {step === "details" ? <form onSubmit={review} className="modal-form"><label className="field-label" htmlFor="send-recipient">Recipient <button type="button" className="label-action" onClick={onAddRecipient}>+ Add new</button></label><div className="modal-select"><select id="send-recipient" value={recipientId || ""} onChange={e => setRecipientId(Number(e.target.value))} required><option value="" disabled>Choose a recipient</option>{data.recipients.map(person => <option key={person.id} value={person.id}>{person.name} · {person.currency}</option>)}</select><ChevronDown size={16}/></div>
      <label className="field-label" htmlFor="send-amount">You send</label><div className="conversion-input modal-amount"><input id="send-amount" type="number" min="1" max="1000000" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} required/><div className="currency-select"><Flag code={currencies[sourceCurrency].countryCode}/><select aria-label="Sending currency" value={sourceCurrency} onChange={e => setSourceCurrency(e.target.value as CurrencyCode)}>{data.balances.map(item => <option key={item.currency}>{item.currency}</option>)}</select><ChevronDown size={14}/></div></div><div className="field-hint">Available balance: {balance ? formatMoney(balance.amount, sourceCurrency) : "—"}</div>
      <div className="quote-connector"><div><span><ArrowDown size={14}/></span><p>1 {sourceCurrency} = {quote.rate.toFixed(4)} {recipient?.currency ?? "USD"}</p><small>Demo rate</small></div><div><span><Plus size={13}/></span><p>Transfer fee</p><small>{formatMoney(quote.fee, sourceCurrency)}</small></div></div>
      <div className="receive-box"><span>Recipient gets</span><strong>{recipient ? formatMoney(quote.receiveAmount, recipient.currency) : "—"}</strong>{recipient && <Flag code={recipient.countryCode}/>}</div><label className="field-label" htmlFor="send-note">Reference <span>(optional)</span></label><input className="form-input" id="send-note" placeholder="What's this payment for?" maxLength={180} value={note} onChange={e => setNote(e.target.value)}/>{error && <div className="form-error" role="alert">{error}</div>}<button className="button button-primary full-width" type="submit" disabled={!data.recipients.length}>Review transfer <ArrowRight size={17}/></button><p className="modal-footnote"><ShieldCheck size={14}/> Demo only. No real money will be sent.</p></form> : <div className="modal-form"><div className="review-person"><Avatar name={recipient?.name ?? "Recipient"}/><div><strong>{recipient?.name}</strong><span>{recipient?.bankName} · •••• {recipient?.accountLast4}</span></div><Flag code={recipient?.countryCode ?? "US"}/></div><div className="review-lines"><div><span>You send</span><strong>{formatMoney(amountNumber, sourceCurrency)}</strong></div><div><span>Transfer fee</span><strong>{formatMoney(quote.fee, sourceCurrency)}</strong></div><div><span>Exchange rate</span><strong>1 {sourceCurrency} = {quote.rate.toFixed(4)} {recipient?.currency}</strong></div><div><span>They receive</span><strong>{formatMoney(quote.receiveAmount, recipient?.currency)}</strong></div><div className="review-total"><span>Total deducted</span><strong>{formatMoney(quote.total, sourceCurrency)}</strong></div></div>{note && <div className="review-note">Reference: {note}</div>}<div className="demo-notice"><Info size={17}/><span>This is a simulated transfer using an indicative rate. No real money moves.</span></div>{error && <div className="form-error" role="alert">{error}</div>}<div className="modal-actions"><button className="button button-secondary" onClick={() => { setError(""); setStep("details"); }}><ArrowLeft size={16}/> Back</button><button className="button button-primary" onClick={send} disabled={busy}>{busy ? <LoaderCircle className="spin" size={17}/> : <ArrowUpRight size={17}/>} {busy ? "Creating..." : "Confirm transfer"}</button></div></div>}
  </Modal>;
}

export function RecipientModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => Promise<void> }) {
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [countryCode, setCountryCode] = useState("US"); const [bankName, setBankName] = useState(""); const [accountLast4, setAccountLast4] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const country = countries.find(item => item.code === countryCode)!;
  async function save(event: FormEvent) { event.preventDefault(); setError(""); setBusy(true); try { await submitJson("/api/recipients", { name, email, countryCode, bankName, accountLast4 }); await onSaved(); onClose(); } catch (err) { setError(err instanceof Error ? err.message : "Unable to add recipient."); } finally { setBusy(false); } }
  return <Modal title="Add a recipient" subtitle="Save their details for an easier next time." onClose={onClose}><form onSubmit={save} className="modal-form recipient-form"><label className="field-label" htmlFor="recipient-name">Full name</label><input className="form-input" id="recipient-name" placeholder="e.g. Jamie Smith" value={name} onChange={e => setName(e.target.value)} minLength={2} maxLength={120} required/><label className="field-label" htmlFor="recipient-email">Email address <span>(optional)</span></label><input className="form-input" type="email" id="recipient-email" placeholder="jamie@example.com" value={email} onChange={e => setEmail(e.target.value)} maxLength={254}/><label className="field-label" htmlFor="recipient-country">Country</label><div className="modal-select"><select id="recipient-country" value={countryCode} onChange={e => setCountryCode(e.target.value)}>{countries.map(item => <option value={item.code} key={item.code}>{item.name} · {item.currency}</option>)}</select><ChevronDown size={16}/></div><div className="two-fields"><div><label className="field-label" htmlFor="recipient-bank">Bank name</label><input className="form-input" id="recipient-bank" placeholder="Bank name" value={bankName} onChange={e => setBankName(e.target.value)} minLength={2} maxLength={120} required/></div><div><label className="field-label" htmlFor="recipient-account">Last 4 digits</label><input className="form-input" id="recipient-account" inputMode="numeric" pattern="[0-9]{4}" placeholder="1234" maxLength={4} value={accountLast4} onChange={e => setAccountLast4(e.target.value.replace(/\D/g, ""))} required/></div></div><div className="demo-notice"><Landmark size={17}/><span>Only the last four digits are stored in this demo. Payments to this recipient will be in {country.currency}.</span></div>{error && <div className="form-error" role="alert">{error}</div>}<button className="button button-primary full-width" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17}/> : <Plus size={17}/>} {busy ? "Adding..." : "Add recipient"}</button></form></Modal>;
}

export function TopupModal({ data, initialCurrency, onClose, onSaved }: { data: DashboardData; initialCurrency?: CurrencyCode; onClose: () => void; onSaved: () => Promise<void> }) {
  const [currency, setCurrency] = useState<CurrencyCode>(initialCurrency ?? data.balances.find(b => b.currency === "USD")?.currency ?? data.balances[0]?.currency ?? "USD"); const [amount, setAmount] = useState("500"); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function save(event: FormEvent) { event.preventDefault(); setError(""); setBusy(true); try { await submitJson("/api/balances", { currency, amount: Number(amount) }); await onSaved(); onClose(); } catch (err) { setError(err instanceof Error ? err.message : "Unable to add funds."); } finally { setBusy(false); } }
  return <Modal title="Add money" subtitle="Top up a balance to keep things moving." onClose={onClose}><form className="modal-form" onSubmit={save}><label className="field-label" htmlFor="topup-currency">Add to balance</label><div className="modal-select"><select id="topup-currency" value={currency} onChange={e => setCurrency(e.target.value as CurrencyCode)}>{data.balances.map(item => <option value={item.currency} key={item.currency}>{item.currency} — {currencies[item.currency].name}</option>)}</select><ChevronDown size={16}/></div><label className="field-label" htmlFor="topup-amount">Amount</label><div className="conversion-input modal-amount"><input id="topup-amount" type="number" min="1" max="100000" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} required/><div className="currency-fixed"><Flag code={currencies[currency].countryCode}/>{currency}</div></div><div className="demo-notice"><Info size={17}/><span>This adds simulated funds to your demo balance. No payment method is charged.</span></div>{error && <div className="form-error" role="alert">{error}</div>}<button className="button button-primary full-width" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17}/> : <Plus size={17}/>} {busy ? "Adding..." : "Add demo money"}</button></form></Modal>;
}

export function TransferDetailModal({ transfer, onClose }: { transfer: Transfer; onClose: () => void }) {
  return <Modal title="Transfer details" subtitle={transfer.reference} onClose={onClose}><div className="modal-form"><div className="detail-amount"><span>Amount sent</span><strong>{formatMoney(transfer.amount, transfer.sourceCurrency)}</strong><StatusBadge status={transfer.status}/></div><div className="review-person"><Avatar name={transfer.recipientName}/><div><strong>{transfer.recipientName}</strong><span>{transfer.bankName} · {transfer.destinationCurrency}</span></div><Flag code={transfer.recipientCountryCode}/></div><div className="review-lines"><div><span>Date created</span><strong>{formatDate(transfer.createdAt)}</strong></div><div><span>They receive</span><strong>{formatMoney(transfer.receiveAmount, transfer.destinationCurrency)}</strong></div><div><span>Exchange rate</span><strong>1 {transfer.sourceCurrency} = {Number(transfer.exchangeRate).toFixed(4)} {transfer.destinationCurrency}</strong></div><div><span>Fee</span><strong>{formatMoney(transfer.fee, transfer.sourceCurrency)}</strong></div><div><span>Reference</span><strong>{transfer.reference}</strong></div>{transfer.note && <div><span>Payment note</span><strong>{transfer.note}</strong></div>}</div><div className="demo-notice"><Info size={17}/><span>This transaction is part of the CrossBorder demo.</span></div><button className="button button-secondary full-width" onClick={onClose}>Close</button></div></Modal>;
}

export function HelpModal({ onClose }: { onClose: () => void }) {
  return <Modal title="We're here to help" subtitle="A little help, wherever you are." onClose={onClose}><div className="modal-form"><div className="help-illustration"><span><CircleHelp size={29}/></span><Globe2 size={76} strokeWidth={1}/></div><h3 className="help-title">Welcome to CrossBorder</h3><p className="help-copy">Explore the demo by sending a simulated transfer, adding a recipient, or topping up a balance. Your changes are saved to the project database.</p><div className="demo-notice"><Info size={17}/><span>No real funds move and exchange rates are illustrative. This demo does not connect to a bank.</span></div><button className="button button-primary full-width" onClick={onClose}>Got it <CheckCircle2 size={17}/></button></div></Modal>;
}
