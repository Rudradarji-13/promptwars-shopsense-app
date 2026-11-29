import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../server.js';
import { saveInventory } from '../services/storageService.js';

describe('ShopSense API Integration Tests', () => {
  beforeEach(async () => {
    // Reset to empty inventory before each test
    await saveInventory([]);
  });

  describe('GET /api/health', () => {
    it('returns 200 with status ok and uptime', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(typeof res.body.uptime).toBe('number');
    });
  });

  describe('Inventory CRUD /api/inventory', () => {
    it('starts with empty inventory and zero summary metrics', async () => {
      const res = await request(app).get('/api/inventory');
      expect(res.status).toBe(200);
      expect(res.body.items).toEqual([]);
      expect(res.body.summary.total).toBe(0);
      expect(res.body.summary.moneyAtRisk).toBe(0);
    });

    it('creates an item via POST with status 201', async () => {
      const newItem = {
        name: 'Tata Salt 1kg',
        category: 'Condiments & Spices',
        quantity: 20,
        unit: 'packs',
        costPrice: 22,
        sellingPrice: 28,
        expiryDate: '2026-12-31',
        avgDailySales: 2,
        reorderLevel: 5,
      };

      const res = await request(app).post('/api/inventory').send(newItem);
      expect(res.status).toBe(201);
      expect(res.body.id).toBeDefined();
      expect(res.body.name).toBe('Tata Salt 1kg');

      // Verify item shows up in inventory list
      const listRes = await request(app).get('/api/inventory');
      expect(listRes.body.items).toHaveLength(1);
      expect(listRes.body.items[0].name).toBe('Tata Salt 1kg');
    });

    it('rejects invalid item with status 400 and validation errors', async () => {
      const invalidItem = {
        name: '', // missing required name
        quantity: -10, // negative quantity
        costPrice: 50,
        sellingPrice: 40,
      };

      const res = await request(app).post('/api/inventory').send(invalidItem);
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Validation failed');
      expect(res.body.details).toBeDefined();
    });

    it('updates an item via PUT /api/inventory/:id', async () => {
      // First create
      const created = await request(app).post('/api/inventory').send({
        name: 'Maggi Noodles',
        category: 'Snacks',
        quantity: 15,
        unit: 'packs',
        costPrice: 12,
        sellingPrice: 15,
      });

      const id = created.body.id;

      // Update
      const res = await request(app).put(`/api/inventory/${id}`).send({
        name: 'Maggi Masala 4-Pack',
        category: 'Snacks',
        quantity: 30,
        unit: 'packs',
        costPrice: 45,
        sellingPrice: 55,
      });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe('Maggi Masala 4-Pack');
      expect(res.body.quantity).toBe(30);
    });

    it('returns 404 when updating non-existent item', async () => {
      const res = await request(app).put('/api/inventory/non-existent-id').send({
        name: 'Ghost Item',
        category: 'Snacks',
        quantity: 5,
        unit: 'pcs',
        costPrice: 10,
        sellingPrice: 20,
      });

      expect(res.status).toBe(404);
    });

    it('deletes an item via DELETE /api/inventory/:id with 204', async () => {
      const created = await request(app).post('/api/inventory').send({
        name: 'To Delete',
        category: 'Snacks',
        quantity: 1,
        unit: 'pcs',
        costPrice: 5,
        sellingPrice: 10,
      });

      const delRes = await request(app).delete(`/api/inventory/${created.body.id}`);
      expect(delRes.status).toBe(204);

      const listRes = await request(app).get('/api/inventory');
      expect(listRes.body.items).toHaveLength(0);
    });

    it('clears all items via DELETE /api/inventory with 204', async () => {
      await request(app).post('/api/inventory/demo');
      const delAll = await request(app).delete('/api/inventory');
      expect(delAll.status).toBe(204);

      const listRes = await request(app).get('/api/inventory');
      expect(listRes.body.items).toHaveLength(0);
    });
  });

  describe('Demo Data & CSV import', () => {
    it('loads 18 demo items via POST /api/inventory/demo', async () => {
      const res = await request(app).post('/api/inventory/demo');
      expect(res.status).toBe(200);
      expect(res.body.count).toBe(18);

      const listRes = await request(app).get('/api/inventory');
      expect(listRes.body.items).toHaveLength(18);
      expect(listRes.body.summary.total).toBe(18);
      // Confirms all triage categories are populated
      expect(listRes.body.summary.expired).toBeGreaterThan(0);
      expect(listRes.body.summary.expiringSoon).toBeGreaterThan(0);
      expect(listRes.body.summary.deadStock).toBeGreaterThan(0);
      expect(listRes.body.summary.stockoutRisk).toBeGreaterThan(0);
      expect(listRes.body.summary.healthy).toBeGreaterThan(0);
      expect(listRes.body.summary.moneyAtRisk).toBeGreaterThan(0);
    });

    it('downloads sample CSV via GET /api/inventory/csv/sample', async () => {
      const res = await request(app).get('/api/inventory/csv/sample');
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/csv');
      expect(res.text).toContain('name,qty,price');
    });

    it('imports items via POST /api/inventory/csv', async () => {
      const csvData = [
        'name,category,quantity,unit,costPrice,sellingPrice,expiryDate,avgDailySales,reorderLevel',
        'Kissan Jam 500g,Condiments & Spices,10,bottles,120,150,2027-01-01,2,3',
      ].join('\n');

      const res = await request(app).post('/api/inventory/csv').send({ csv: csvData });
      expect(res.status).toBe(200);
      expect(res.body.added).toBe(1);
    });

    it('rejects wrong file type with plain language reason', async () => {
      const res = await request(app)
        .post('/api/inventory/csv')
        .send({ filename: 'stock_list.txt', csv: 'name,qty,price\nItem,10,50' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('This is a .txt file. Please upload a .csv file.');
    });

    it('rejects oversized CSV file with status 413 and size details', async () => {
      // Create > 1MB string
      const largeContent = 'a'.repeat(1024 * 1024 + 100);
      const res = await request(app)
        .post('/api/inventory/csv')
        .send({ csv: largeContent });

      expect(res.status).toBe(413);
      expect(res.body.error).toContain('File is');
      expect(res.body.error).toContain('Maximum allowed is 1 MB');
    });

    it('rejects empty file with plain language error', async () => {
      const res = await request(app)
        .post('/api/inventory/csv')
        .send({ csv: '   \n  \r\n  ' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('The file is empty.');
    });

    it('rejects header-only file with plain language error', async () => {
      const res = await request(app)
        .post('/api/inventory/csv')
        .send({ csv: 'name,qty,price\n' });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('The file has column headers but no data rows.');
    });

    it('rejects missing columns with plain language column list', async () => {
      const res = await request(app)
        .post('/api/inventory/csv')
        .send({ csv: 'item,cost\nItem 1,50' });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('Missing required column(s): qty, price');
      expect(res.body.error).toContain('Found: item, cost');
      expect(res.body.error).toContain('Expected: name, qty, price, expiry date, avg daily sales');
    });

    it('handles partial success with valid rows imported and skipped rows listed', async () => {
      const csvData = [
        'name,qty,price',
        'Valid Item,10,50',
        ',10,50', // row 3: missing name
      ].join('\n');

      const res = await request(app).post('/api/inventory/csv').send({ csv: csvData });
      expect(res.status).toBe(200);
      expect(res.body.added).toBe(1);
      expect(res.body.message).toContain('1 of 2 rows imported. 1 rows skipped.');
      expect(res.body.errors).toHaveLength(1);
      expect(res.body.errors[0].row).toBe(3);
    });

    it('handles total failure with 0 rows imported and full per-row errors', async () => {
      const csvData = [
        'name,qty,price',
        'Bad Item 1,abc,50',
        'Bad Item 2,10,not-a-number',
      ].join('\n');

      const res = await request(app).post('/api/inventory/csv').send({ csv: csvData });
      expect(res.status).toBe(400);
      expect(res.body.added).toBe(0);
      expect(res.body.error).toContain('0 of 2 rows imported');
      expect(res.body.errors).toHaveLength(2);
    });
  });

  describe('Promo Generation /api/promo/generate', () => {
    it('generates fallback promo for at-risk item when Gemini key is absent or offline', async () => {
      // Seed demo data first
      await request(app).post('/api/inventory/demo');
      const listRes = await request(app).get('/api/inventory');

      // Find an expiring item
      const expiringItem = listRes.body.items.find(
        (i) => i.triageStatus === 'EXPIRING_SOON' || i.triage?.status === 'EXPIRING_SOON'
      );
      expect(expiringItem).toBeDefined();

      const promoRes = await request(app)
        .post('/api/promo/generate')
        .send({
          itemIds: [expiringItem.id],
          language: 'en',
        });

      expect(promoRes.status).toBe(200);
      expect(promoRes.body.promos).toHaveLength(1);
      const promo = promoRes.body.promos[0];
      expect(promo.itemId).toBe(expiringItem.id);
      expect(promo.name).toBe(expiringItem.name);
      expect(promo.discount).toBeGreaterThan(0);
      expect(promo.discountedPrice).toBeGreaterThanOrEqual(expiringItem.costPrice);
      expect(promo.whatsapp).toBeDefined();
      expect(promo.shelf).toBeDefined();
    });

    it('generates stateless promo from inline item payload without stored IDs', async () => {
      const inlineItem = {
        name: 'Farm Fresh Paneer 200g',
        sellingPrice: 100,
        costPrice: 80,
        quantity: 10,
        avgDailySales: 2,
        expiryDate: new Date(Date.now() + 86400000).toISOString().split('T')[0], // tomorrow
      };

      const res = await request(app)
        .post('/api/promo/generate')
        .send({
          items: [inlineItem],
          language: 'en',
        });

      expect(res.status).toBe(200);
      expect(res.body.promos).toHaveLength(1);
      expect(res.body.promos[0].name).toBe('Farm Fresh Paneer 200g');
      expect(res.body.promos[0].discount).toBe(20); // 20% margin
      expect(res.body.promos[0].whatsapp).toContain('Farm Fresh Paneer 200g');
      expect(res.body.notice).toBe('AI unavailable, showing template copy');
    });

    it('rejects empty item list with validation error', async () => {
      const res = await request(app)
        .post('/api/promo/generate')
        .send({
          items: [],
          language: 'en',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Validation failed');
    });

    it('rejects malformed item with validation error', async () => {
      const res = await request(app)
        .post('/api/promo/generate')
        .send({
          items: [{ name: '', sellingPrice: 'not-a-number' }],
          language: 'en',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Validation failed');
    });

    it('ensures an item expiring tomorrow receives a discount even if marked stockout risk', async () => {
      const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split('T')[0];
      const dahiItem = {
        name: 'Mother Dairy Classic Dahi 400g',
        sellingPrice: 40,
        costPrice: 32,
        quantity: 6,
        avgDailySales: 6,
        expiryDate: tomorrowStr,
        triageStatus: 'STOCKOUT_RISK',
      };

      const res = await request(app)
        .post('/api/promo/generate')
        .send({
          items: [dahiItem],
          language: 'en',
        });

      expect(res.status).toBe(200);
      expect(res.body.promos).toHaveLength(1);
      expect(res.body.promos[0].discount).toBe(20);
      expect(res.body.promos[0].discountedPrice).toBe(32);
      expect(res.body.promos[0].whatsapp).toContain('20% OFF');
    });
  });
});
