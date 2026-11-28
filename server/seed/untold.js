// One-time catalogue load: adds the UNTOLD products to "New Arrival" when the server starts.
// Runs once per database (recorded in settings), so products edited or deleted later by an admin stay that way.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { q, getSetting } = require('../db');
const { fields, createProduct } = require('../products');
const { slugify } = require('../util');

const DIR = path.join(__dirname, '../../scripts/new-arrival-untold');
const KEY = 'seed:new-arrival-untold', GROUP = 'garment-apparel', INR_PER_USD = 88, MOQ = 100;

async function category(name, parentId, level, blurb = '') {
  const id = slugify(`${parentId}-${name}`);
  await q.run('INSERT INTO categories(id,name,blurb,color,image,level,parent_id,sort) VALUES(?,?,?,?,?,?,?,(SELECT COALESCE(MAX(sort),0)+1 FROM categories WHERE level=?)) ON CONFLICT (id) DO NOTHING', id, name, blurb, '#d6457a', '', level, parentId, level);
  return id;
}

async function image(file) {
  const id = crypto.randomBytes(12).toString('hex');
  await q.run('INSERT INTO images(id,mime,data) VALUES(?,?,?)', id, 'image/jpeg', fs.readFileSync(path.join(DIR, 'images', file)));
  return '/uploads/' + id;
}

module.exports = async function seedUntold() {
  if (await getSetting(KEY)) return;
  const admin = await q.get("SELECT id FROM users WHERE role='admin' ORDER BY id LIMIT 1");
  const cat = await category('New Arrival', GROUP, 1);
  await q.run('UPDATE categories SET blurb=? WHERE id=?', 'Latest styles for adults and kids', cat);
  let added = 0;
  // Reverse order so "newest first" lists the styles in catalogue order.
  for (const p of [...require(path.join(DIR, 'products.json'))].reverse()) {
    if (await q.get('SELECT 1 x FROM products WHERE sku=?', p.sku)) continue;
    const [main, ...gallery] = [await image(p.images[0]), ...(p.images[1] ? [await image(p.images[1])] : [])];
    const price = Math.round(p.fob_usd * INR_PER_USD * 100) / 100;
    const { f, err } = await fields({ ...p, category: cat, subcategory: await category(p.type, cat, 2), colors: [p.color], moq: MOQ,
      price_min: price, price_max: price, retail_price: price, gst_rate: 0, image: main, gallery });
    if (err) throw new Error(`${p.sku}: ${err}`);
    await createProduct(f, admin.id);
    added++;
  }
  await q.run('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT (key) DO NOTHING', KEY, new Date().toISOString());
  console.log(`  ► New Arrival: added ${added} UNTOLD products`);
};
