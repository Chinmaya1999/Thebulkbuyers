const router = require('express').Router();
const { q, getSetting } = require('../db');
const { optionalAuth, requireRole, notify } = require('../auth');
const { int, num, str } = require('../util');
const { unitPrice } = require('../pricing');

const poolCard = `SELECT b.id,b.product_id,b.host_buyer_id,b.target_quantity,b.deadline,b.status,b.created_at,
    p.slug product_slug,p.name product_name,p.image product_image,p.moq product_moq,p.price_min,p.price_max,p.seller_id,
    s.company seller_company,
    COALESCE(SUM(m.quantity),0)::int reserved_quantity,
    COUNT(m.id)::int participant_count
  FROM buy_pools b JOIN products p ON p.id=b.product_id
  JOIN users s ON s.id=p.seller_id LEFT JOIN pool_members m ON m.pool_id=b.id`;

router.get('/pools', optionalAuth, async (req, res) => {
  const product = str(req.query.product, 80);
  const where = ["b.status='open'", 'b.deadline > now()', "p.status='approved'"];
  const args = [];
  if (product) { where.push('p.slug=?'); args.push(product); }
  const rows = await q.all(`${poolCard} WHERE ${where.join(' AND ')}
    GROUP BY b.id,p.id,s.id ORDER BY b.deadline,b.id DESC LIMIT 100`, ...args);
  if (req.user) {
    const mine = await q.all('SELECT pool_id,quantity FROM pool_members WHERE buyer_id=?', req.user.id);
    const byPool = new Map(mine.map(m => [m.pool_id, m.quantity]));
    rows.forEach(p => { p.my_quantity = byPool.get(p.id) || 0; });
  }
  res.json(rows);
});

router.get('/pools/mine', requireRole('buyer'), async (req, res) => {
  res.json(await q.all(`SELECT b.id,b.product_id,b.host_buyer_id,b.target_quantity,b.deadline,b.status,b.created_at,
      p.slug product_slug,p.name product_name,p.image product_image,
      COALESCE(SUM(all_members.quantity),0)::int reserved_quantity,
      mine.quantity my_quantity,mine.allocation my_allocation,mine.order_id
    FROM pool_members mine JOIN buy_pools b ON b.id=mine.pool_id
    JOIN products p ON p.id=b.product_id
    JOIN pool_members all_members ON all_members.pool_id=b.id
    WHERE mine.buyer_id=? GROUP BY b.id,p.id,mine.id ORDER BY b.id DESC`, req.user.id));
});

router.post('/pools', requireRole('buyer'), async (req, res) => {
  const days = int(req.body?.deadline_days, 14);
  if (days < 3 || days > 30) return res.status(400).json({ error: 'Pool deadline must be 3–30 days' });
  const result = await q.tx(async t => {
    const product = await t.get('SELECT id,moq,stock_qty,seller_id,status FROM products WHERE id=? FOR UPDATE', int(req.body?.product_id));
    if (!product || product.status !== 'approved' || !product.seller_id) return { error: 'Product not found', status: 404 };
    if (product.stock_qty > 0) return { error: 'MOQ pools are for made-to-order products; ready stock can be ordered directly', status: 400 };
    const existing = await t.get(`SELECT id FROM buy_pools WHERE product_id=? AND status='open' AND deadline>now()`, product.id);
    if (existing) return { error: 'An open pool already exists for this product', status: 409, poolId: existing.id };
    const id = await t.insert(`INSERT INTO buy_pools(product_id,host_buyer_id,target_quantity,deadline)
      VALUES(?,?,?,now() + make_interval(days => ?))`, product.id, req.user.id, product.moq, days);
    return { id };
  });
  if (result.error) return res.status(result.status).json({ error: result.error, ...(result.poolId ? { poolId: result.poolId } : {}) });
  res.status(201).json({ ok: true, id: result.id });
});

router.post('/pools/:id/join', requireRole('buyer'), async (req, res) => {
  const quantity = int(req.body?.quantity);
  const allocation = str(req.body?.allocation, 1000);
  if (quantity < 1 || quantity > 10_000_000) return res.status(400).json({ error: 'Enter a valid allocation quantity' });
  const result = await q.tx(async t => {
    const ref = await t.get('SELECT product_id FROM buy_pools WHERE id=?', int(req.params.id));
    if (!ref) return { error: 'Pool not found', status: 404 };
    const pool = await t.get(`SELECT b.*,p.name product_name,p.seller_id,p.price_min,p.price_max,p.moq
      FROM buy_pools b JOIN products p ON p.id=b.product_id WHERE b.id=? FOR UPDATE OF b`, int(req.params.id));
    if (!pool) return { error: 'Pool not found', status: 404 };
    if (pool.status !== 'open' || new Date(pool.deadline) <= new Date()) {
      if (pool.status === 'open') await t.run("UPDATE buy_pools SET status='expired' WHERE id=?", pool.id);
      return { error: 'This pool is no longer open', status: 400 };
    }
    const member = await t.get('SELECT * FROM pool_members WHERE pool_id=? AND buyer_id=? FOR UPDATE', pool.id, req.user.id);
    if (member?.order_id) return { error: 'This allocation has already become an order', status: 400 };
    const reserved = Number((await t.get('SELECT COALESCE(SUM(quantity),0)::int total FROM pool_members WHERE pool_id=?', pool.id)).total);
    const available = pool.target_quantity - reserved + (member?.quantity || 0);
    if (quantity > available) return { error: `Only ${available} pcs remain to reach MOQ`, status: 400 };
    if (member) {
      await t.run('UPDATE pool_members SET quantity=?,allocation=? WHERE id=?', quantity, allocation, member.id);
    } else {
      await t.run('INSERT INTO pool_members(pool_id,buyer_id,quantity,allocation) VALUES(?,?,?,?)', pool.id, req.user.id, quantity, allocation);
    }
    const total = reserved - (member?.quantity || 0) + quantity;
    if (total < pool.target_quantity) return { pool, total, filled: false };

    const price = unitPrice({ moq: pool.moq, price_min: pool.price_min, price_max: pool.price_max }, total);
    const commissionPct = num(await getSetting('commission_pct', '3'), 3) / 100;
    const members = await t.all('SELECT * FROM pool_members WHERE pool_id=? ORDER BY id', pool.id);
    const orders = [];
    for (const m of members) {
      const amount = Math.round(price * m.quantity);
      const orderId = await t.insert(`INSERT INTO orders(buyer_id,seller_id,product_id,pool_id,title,quantity,unit_price,total,commission,destination,channel,details)
        VALUES(?,?,?,?,?,?,?,?,?,?,'wholesale',?)`,
        m.buyer_id, pool.seller_id, pool.product_id, pool.id, pool.product_name, m.quantity, price, amount,
        Math.round(amount * commissionPct), 'To be confirmed', `MOQ pool #${pool.id} allocation${m.allocation ? ': ' + m.allocation : ''}`);
      await t.run('UPDATE pool_members SET order_id=? WHERE id=?', orderId, m.id);
      orders.push({ buyer_id: m.buyer_id, order_id: orderId });
    }
    await t.run("UPDATE buy_pools SET status='filled',filled_at=now() WHERE id=?", pool.id);
    return { pool, total, filled: true, orders, unit_price: price };
  });
  if (result.error) return res.status(result.status).json({ error: result.error, ...(result.poolId ? { poolId: result.poolId } : {}) });
  if (result.filled) {
    for (const o of result.orders) await notify(o.buyer_id, `MOQ pool #${result.pool.id} is filled. Your separate order #${o.order_id} is ready.`, '#orders');
    res.status(201).json({ ok: true, filled: true, unit_price: result.unit_price, orders: result.orders.filter(o => o.buyer_id === req.user.id) });
  } else {
    res.status(201).json({ ok: true, filled: false, reserved_quantity: result.total, target_quantity: result.pool.target_quantity });
  }
});

module.exports = router;
