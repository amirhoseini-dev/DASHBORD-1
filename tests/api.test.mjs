import test from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { eq, sql } from 'drizzle-orm';
import { balances, recipients, transfers } from '../src/db/schema.ts';

const base = process.env.TEST_BASE_URL || 'http://localhost:3000';
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);
async function request(path, options) {
  const response = await fetch(`${base}${path}`, options);
  return { response, data: await response.json() };
}
const post = (body) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

test('health, validation, recipients, top-ups, transfers, and history', async () => {
  let recipientId;
  let reference;
  let topupApplied = false;
  let transferApplied = false;
  let parallelReferences = [];
  let parallelDebits = 0;
  try {
    let result = await request('/api/health');
    assert.equal(result.response.status, 200);
    assert.equal(result.data.ok, true);
    result = await request('/api/dashboard');
    assert.equal(result.response.status, 200);
    assert.ok(result.data.balances.length >= 3);
    const startingBalance = Number(result.data.balances.find(item => item.currency === 'USD').amount);
    const startingCount = result.data.transfers.length;

    result = await request('/api/recipients', post({ name: 'A', countryCode: 'US', bankName: 'Bank', accountLast4: '12' }));
    assert.equal(result.response.status, 400);
    result = await request('/api/transfers', post({ recipientId: 1, sourceCurrency: 'USD', amount: -10 }));
    assert.equal(result.response.status, 400);
    result = await request('/api/balances', post({ currency: 'USD', amount: 1.234 }));
    assert.equal(result.response.status, 400);

    result = await request('/api/recipients', post({ name: 'Integration Test', email: 'test@example.com', countryCode: 'FR', bankName: 'Test Bank', accountLast4: '1234' }));
    assert.equal(result.response.status, 201);
    recipientId = result.data.id;
    result = await request('/api/dashboard');
    assert.ok(result.data.recipients.some(person => person.id === recipientId && person.currency === 'EUR'));

    result = await request('/api/balances', post({ currency: 'USD', amount: 100 }));
    assert.equal(result.response.status, 200);
    topupApplied = true;
    assert.equal(Number(result.data.amount), startingBalance + 100);

    result = await request('/api/transfers', post({ recipientId, sourceCurrency: 'USD', amount: 50, note: 'Integration test' }));
    assert.equal(result.response.status, 201);
    transferApplied = true;
    reference = result.data.reference;
    result = await request('/api/dashboard');
    assert.equal(Number(result.data.balances.find(item => item.currency === 'USD').amount), startingBalance + 48);
    assert.equal(result.data.transfers.length, startingCount + 1);
    const payment = result.data.transfers.find(item => item.reference === reference);
    assert.equal(payment.status, 'processing');
    assert.equal(Number(payment.receiveAmount), 46);
    assert.equal(Number(payment.fee), 2);

    result = await request('/api/transfers', post({ recipientId, sourceCurrency: 'USD', amount: 1000000 }));
    assert.equal(result.response.status, 400);
    assert.match(result.data.error, /enough funds/i);

    const largeAmount = Math.floor((startingBalance + 48) * 0.6);
    const attempts = await Promise.all([1, 2].map(() => request('/api/transfers', post({ recipientId, sourceCurrency: 'USD', amount: largeAmount }))));
    parallelReferences = attempts.filter(item => item.response.status === 201).map(item => item.data.reference);
    const largeFee = Math.round(Math.max(2, largeAmount * 0.005) * 100) / 100;
    parallelDebits = parallelReferences.length * (largeAmount + largeFee);
    assert.equal(parallelReferences.length, 1, 'only one concurrent transfer may spend the same balance');
    assert.equal(attempts.filter(item => item.response.status === 400).length, 1);

    result = await request(`/api/recipients?id=${recipientId}`, { method: 'DELETE' });
    assert.equal(result.response.status, 200);
    result = await request('/api/dashboard');
    assert.equal(result.data.recipients.some(person => person.id === recipientId), false);
    assert.equal(result.data.transfers.some(item => item.reference === reference), true);
  } finally {
    if (reference) await db.delete(transfers).where(eq(transfers.reference, reference));
    for (const parallelReference of parallelReferences) await db.delete(transfers).where(eq(transfers.reference, parallelReference));
    if (recipientId) await db.delete(recipients).where(eq(recipients.id, recipientId));
    const delta = (topupApplied ? 100 : 0) - (transferApplied ? 52 : 0) - parallelDebits;
    if (delta) await db.update(balances).set({ amount: sql`${balances.amount} - ${delta.toFixed(2)}` }).where(eq(balances.currency, 'USD'));
    await pool.end();
  }
});
