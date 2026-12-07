import { randomBytes } from "node:crypto";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { balances, transfers } from "@/db/schema";
import { ensureDemoData, getActiveRecipient } from "@/lib/data";
import { getQuote, isCurrency, roundMoney } from "@/lib/currency";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const recipientId = Number(body.recipientId);
    const amount = Number(body.amount);
    const sourceCurrency = typeof body.sourceCurrency === "string" ? body.sourceCurrency : "";
    const note = typeof body.note === "string" ? body.note.trim() : "";
    if (!Number.isInteger(recipientId) || recipientId < 1 || !Number.isFinite(amount) || amount < 1 || amount > 1000000 || roundMoney(amount) !== amount || !isCurrency(sourceCurrency) || note.length > 180) {
      return Response.json({ error: "Please enter a valid recipient, currency, and amount between 1 and 1,000,000 (up to two decimal places)." }, { status: 400 });
    }
    await ensureDemoData();
    const recipient = await getActiveRecipient(recipientId);
    if (!recipient || !isCurrency(recipient.currency)) return Response.json({ error: "Recipient not found." }, { status: 404 });
    const quote = getQuote(amount, sourceCurrency, recipient.currency);
    const reference = `CB-${randomBytes(4).toString("hex").toUpperCase()}`;
    const result = await db.transaction(async (tx) => {
      const [wallet] = await tx.update(balances)
        .set({ amount: sql`${balances.amount} - ${quote.total.toFixed(2)}`, updatedAt: new Date() })
        .where(and(eq(balances.currency, sourceCurrency), gte(balances.amount, quote.total.toFixed(2))))
        .returning();
      if (!wallet) throw new Error("INSUFFICIENT_BALANCE");
      const [transfer] = await tx.insert(transfers).values({
        reference, recipientId, sourceCurrency, destinationCurrency: recipient.currency,
        amount: amount.toFixed(2), receiveAmount: quote.receiveAmount.toFixed(2),
        exchangeRate: quote.rate.toFixed(6), fee: quote.fee.toFixed(2), status: "processing", note,
      }).returning();
      return transfer;
    });
    return Response.json({ id: result.id, reference: result.reference }, { status: 201 });
  } catch (error) {
    if (error instanceof SyntaxError) return Response.json({ error: "Invalid request." }, { status: 400 });
    if (error instanceof Error && error.message === "INSUFFICIENT_BALANCE") return Response.json({ error: "Your selected balance doesn't have enough funds for this transfer and fee." }, { status: 400 });
    console.error("Failed to create transfer", error);
    return Response.json({ error: "Unable to create transfer. Please try again." }, { status: 500 });
  }
}
