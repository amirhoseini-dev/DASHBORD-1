import type { CurrencyCode } from "./currency";

export type Recipient = {
  id: number;
  name: string;
  email: string;
  country: string;
  countryCode: string;
  currency: CurrencyCode;
  bankName: string;
  accountLast4: string;
  createdAt: string;
};

export type Balance = { currency: CurrencyCode; amount: string; updatedAt: string };
export type TransferStatus = "completed" | "processing" | "pending" | "failed";
export type Transfer = {
  id: number;
  reference: string;
  recipientId: number;
  recipientName: string;
  recipientCountryCode: string;
  bankName: string;
  sourceCurrency: CurrencyCode;
  destinationCurrency: CurrencyCode;
  amount: string;
  receiveAmount: string;
  exchangeRate: string;
  fee: string;
  status: TransferStatus;
  note: string;
  createdAt: string;
};
export type DashboardData = { recipients: Recipient[]; balances: Balance[]; transfers: Transfer[] };
