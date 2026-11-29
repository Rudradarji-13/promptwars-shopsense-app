import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../server.js';
import { saveInventory } from '../services/storageService.js';

let server;
let baseUrl;

before(async () => {
  await saveInventory([]);
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const port = server.address().port;
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

describe('API Integration (node:test with fetch)', () => {
  it('GET /api/health returns 200 and ok status', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
    assert.ok(typeof body.uptime === 'number');
  });

  it('POST /api/inventory/demo resets inventory with demo items', async () => {
    const res = await fetch(`${baseUrl}/api/inventory/demo`, { method: 'POST' });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.count >= 15);
  });

  it('GET /api/inventory returns inventory items and triage summary', async () => {
    const res = await fetch(`${baseUrl}/api/inventory`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.items));
    assert.ok(body.summary);
    assert.ok(typeof body.summary.total === 'number');
  });

  it('POST, PUT, and DELETE /api/inventory operates on items', async () => {
    // 1. Create item
    const newItem = {
      name: 'Integration Test Item',
      category: 'Beverages',
      quantity: 12,
      unit: 'bottle',
      costPrice: 40,
      sellingPrice: 60,
      expiryDate: '2027-01-01',
      avgDailySales: 2,
      reorderLevel: 5,
    };

    const createRes = await fetch(`${baseUrl}/api/inventory`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newItem),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.ok(created.id);
    const createdId = created.id;

    // 2. Update item (send all required fields)
    const updateRes = await fetch(`${baseUrl}/api/inventory/${createdId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...newItem,
        quantity: 18,
      }),
    });
    assert.equal(updateRes.status, 200);
    const updated = await updateRes.json();
    assert.equal(updated.quantity, 18);

    // 3. Delete item
    const deleteRes = await fetch(`${baseUrl}/api/inventory/${createdId}`, {
      method: 'DELETE',
    });
    assert.equal(deleteRes.status, 204);
  });

  it('POST /api/inventory/csv handles valid CSV text and error responses', async () => {
    // Valid CSV
    const csvContent = 'name,qty,price,expiry date,avg daily sales\nNode Test Item,5,100,2026-12-31,1';
    const res = await fetch(`${baseUrl}/api/inventory/csv`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csv: csvContent }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.added >= 1);

    // Wrong file type
    const wrongTypeRes = await fetch(`${baseUrl}/api/inventory/csv`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filename: 'stock.txt', csv: csvContent }),
    });
    assert.equal(wrongTypeRes.status, 400);
    const wrongTypeBody = await wrongTypeRes.json();
    assert.ok(wrongTypeBody.error.includes('Please upload a .csv file'));

    // Empty CSV
    const emptyRes = await fetch(`${baseUrl}/api/inventory/csv`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csv: '   ' }),
    });
    assert.equal(emptyRes.status, 400);
    const emptyBody = await emptyRes.json();
    assert.ok(emptyBody.error.includes('The file is empty'));
  });

  it('POST /api/promo/generate produces promo copy with stateless payload', async () => {
    const promoPayload = {
      items: [
        {
          name: 'Promo Test Butter',
          category: 'Dairy',
          quantity: 10,
          sellingPrice: 120,
          costPrice: 90,
          expiryDate: '2026-10-10',
          avgDailySales: 1,
          unit: 'pcs',
        },
      ],
      language: 'en',
    };

    const res = await fetch(`${baseUrl}/api/promo/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(promoPayload),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.promos));
    assert.ok(body.promos.length >= 1);
    assert.ok(body.promos[0].whatsapp.includes('Promo Test Butter'));
  });
});
