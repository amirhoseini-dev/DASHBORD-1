import { db } from "@/db";
import { balances, recipients, transfers } from "@/db/schema";
import { and, desc, eq, sql } from "drizzle-orm";
import { getQuote, type CurrencyCode } from "./currency";
import type { DashboardData, TransferStatus } from "./types";

const demoRecipients = [
  { name: "Sophie Laurent", email: "sophie@example.com", country: "France", countryCode: "FR", currency: "EUR", bankName: "BNP Paribas", accountLast4: "2849" },
  { name: "James Wilson", email: "james@example.com", country: "United Kingdom", countryCode: "GB", currency: "GBP", bankName: "Barclays", accountLast4: "4821" },
  { name: "Olivia Chen", email: "olivia@example.com", country: "Singapore", countryCode: "SG", currency: "SGD", bankName: "DBS Bank", accountLast4: "9012" },
  { name: "Mateo Garcia", email: "mateo@example.com", country: "Canada", countryCode: "CA", currency: "CAD", bankName: "TD Canada Trust", accountLast4: "5542" },
  { name: "Priya Sharma", email: "priya@example.com", country: "India", countryCode: "IN", currency: "INR", bankName: "HDFC Bank", accountLast4: "3378" },
  { name: "Emma Thompson", email: "emma@example.com", country: "United States", countryCode: "US", currency: "USD", bankName: "Chase", accountLast4: "6631" },
];

function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(12, 0, 0, 0);
  return date;
}

export async function ensureDemoData() {
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(8394102)`);
    const existing = await tx.select({ id: recipients.id }).from(recipients).limit(1);
    if (existing.length) return;

    const people = await tx.insert(recipients).values(demoRecipients).returning();
    await tx.insert(balances).values([
      { currency: "USD", amount: "64852.50" },
      { currency: "EUR", amount: "36210.00" },
      { currency: "GBP", amount: "19145.00" },
    ]).onConflictDoNothing();

    const history = [
      { person: 0, amount: 2450, days: 1, status: "completed", note: "Design services" },
      { person: 1, amount: 1250, days: 2, status: "processing", note: "Project payment" },
      { person: 2, amount: 890, days: 4, status: "completed", note: "Invoice #1024" },
      { person: 3, amount: 3200, days: 6, status: "completed", note: "Consulting" },
      { person: 4, amount: 1800, days: 8, status: "pending", note: "Monthly payment" },
      { person: 5, amount: 675, days: 11, status: "completed", note: "Services" },
      { person: 0, amount: 2100, days: 21, status: "completed", note: "Project payment" },
      { person: 1, amount: 4100, days: 37, status: "completed", note: "Invoice #0921" },
      { person: 2, amount: 2300, days: 49, status: "completed", note: "Consulting" },
      { person: 3, amount: 5100, days: 68, status: "completed", note: "Project payment" },
      { person: 4, amount: 1850, days: 82, status: "completed", note: "Services" },
      { person: 0, amount: 3700, days: 100, status: "completed", note: "Invoice #0812" },
      { person: 1, amount: 2850, days: 126, status: "completed", note: "Project payment" },
      { person: 2, amount: 4550, days: 149, status: "completed", note: "Consulting" },
      { person: 3, amount: 3100, days: 172, status: "completed", note: "Services" },
    ];
    await tx.insert(transfers).values(history.map((item, index) => {
      const person = people[item.person];
      const quote = getQuote(item.amount, "USD", person.currency as CurrencyCode);
      return {
        reference: `CB-${String(240201 - index).padStart(6, "0")}`,
        recipientId: person.id,
        sourceCurrency: "USD",
        destinationCurrency: person.currency,
        amount: item.amount.toFixed(2),
        receiveAmount: quote.receiveAmount.toFixed(2),
        exchangeRate: quote.rate.toFixed(6),
        fee: quote.fee.toFixed(2),
        status: item.status,
        note: item.note,
        createdAt: daysAgo(item.days),
      };
    }));
  });
}

export async function getDashboardData(): Promise<DashboardData> {
  await ensureDemoData();
  const [people, wallets, payments] = await Promise.all([
    db.select().from(recipients).where(eq(recipients.active, true)).orderBy(recipients.name),
    db.select().from(balances).orderBy(balances.currency),
    db.select({
      id: transfers.id, reference: transfers.reference, recipientId: transfers.recipientId,
      recipientName: recipients.name, recipientCountryCode: recipients.countryCode, bankName: recipients.bankName,
      sourceCurrency: transfers.sourceCurrency, destinationCurrency: transfers.destinationCurrency,
      amount: transfers.amount, receiveAmount: transfers.receiveAmount, exchangeRate: transfers.exchangeRate,
      fee: transfers.fee, status: transfers.status, note: transfers.note, createdAt: transfers.createdAt,
    }).from(transfers).innerJoin(recipients, eq(transfers.recipientId, recipients.id)).orderBy(desc(transfers.createdAt), desc(transfers.id)),
  ]);
  return {
    recipients: people.map((person) => ({ ...person, currency: person.currency as CurrencyCode, createdAt: person.createdAt.toISOString() })),
    balances: wallets.map((wallet) => ({ ...wallet, currency: wallet.currency as CurrencyCode, updatedAt: wallet.updatedAt.toISOString() })),
    transfers: payments.map((payment) => ({ ...payment, sourceCurrency: payment.sourceCurrency as CurrencyCode, destinationCurrency: payment.destinationCurrency as CurrencyCode, status: payment.status as TransferStatus, createdAt: payment.createdAt.toISOString() })),
  };
}

export async function getActiveRecipient(id: number) {
  const [person] = await db.select().from(recipients).where(and(eq(recipients.id, id), eq(recipients.active, true))).limit(1);
  return person;
}
