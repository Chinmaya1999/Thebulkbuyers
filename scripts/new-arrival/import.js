// Creates the "New Arrival" category and its products through the admin API. Safe to re-run: existing SKUs are skipped.
// Usage: BASE=http://localhost:3000 ADMIN_EMAIL=… ADMIN_PASSWORD=… node scripts/new-arrival/import.js
const fs = require('fs');
const path = require('path');
// CATALOGUE=<folder> imports another list (products.json + images/), e.g. scripts/new-arrival-untold.
const DIR = path.resolve(process.env.CATALOGUE || __dirname);
const products = require(path.join(DIR, 'products.json'));

const { BASE = 'http://localhost:3000', ADMIN_EMAIL, ADMIN_PASSWORD, MOQ = '100' } = process.env;
const GROUP = 'garment-apparel', CATEGORY = 'New Arrival';
const INR_PER_USD = 88; // must match client/src/lib.js: prices are stored in INR and shown in USD
let cookie = '';

async function api(url, { method = 'GET', body } = {}) {
  const form = body instanceof FormData;
  const res = await fetch(BASE + '/api' + url, { method, headers: { cookie, ...(body && !form ? { 'content-type': 'application/json' } : {}) }, body: form ? body : body && JSON.stringify(body) });
  const set = res.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${url} → ${res.status} ${data.error || ''}`);
  return data;
}

async function category(name, parentId, extra = {}) {
  const found = (await api('/categories')).find(c => c.parent_id === parentId && c.name === name);
  return found ? found.id : (await api('/admin/categories', { method: 'POST', body: { name, parent_id: parentId, ...extra } })).id;
}

async function upload(file) {
  const fd = new FormData();
  fd.append('image', new Blob([fs.readFileSync(path.join(DIR, 'images', file))], { type: 'image/jpeg' }), file);
  return (await api('/admin/upload', { method: 'POST', body: fd })).url;
}

async function main() {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD');
  await api('/auth/login', { method: 'POST', body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
  const cat = await category(CATEGORY, GROUP, { blurb: 'Latest kids’ styles, ready stock', color: '#d6457a' });
  const have = new Set((await api('/admin/products')).map(p => p.sku));
  const types = {};
  let added = 0;
  // Reverse order so "newest first" lists the styles in the same order as the PDF.
  for (const p of [...products].reverse()) {
    if (have.has(p.sku)) continue;
    types[p.type] ||= await category(p.type, cat);
    const [image, ...gallery] = await Promise.all(p.images.map(upload));
    const price = Math.round(p.fob_usd * INR_PER_USD * 100) / 100;
    await api('/admin/products', { method: 'POST', body: {
      name: p.name, sku: p.sku, category: cat, subcategory: types[p.type], gender: p.gender, age_group: p.age_group,
      sizes: p.sizes, fabric: p.fabric || '', colors: [p.color], stock_qty: p.stock_qty, moq: Number(MOQ),
      price_min: price, price_max: price, retail_price: price, gst_rate: 0, image, gallery, status: 'approved',
      description: p.description || `${p.name}. ${p.type}, style ${p.sku} (FM style no. ${p.fmStyleNo}). Sizes: ${p.sizes}. FOB USD ${p.fob_usd.toFixed(2)} per set/piece.`
    } });
    added++;
    console.log(`added ${p.sku}  ${p.name}`);
  }
  console.log(`Done: ${added} added, ${products.length - added} already present (category ${cat}).`);
}
main().catch(e => { console.error(e.message); process.exit(1); });
