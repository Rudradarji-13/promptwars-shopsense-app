import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseCSV, generateSampleCSV } from '../utils/csvParser.js';

describe('CSV Parser (node:test)', () => {
  it('handles CRLF (\\r\\n), CR (\\r), and LF (\\n) line endings', () => {
    const crlf = 'name,qty,price,expiry date,avg daily sales\r\nMilk,10,50,2026-12-31,2\r\nBread,5,40,2026-12-30,1';
    const resultCrlf = parseCSV(crlf);
    assert.equal(resultCrlf.errors.length, 0);
    assert.equal(resultCrlf.items.length, 2);

    const crOnly = 'name,qty,price,expiry date,avg daily sales\rMilk,10,50,2026-12-31,2\rBread,5,40,2026-12-30,1';
    const resultCr = parseCSV(crOnly);
    assert.equal(resultCr.errors.length, 0);
    assert.equal(resultCr.items.length, 2);

    const lfOnly = 'name,qty,price,expiry date,avg daily sales\nMilk,10,50,2026-12-31,2\nBread,5,40,2026-12-30,1';
    const resultLf = parseCSV(lfOnly);
    assert.equal(resultLf.errors.length, 0);
    assert.equal(resultLf.items.length, 2);
  });

  it('strips UTF-8 BOM automatically', () => {
    const withBom = '\uFEFFname,qty,price,expiry date,avg daily sales\nMilk,10,50,2026-12-31,2';
    const result = parseCSV(withBom);
    assert.equal(result.errors.length, 0);
    assert.equal(result.items.length, 1);
    assert.equal(result.items[0].name, 'Milk');
  });

  it('handles header aliases and case-insensitivity with spaces or underscores', () => {
    const csv = '  PRODUCT , Stock , Selling_Price , Expiry_Date , Daily Sales \nPaneer,8,120,2026-10-15,3';
    const result = parseCSV(csv);
    assert.equal(result.errors.length, 0);
    assert.equal(result.items.length, 1);
    assert.equal(result.items[0].name, 'Paneer');
    assert.equal(result.items[0].quantity, 8);
    assert.equal(result.items[0].sellingPrice, 120);
    assert.equal(result.items[0].avgDailySales, 3);
  });

  it('supports quoted fields with commas', () => {
    const csv = 'name,qty,price,expiry date,avg daily sales\n"Tea, Premium Darjeeling",15,250,2026-11-20,1';
    const result = parseCSV(csv);
    assert.equal(result.errors.length, 0);
    assert.equal(result.items.length, 1);
    assert.equal(result.items[0].name, 'Tea, Premium Darjeeling');
  });

  it('returns exact error for empty file', () => {
    const result = parseCSV('   \n  \r\n  ');
    assert.equal(result.items.length, 0);
    assert.equal(result.errors.length, 1);
    assert.equal(result.errors[0].reason, 'The file is empty.');
  });

  it('returns exact error for header only with no data rows', () => {
    const result = parseCSV('name,qty,price\n');
    assert.equal(result.items.length, 0);
    assert.equal(result.errors.length, 1);
    assert.equal(result.errors[0].reason, 'The file has column headers but no data rows.');
  });

  it('returns exact error for missing required columns', () => {
    const result = parseCSV('item,cost\nMilk,40');
    assert.equal(result.items.length, 0);
    assert.equal(result.errors.length, 1);
    assert.ok(result.errors[0].reason.includes('Missing required column(s): qty, price'));
    assert.ok(result.errors[0].reason.includes('Found: item, cost'));
    assert.ok(result.errors[0].reason.includes('Expected: name, qty, price, expiry date, avg daily sales'));
  });

  it('reports exact row error messages and supports partial success', () => {
    const csv = [
      'name,qty,price,expiry date',
      'Good Item 1,10,50,2026-12-31',
      ',10,50,2026-12-31', // row 3
      'Bad Price Item,10,abc,2026-12-31', // row 4
      'Bad Expiry Item,10,50,31/02/2026', // row 5
      'Good Item 2,20,80,2026-11-20', // row 6
      'Huge Qty Item,99999999999,50,2026-12-31', // row 7
    ].join('\n');

    const result = parseCSV(csv);
    assert.equal(result.importedCount, 2);
    assert.equal(result.items.length, 2);
    assert.equal(result.errors.length, 4);

    const row3 = result.errors.find((e) => e.row === 3);
    assert.ok(row3);
    assert.equal(row3.message, 'Row 3: name is required.');

    const row4 = result.errors.find((e) => e.row === 4);
    assert.ok(row4);
    assert.equal(row4.message, "Row 4 (Bad Price): price 'abc' is not a number.");

    const row5 = result.errors.find((e) => e.row === 5);
    assert.ok(row5);
    assert.equal(row5.message, "Row 5: expiry date '31/02/2026' is not a valid date (use YYYY-MM-DD).");

    const row7 = result.errors.find((e) => e.row === 7);
    assert.ok(row7);
    assert.ok(row7.message.includes('qty 99999999999 exceeds the maximum of 1000000'));
  });

  it('generates a valid sample CSV that parses cleanly', () => {
    const sample = generateSampleCSV();
    const result = parseCSV(sample);
    assert.equal(result.errors.length, 0);
    assert.ok(result.items.length > 0);
  });
});
