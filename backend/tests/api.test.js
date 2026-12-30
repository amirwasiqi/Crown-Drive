import { afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../src/app.js';
import { closePool } from '../src/db/pool.js';

afterAll(async () => {
  await closePool();
});

describe('health & public configuration', () => {
  it('reports database health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.db).toBe('up');
  });

  it('exposes public settings without secrets', async () => {
    const res = await request(app).get('/api/settings/public');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('brand');
    expect(JSON.stringify(res.body.data)).not.toMatch(/secret|apiKey|password/i);
  });

  it('exposes public stats', async () => {
    const res = await request(app).get('/api/stats/public');
    expect(res.status).toBe(200);
    expect(res.body.data.vehicles).toBeGreaterThanOrEqual(100);
    expect(res.body.data.branches).toBeGreaterThanOrEqual(1);
  });
});

describe('vehicle catalogue', () => {
  it('lists rentals with pagination metadata', async () => {
    const res = await request(app).get('/api/vehicles').query({ mode: 'rent', limit: 5 });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeLessThanOrEqual(5);
    expect(res.body.meta.total).toBeGreaterThanOrEqual(100);
    expect(res.body.meta.page).toBe(1);
  });

  it('returns filter facets', async () => {
    const res = await request(app).get('/api/vehicles/filters');
    expect(res.status).toBe(200);
    expect(res.body.data.branches.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data.categories.length).toBeGreaterThanOrEqual(1);
  });

  it('returns a single vehicle by slug', async () => {
    const list = await request(app).get('/api/vehicles').query({ mode: 'rent', limit: 1 });
    const slug = list.body.data[0].slug;
    const res = await request(app).get(`/api/vehicles/${slug}`);
    expect(res.status).toBe(200);
    expect(res.body.data.vehicle.slug).toBe(slug);
    expect(Array.isArray(res.body.data.vehicle.images)).toBe(true);
    expect(Array.isArray(res.body.data.similar)).toBe(true);
  });

  it('404s for an unknown slug', async () => {
    const res = await request(app).get('/api/vehicles/this-does-not-exist');
    expect(res.status).toBe(404);
  });
});

describe('shop & branches', () => {
  it('lists products with categories', async () => {
    const res = await request(app).get('/api/products').query({ limit: 4 });
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    const categories = await request(app).get('/api/products/categories');
    expect(categories.status).toBe(200);
    expect(categories.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('lists branches with counts', async () => {
    const res = await request(app).get('/api/branches');
    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(6);
    expect(res.body.data[0]).toHaveProperty('rental_fleet');
    expect(res.body.data[0]).toHaveProperty('sales_inventory');
  });

  it('shows the same fleet totals in the directory and the branch details', async () => {
    const list = await request(app).get('/api/branches').expect(200);
    const { slug, rental_fleet, sales_inventory } = list.body.data[0];
    const detail = await request(app).get(`/api/branches/${slug}`).expect(200);
    expect(detail.body.data.branch).toMatchObject({ slug, rental_fleet, sales_inventory });
  });
});

describe('authorisation & validation', () => {
  it('rejects admin endpoints without a token', async () => {
    const res = await request(app).get('/api/admin/overview');
    expect(res.status).toBe(401);
  });

  it('rejects contact submissions missing required fields', async () => {
    const res = await request(app).post('/api/contact').send({ name: 'X' });
    expect(res.status).toBe(422);
    expect(res.body.error).toBeTruthy();
  });

  it('rejects invalid login payloads', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'not-an-email', password: '' });
    expect(res.status).toBe(422);
  });

  it('returns a generic failure for unknown credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'nobody@autolux.test', password: 'Wrong1234!' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
    expect(res.body.error.message).toBe('Invalid email or password');
  });
});
