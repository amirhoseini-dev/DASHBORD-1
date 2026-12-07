import test from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq, sql } from 'drizzle-orm';
import { chromium } from '@playwright/test';
import { balances, recipients, transfers } from '../src/db/schema.ts';

const base = process.env.TEST_BASE_URL || 'http://localhost:3000';
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);

test('desktop and mobile user workflows', { timeout: 90000 }, async () => {
  const browser = await chromium.launch({ headless: true });
  let recipientId;
  let reference;
  let debit = 0;
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: /Good to see you, Alex/ }).waitFor();
    assert.equal(await page.getByText('Transfer activity', { exact: true }).count(), 1);
    assert.equal(await page.evaluate(() => document.body.scrollWidth), 1440);

    await page.getByRole('button', { name: 'Transfers', exact: true }).click();
    await page.getByPlaceholder('Search transfers').fill('Sophie');
    assert.ok((await page.locator('.transfer-table tbody tr').count()) > 0);
    assert.equal(await page.locator('.transfer-table tbody tr').filter({ hasNotText: 'Sophie' }).count(), 0);
    await page.getByPlaceholder('Search transfers').fill('');

    await page.getByRole('button', { name: 'Exchange rates', exact: true }).click();
    await page.getByLabel('Amount to convert').fill('250');
    assert.equal(await page.getByLabel('Estimated amount received').inputValue(), '230.00');
    await page.getByRole('button', { name: 'Swap currencies' }).click();
    assert.equal(await page.getByLabel('Estimated amount received').inputValue(), '271.74');

    await page.getByRole('button', { name: 'Recipients', exact: true }).click();
    await page.getByRole('button', { name: 'Add recipient', exact: true }).click();
    let modal = page.getByRole('dialog', { name: 'Add a recipient' });
    await modal.getByLabel('Full name').fill('Browser Test');
    await modal.getByLabel('Email address').fill('browser@example.com');
    await modal.getByLabel('Country').selectOption('FR');
    await modal.getByLabel('Bank name').fill('Test Bank');
    await modal.getByLabel('Last 4 digits').fill('4321');
    const [recipientResponse] = await Promise.all([
      page.waitForResponse(response => response.url().endsWith('/api/recipients') && response.request().method() === 'POST'),
      modal.getByRole('button', { name: 'Add recipient', exact: true }).click(),
    ]);
    assert.equal(recipientResponse.status(), 201);
    recipientId = (await recipientResponse.json()).id;
    const card = page.locator('.recipient-card').filter({ hasText: 'Browser Test' });
    await card.waitFor();
    await card.getByRole('button', { name: 'Send money' }).click();
    modal = page.getByRole('dialog', { name: 'Send money' });
    await modal.getByLabel('You send').fill('25');
    await modal.getByRole('button', { name: 'Review transfer' }).click();
    modal = page.getByRole('dialog', { name: 'Review your transfer' });
    assert.ok(await modal.getByText('€23.00').count());
    const [transferResponse] = await Promise.all([
      page.waitForResponse(response => response.url().endsWith('/api/transfers') && response.request().method() === 'POST'),
      modal.getByRole('button', { name: 'Confirm transfer' }).click(),
    ]);
    assert.equal(transferResponse.status(), 201);
    reference = (await transferResponse.json()).reference;
    debit = 27;
    await page.getByRole('dialog', { name: 'Transfer created' }).getByText(reference).waitFor();
    await page.getByRole('dialog', { name: 'Transfer created' }).getByRole('button', { name: 'Done' }).click();
    page.once('dialog', dialog => dialog.accept());
    const [deleteResponse] = await Promise.all([
      page.waitForResponse(response => response.url().includes('/api/recipients?id=') && response.request().method() === 'DELETE'),
      card.getByRole('button', { name: 'Remove Browser Test' }).click(),
    ]);
    assert.equal(deleteResponse.status(), 200);
    await card.waitFor({ state: 'hidden' });

    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
    mobile.on('pageerror', error => errors.push(error.message));
    await mobile.goto(base, { waitUntil: 'networkidle' });
    assert.equal(await mobile.evaluate(() => document.body.scrollWidth), 390);
    assert.equal(await mobile.locator('.top-profile .avatar').isVisible(), true);
    await mobile.getByRole('button', { name: 'Open menu' }).click();
    await mobile.getByRole('button', { name: 'Balances', exact: true }).click();
    await mobile.getByRole('heading', { name: 'Balances', exact: true }).waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    if (reference) await db.delete(transfers).where(eq(transfers.reference, reference));
    if (recipientId) await db.delete(recipients).where(eq(recipients.id, recipientId));
    if (debit) await db.update(balances).set({ amount: sql`${balances.amount} + ${debit.toFixed(2)}` }).where(eq(balances.currency, 'USD'));
    await pool.end();
  }
});
