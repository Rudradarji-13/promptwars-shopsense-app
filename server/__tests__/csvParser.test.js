import { describe, it, expect } from 'vitest';
import { parseCSV, generateSampleCSV } from '../utils/csvParser.js';

describe('csvParser', () => {
  it('parses valid CSV rows with Windows CRLF (\\r\\n) and standard headers', () => {
    const csv = 'name,qty,price,expiry date,avg daily sales\r\nFresh Bread,20,45,2026-12-10,4\r\nMilk 500ml,30,28,2026-12-05,10\r\n';

    const { items, errors } = parseCSV(csv);
    expect(errors).toHaveLength(0);
    expect(items).toHaveLength(2);
    expect(items[0].name).toBe('Fresh Bread');
    expect(items[0].quantity).toBe(20);
    expect(items[0].sellingPrice).toBe(45);
    expect(items[0].costPrice).toBe(33.75); // 75% default assumption
    expect(items[0].expiryDate).toBe('2026-12-10');
  });

  it('handles old Mac CR-only (\\r) line endings', () => {
    const csv = 'name,qty,price\rItem One,10,50\rItem Two,15,60';
    const { items, errors } = parseCSV(csv);
    expect(errors).toHaveLength(0);
    expect(items).toHaveLength(2);
    expect(items[0].name).toBe('Item One');
    expect(items[1].name).toBe('Item Two');
  });

  it('strips UTF-8 BOM cleanly', () => {
    const csvWithBom = '\uFEFFname,qty,price\nBOM Item,5,100';
    const { items, errors } = parseCSV(csvWithBom);
    expect(errors).toHaveLength(0);
    expect(items).toHaveLength(1);
    expect(items[0].name).toBe('BOM Item');
  });

  it('supports header aliases and case-insensitive headers with spaces & underscores', () => {
    const csv = [
      '  PRODUCT , Stock , Selling_Price , Expiry_Date , Daily Sales ',
      'Basmati Rice,50,120,2027-01-01,5',
    ].join('\r\n');

    const { items, errors } = parseCSV(csv);
    expect(errors).toHaveLength(0);
    expect(items).toHaveLength(1);
    expect(items[0].name).toBe('Basmati Rice');
    expect(items[0].quantity).toBe(50);
    expect(items[0].sellingPrice).toBe(120);
    expect(items[0].expiryDate).toBe('2027-01-01');
    expect(items[0].avgDailySales).toBe(5);
  });

  it('handles quoted fields and escaped commas', () => {
    const csv = [
      'name,qty,price',
      '"Cookies, Choco Chip",15,100',
    ].join('\n');

    const { items, errors } = parseCSV(csv);
    expect(errors).toHaveLength(0);
    expect(items).toHaveLength(1);
    expect(items[0].name).toBe('Cookies, Choco Chip');
  });

  it('sanitizes formula injection prefixes (=, +, -, @)', () => {
    const csv = [
      'name,qty,price',
      '=cmd|"/C calc"!A0,10,60',
      '+DangerousItem,5,20',
    ].join('\n');

    const { items, errors } = parseCSV(csv);
    expect(errors).toHaveLength(0);
    expect(items[0].name).not.toMatch(/^[=+\-@]/);
    expect(items[1].name).not.toMatch(/^[=+\-@]/);
  });

  it('returns structured error for empty file', () => {
    const { items, errors } = parseCSV('   \n  \r\n  ');
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
    expect(errors[0].reason).toBe('The file is empty.');
  });

  it('returns structured error for header-only CSV', () => {
    const { items, errors } = parseCSV('name,qty,price\n');
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
    expect(errors[0].reason).toBe('The file has column headers but no data rows.');
  });

  it('returns structured missing columns error', () => {
    const csv = 'item,cost\nItem 1,50'; // missing qty and price
    const { items, errors } = parseCSV(csv);
    expect(items).toHaveLength(0);
    expect(errors).toHaveLength(1);
    expect(errors[0].reason).toContain('Missing required column(s): qty, price');
    expect(errors[0].reason).toContain('Found: item, cost');
    expect(errors[0].reason).toContain('Expected: name, qty, price, expiry date, avg daily sales');
  });

  it('reports exact row errors for name, price, qty, and invalid calendar dates', () => {
    const csv = [
      'name,qty,price,expiry date',
      'Good Item 1,10,50,2026-12-31', // row 2: valid
      ',10,50,2026-12-31', // row 3: missing name
      'Bad Price Item,10,abc,2026-12-31', // row 4: price not a number
      'Bad Expiry Item,10,50,31/02/2026', // row 5: invalid date format & impossible Feb 31
      'Good Item 2,20,80,2026-11-20', // row 6: valid
      'Huge Qty Item,99999999999,50,2026-12-31', // row 7: exceeds max qty
    ].join('\n');

    const { items, errors, totalRows, importedCount } = parseCSV(csv);
    expect(importedCount).toBe(2);
    expect(totalRows).toBe(6);
    expect(items).toHaveLength(2);
    expect(items[0].name).toBe('Good Item 1');
    expect(items[1].name).toBe('Good Item 2');

    expect(errors).toHaveLength(4);

    // Row 3: name is required
    const row3Err = errors.find((e) => e.row === 3);
    expect(row3Err).toBeDefined();
    expect(row3Err.message).toBe('Row 3: name is required.');

    // Row 4: price 'abc' is not a number
    const row4Err = errors.find((e) => e.row === 4);
    expect(row4Err).toBeDefined();
    expect(row4Err.message).toBe("Row 4 (Bad Price): price 'abc' is not a number.");

    // Row 5: expiry date '31/02/2026' is not a valid date (use YYYY-MM-DD)
    const row5Err = errors.find((e) => e.row === 5);
    expect(row5Err).toBeDefined();
    expect(row5Err.message).toBe("Row 5: expiry date '31/02/2026' is not a valid date (use YYYY-MM-DD).");

    // Row 7: qty 99999999999 exceeds the maximum of 1000000
    const row7Err = errors.find((e) => e.row === 7);
    expect(row7Err).toBeDefined();
    expect(row7Err.message).toContain('qty 99999999999 exceeds the maximum of 1000000');
  });

  it('generates a valid sample CSV that parses cleanly', () => {
    const sample = generateSampleCSV();
    const { items, errors } = parseCSV(sample);
    expect(errors).toHaveLength(0);
    expect(items.length).toBeGreaterThan(0);
  });
});
