CREATE TABLE "balances" (
	"currency" varchar(3) PRIMARY KEY NOT NULL,
	"amount" numeric(16, 2) DEFAULT '0' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recipients" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(120) NOT NULL,
	"email" varchar(254) DEFAULT '' NOT NULL,
	"country" varchar(80) NOT NULL,
	"country_code" varchar(2) NOT NULL,
	"currency" varchar(3) NOT NULL,
	"bank_name" varchar(120) NOT NULL,
	"account_last4" varchar(4) NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transfers" (
	"id" serial PRIMARY KEY NOT NULL,
	"reference" varchar(32) NOT NULL,
	"recipient_id" integer NOT NULL,
	"source_currency" varchar(3) NOT NULL,
	"destination_currency" varchar(3) NOT NULL,
	"amount" numeric(16, 2) NOT NULL,
	"receive_amount" numeric(16, 2) NOT NULL,
	"exchange_rate" numeric(18, 6) NOT NULL,
	"fee" numeric(16, 2) NOT NULL,
	"status" varchar(20) NOT NULL,
	"note" varchar(180) DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "transfers_reference_unique" UNIQUE("reference")
);
--> statement-breakpoint
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_recipient_id_recipients_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."recipients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "transfers_created_at_idx" ON "transfers" USING btree ("created_at");