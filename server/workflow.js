// RFQ → order workflow shared by the buyer and admin routes.
const { q, getSetting } = require('./db');
const { notify, notifyAdmins } = require('./auth');
const { str, num, int } = require('./util');
const inr = n => (Number(n) / 88).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); // INR → USD for display

const bad = message => Object.assign(new Error(message), { status: 400 });
const offerFields = (body, current, rfqQuantity) => {
  const price = body.price === undefined ? current?.price : num(body.price, NaN);
  const quantity = body.quantity === undefined ? (current?.quantity || rfqQuantity) : int(body.quantity, NaN);
  const leadDays = body.lead_days === undefined ? (current?.lead_days || 30) : int(body.lead_days, NaN);
  if (!(price > 0) || !Number.isFinite(price)) throw bad('Enter a price per piece');
  if (!(quantity >= 1 && quantity <= 10_000_000)) throw bad('Enter a valid offered quantity');
  if (!(leadDays >= 1 && leadDays <= 365)) throw bad('Lead time must be 1–365 days');
  return {
    price, quantity, leadDays,
    paymentTerms: body.payment_terms === undefined ? (current?.payment_terms || '') : str(body.payment_terms, 500),
    specifications: body.specifications === undefined ? (current?.specifications || '') : str(body.specifications, 2000),
    notes: body.notes === undefined ? (current?.notes || '') : str(body.notes, 1000)
  };
};

async function saveQuoteOffer(rfqId, sellerId, actorId, body) {
  return q.tx(async t => {
    const rfq = await t.get("SELECT id,buyer_id,title,quantity,status FROM rfqs WHERE id=? FOR UPDATE", rfqId);
    if (!rfq || rfq.status !== 'open') throw bad('RFQ is no longer open');
    const existing = await t.get('SELECT * FROM quotes WHERE rfq_id=? AND seller_id=? FOR UPDATE', rfqId, sellerId);
    if (existing && existing.status !== 'pending') throw bad('This quote is locked');
    const f = offerFields(body, existing, rfq.quantity);
    const quoteId = existing
      ? existing.id
      : await t.insert(`INSERT INTO quotes(rfq_id,seller_id,price,quantity,lead_days,payment_terms,specifications,notes)
        VALUES(?,?,?,?,?,?,?,?)`, rfqId, sellerId, f.price, f.quantity, f.leadDays, f.paymentTerms, f.specifications, f.notes);
    if (existing) await t.run(`UPDATE quotes SET price=?,quantity=?,lead_days=?,payment_terms=?,specifications=?,notes=? WHERE id=?`,
      f.price, f.quantity, f.leadDays, f.paymentTerms, f.specifications, f.notes, quoteId);
    const message = str(body.message, 1000) || f.notes || (existing ? 'Revised quotation' : 'Initial quotation');
    await t.run(`INSERT INTO quote_offers(quote_id,actor_id,price,quantity,lead_days,payment_terms,specifications,message)
      VALUES(?,?,?,?,?,?,?,?)`, quoteId, actorId, f.price, f.quantity, f.leadDays, f.paymentTerms, f.specifications, message);
    return { id: quoteId, created: !existing, buyer_id: rfq.buyer_id, title: rfq.title, price: f.price };
  });
}

async function counterQuote(quoteId, actor, body) {
  return q.tx(async t => {
    const ref = await t.get('SELECT rfq_id FROM quotes WHERE id=?', quoteId);
    if (!ref) { const e = new Error('Quote not found'); e.status = 404; throw e; }
    const rfq = await t.get('SELECT id,buyer_id,title,quantity,status FROM rfqs WHERE id=? FOR UPDATE', ref.rfq_id);
    const qt = await t.get('SELECT * FROM quotes WHERE id=? FOR UPDATE', quoteId);
    if (!qt || !rfq || (actor.role === 'buyer' && rfq.buyer_id !== actor.id) || (actor.role === 'seller' && qt.seller_id !== actor.id)) {
      const e = new Error('Quote not found'); e.status = 404; throw e;
    }
    if (qt.status !== 'pending' || rfq.status !== 'open') throw bad('This quote can no longer be negotiated');
    const message = str(body.message, 1000);
    if (!message) throw bad('Add a message explaining your counteroffer');
    const f = offerFields(body, qt, rfq.quantity);
    await t.run(`UPDATE quotes SET price=?,quantity=?,lead_days=?,payment_terms=?,specifications=? WHERE id=?`,
      f.price, f.quantity, f.leadDays, f.paymentTerms, f.specifications, quoteId);
    await t.run(`INSERT INTO quote_offers(quote_id,actor_id,price,quantity,lead_days,payment_terms,specifications,message)
      VALUES(?,?,?,?,?,?,?,?)`, quoteId, actor.id, f.price, f.quantity, f.leadDays, f.paymentTerms, f.specifications, message);
    return { buyer_id: rfq.buyer_id, seller_id: qt.seller_id, title: rfq.title, price: f.price };
  });
}

// Accepts a quote: rejects the other quotes, closes the RFQ, creates the order. Returns the new order id.
async function acceptQuote(qt) {
  const pct = num(await getSetting('commission_pct', '3'), 3) / 100;
  const confirmed = await q.tx(async t => {
    const lock = await t.get('SELECT status FROM rfqs WHERE id=? FOR UPDATE', qt.rfq_id);
    if (!lock || lock.status !== 'open') { const e = new Error('This RFQ was already accepted'); e.status = 400; throw e; }
    const current = await t.get('SELECT * FROM quotes WHERE id=? AND rfq_id=? FOR UPDATE', qt.id, qt.rfq_id);
    if (!current || current.status !== 'pending') { const e = new Error('This quote can no longer be accepted'); e.status = 400; throw e; }
    const quantity = current.quantity || qt.rfq_quantity;
    const total = Math.round(current.price * quantity);
    await t.run("UPDATE quotes SET status='accepted' WHERE id=?", current.id);
    for (const o of await t.all("SELECT seller_id FROM quotes WHERE rfq_id=? AND id!=? AND status='pending'", qt.rfq_id, current.id)) await notify(o.seller_id, `Another quote was chosen for "${qt.title}"`, '#rfqs', t);
    await t.run("UPDATE quotes SET status='rejected' WHERE rfq_id=? AND id!=? AND status='pending'", qt.rfq_id, qt.id);
    await t.run("UPDATE rfqs SET status='accepted' WHERE id=?", qt.rfq_id);
    return t.insert(`INSERT INTO orders(rfq_id,quote_id,buyer_id,seller_id,product_id,title,quantity,unit_price,total,commission,destination,payment_terms,specifications)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      qt.rfq_id, current.id, qt.buyer_id, current.seller_id, qt.rfq_product_id, qt.title, quantity, current.price, total, Math.round(total * pct), qt.destination, current.payment_terms || '', current.specifications || '');
  });
  const order = await q.get('SELECT id,total FROM orders WHERE id=?', confirmed);
  await notify(qt.buyer_id, `Your quotation "${qt.title}" is confirmed — order #${confirmed} ($${inr(order.total)})`, '#orders');
  await notifyAdmins(`Order #${confirmed} confirmed — $${inr(order.total)}`, '#orders');
  return confirmed;
}

const quoteForAccept = id => q.get(`SELECT qt.*, r.buyer_id, r.title, r.quantity rfq_quantity, r.destination,
  r.product_id rfq_product_id, r.status rfq_status FROM quotes qt JOIN rfqs r ON r.id=qt.rfq_id WHERE qt.id=?`, id)
  .then(qt => qt && { ...qt, quantity: qt.quantity || qt.rfq_quantity });

module.exports = { acceptQuote, quoteForAccept, saveQuoteOffer, counterQuote };
