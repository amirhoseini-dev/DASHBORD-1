"use client";

import { ArrowUpRight, ChevronRight } from "lucide-react";
import { formatMoney } from "@/lib/currency";
import type { Transfer } from "@/lib/types";
import { Avatar, EmptyState, formatDate, StatusBadge } from "./ui";

export function TransferTable({ transfers, onDetail }: { transfers: Transfer[]; onDetail: (transfer: Transfer) => void }) {
  if (!transfers.length) return <EmptyState title="No transfers found" text="Try another search or make your first transfer."/>;
  return <div className="table-scroll"><table className="transfer-table"><thead><tr><th>RECIPIENT</th><th>DATE</th><th>AMOUNT</th><th>STATUS</th><th aria-label="Details"/></tr></thead><tbody>
    {transfers.map(transfer => <tr key={transfer.id} onClick={() => onDetail(transfer)} tabIndex={0} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onDetail(transfer); } }} aria-label={`View transfer to ${transfer.recipientName}`}>
      <td><div className="person-cell"><Avatar name={transfer.recipientName}/><span><strong>{transfer.recipientName}</strong><small>{transfer.bankName} · {transfer.destinationCurrency}</small></span></div></td>
      <td><span className="table-date">{formatDate(transfer.createdAt)}</span></td>
      <td><span className="table-amount">{formatMoney(transfer.amount, transfer.sourceCurrency)}</span><small className="table-sub">{transfer.sourceCurrency} <ArrowUpRight size={11}/> {transfer.destinationCurrency}</small></td>
      <td><StatusBadge status={transfer.status}/></td><td><button className="table-action" aria-label={`View transfer to ${transfer.recipientName}`} onClick={event => { event.stopPropagation(); onDetail(transfer); }}><ChevronRight size={17}/></button></td>
    </tr>)}
  </tbody></table></div>;
}
