import test from 'node:test';
import assert from 'node:assert/strict';
import { countries, currencies, currencyCodes, formatMoney, getQuote, getRate, isCurrency, roundMoney } from '../src/lib/currency.ts';

test('currency validation accepts only supported own properties', () => {
  assert.equal(isCurrency('USD'), true);
  assert.equal(isCurrency('EUR'), true);
  assert.equal(isCurrency('usd'), false);
  assert.equal(isCurrency('__proto__'), false);
  assert.equal(currencyCodes.length, 6);
  for (const country of countries) assert.ok(isCurrency(country.currency));
});

test('rates are consistent in both directions and for the same currency', () => {
  assert.equal(getRate('USD', 'EUR'), 0.92);
  assert.equal(getRate('GBP', 'GBP'), 1);
  assert.ok(Math.abs(getRate('USD', 'GBP') * getRate('GBP', 'USD') - 1) < 1e-10);
  assert.equal(currencies.INR.perUsd, 83.2);
});

test('quotes calculate conversion, percentage fee, and total', () => {
  assert.deepEqual(getQuote(1000, 'USD', 'EUR'), { rate: 0.92, fee: 5, total: 1005, receiveAmount: 920 });
  assert.deepEqual(getQuote(100, 'USD', 'GBP'), { rate: 0.79, fee: 2, total: 102, receiveAmount: 79 });
  const crossCurrency = getQuote(100, 'EUR', 'GBP');
  assert.equal(crossCurrency.receiveAmount, 85.87);
  assert.equal(crossCurrency.total, 102);
});

test('money is rounded and formatted consistently', () => {
  assert.equal(roundMoney(1.005), 1.01);
  assert.equal(formatMoney(1234.5, 'USD'), '$1,234.50');
  assert.equal(formatMoney(1234.5, 'EUR'), '€1,234.50');
  assert.equal(formatMoney(10, 'unknown'), '$10.00');
});
