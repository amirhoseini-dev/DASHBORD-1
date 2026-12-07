import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { balances } from "@/db/schema";
import { ensureDemoData } from "@/lib/data";
import { isCurrency, roundMoney } from "@/lib/currency";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const currency = typeof body.currency === "string" ? body.currency : "";
    const amount = Number(body.amount);
    if (!isCurrency(currency) || !Number.isFinite(amount) || amount < 1 || amount > 100000 || roundMoney(amount) !== amount) {
      return Response.json({ error: "Enter a valid amount between 1 and 100,000, with up to two decimal places." }, { status: 400 });
    }
    await ensureDemoData();
    const [wallet] = await db.update(balances).set({ amount: sql`${balances.amount} + ${amount.toFixed(2)}`, updatedAt: new Date() }).where(eq(balances.currency, currency)).returning();
    if (!wallet) return Response.json({ error: "Balance not found." }, { status: 404 });
    return Response.json({ ok: true, amount: wallet.amount });
  } catch (error) {
    if (error instanceof SyntaxError) return Response.json({ error: "Invalid request." }, { status: 400 });
    console.error("Failed to add demo funds", error);
    return Response.json({ error: "Unable to add demo funds." }, { status: 500 });
  }
}
