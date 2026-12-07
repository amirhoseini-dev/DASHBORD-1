import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { recipients } from "@/db/schema";
import { ensureDemoData } from "@/lib/data";
import { countries } from "@/lib/currency";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const bankName = typeof body.bankName === "string" ? body.bankName.trim() : "";
    const accountLast4 = typeof body.accountLast4 === "string" ? body.accountLast4.trim() : "";
    const country = countries.find((item) => item.code === body.countryCode);
    if (name.length < 2 || name.length > 120 || bankName.length < 2 || bankName.length > 120 || !/^\d{4}$/.test(accountLast4) || !country || email.length > 254 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
      return Response.json({ error: "Please provide a valid name, bank, country, email, and four account digits." }, { status: 400 });
    }
    await ensureDemoData();
    const [recipient] = await db.insert(recipients).values({ name, email, bankName, accountLast4, country: country.name, countryCode: country.code, currency: country.currency }).returning();
    return Response.json({ id: recipient.id }, { status: 201 });
  } catch (error) {
    if (error instanceof SyntaxError) return Response.json({ error: "Invalid request." }, { status: 400 });
    console.error("Failed to create recipient", error);
    return Response.json({ error: "Unable to add recipient. Please try again." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const id = Number(new URL(request.url).searchParams.get("id"));
    if (!Number.isInteger(id) || id < 1) return Response.json({ error: "Invalid recipient." }, { status: 400 });
    const [recipient] = await db.update(recipients).set({ active: false }).where(and(eq(recipients.id, id), eq(recipients.active, true))).returning();
    if (!recipient) return Response.json({ error: "Recipient not found." }, { status: 404 });
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Failed to remove recipient", error);
    return Response.json({ error: "Unable to remove recipient." }, { status: 500 });
  }
}
