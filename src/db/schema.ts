import { boolean, index, integer, numeric, pgTable, serial, timestamp, varchar } from "drizzle-orm/pg-core";

export const recipients = pgTable("recipients", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 254 }).notNull().default(""),
  country: varchar("country", { length: 80 }).notNull(),
  countryCode: varchar("country_code", { length: 2 }).notNull(),
  currency: varchar("currency", { length: 3 }).notNull(),
  bankName: varchar("bank_name", { length: 120 }).notNull(),
  accountLast4: varchar("account_last4", { length: 4 }).notNull(),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const balances = pgTable("balances", {
  currency: varchar("currency", { length: 3 }).primaryKey(),
  amount: numeric("amount", { precision: 16, scale: 2 }).notNull().default("0"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const transfers = pgTable("transfers", {
  id: serial("id").primaryKey(),
  reference: varchar("reference", { length: 32 }).notNull().unique(),
  recipientId: integer("recipient_id").notNull().references(() => recipients.id),
  sourceCurrency: varchar("source_currency", { length: 3 }).notNull(),
  destinationCurrency: varchar("destination_currency", { length: 3 }).notNull(),
  amount: numeric("amount", { precision: 16, scale: 2 }).notNull(),
  receiveAmount: numeric("receive_amount", { precision: 16, scale: 2 }).notNull(),
  exchangeRate: numeric("exchange_rate", { precision: 18, scale: 6 }).notNull(),
  fee: numeric("fee", { precision: 16, scale: 2 }).notNull(),
  status: varchar("status", { length: 20 }).notNull(),
  note: varchar("note", { length: 180 }).notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("transfers_created_at_idx").on(table.createdAt)]);
