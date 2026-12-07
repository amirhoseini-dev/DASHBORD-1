# CrossBorder

CrossBorder is a demo workspace for managing international payment activity. It includes a responsive dashboard, multi-currency balances, recipients, simulated transfers, exchange estimates, search, notifications, and CSV export. Changes persist in PostgreSQL.

## Requirements

- Node.js 22 or later and npm
- PostgreSQL 14 or later

## Setup and run

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and set `DATABASE_URL` to your PostgreSQL connection string.
3. Create the database, then apply the schema: `npx drizzle-kit push`
4. Start the app: `npm run dev`
5. Open `http://localhost:3000`.

The first dashboard request seeds a demo workspace when the recipients table is empty. An initial SQL migration is available in `drizzle/`; on a fresh database it can alternatively be applied with `npx drizzle-kit migrate`. Do not run `migrate` against a database where the same schema was already applied with `push` unless migration history has been reconciled.

For a production build, run `npm run build` followed by `npm run start`.

## Tests

With PostgreSQL configured and the application running at `http://localhost:3000`:

```sh
node --experimental-strip-types --test --test-concurrency=1 tests/currency.test.mjs tests/api.test.mjs
npx playwright install --with-deps chromium
node --experimental-strip-types --test tests/browser.test.mjs
```

Set `TEST_BASE_URL` to test another running instance. Integration and browser tests create temporary demo records and restore the balance they change. Run them against a dedicated test database, not a shared or production database.

## Configuration and structure

- `.env`: `DATABASE_URL` for the application and Drizzle configuration.
- `src/app/`: pages, styles, and API route handlers.
- `src/components/`: dashboard screens and interactive dialogs.
- `src/db/`: Drizzle client and PostgreSQL schema.
- `src/lib/`: demo seed data, currency calculations, and shared types.
- `drizzle/`: generated SQL migration and metadata.
- `tests/`: currency, HTTP integration, and browser workflow tests.

## Demo limitations

Transfers, balance top-ups, fees, and exchange rates are simulated; no funds move and no payment provider is connected. Rates are fixed in `src/lib/currency.ts` and are not live. Transfer statuses do not automatically settle. The demo has no authentication, authorization, tenant isolation, or production security controls. Only the last four account digits are collected. Do not use real financial information or deploy this demo as a financial service.
