import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAsync } from '../hooks.js';
import { dt, money2, num } from '../lib.js';
import { Modal } from './ui.jsx';

export default function NegotiationModal({ quoteId, role, onClose, onUpdated }) {
  const r = useAsync(() => api(`/quotes/${quoteId}/negotiation`), [quoteId]);
  const [form, setForm] = useState(null), [message, setMessage] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => {
    if (r.data?.quote) {
      const q = r.data.quote;
      setForm({ price: q.price, quantity: q.quantity || q.rfq_quantity, lead_days: q.lead_days, payment_terms: q.payment_terms || '', specifications: q.specifications || '' });
    }
  }, [r.data]);
  const set = (key, value) => setForm(f => ({ ...f, [key]: value }));
  const submit = async e => {
    e.preventDefault(); setErr(''); setBusy(true);
    try {
      await api(`/quotes/${quoteId}/counteroffer`, { method: 'POST', body: { ...form, message } });
      setMessage('');
      r.reload();
      onUpdated?.();
    } catch (error) { setErr(error.message); }
    finally { setBusy(false); }
  };
  const q = r.data?.quote, canCounter = q?.status === 'pending' && q.rfq_status === 'open' && ['buyer', 'seller'].includes(role);
  return <Modal title="Negotiation history" onClose={onClose}>
    {r.loading && !r.data ? <p className="muted">Loading negotiation…</p> : r.error ? <p className="form-err" role="alert">{r.error.message}</p> : <>
      <p className="muted">{q.rfq_title} · {q.seller_company || q.seller_name}</p>
      <div className="cards-list" style={{ maxHeight: 340, overflow: 'auto', margin: '14px 0' }}>
        {r.data.offers.map(o => <article className="ocard" key={o.id}>
          <div className="hd"><b>{o.actor_company || o.actor_name || 'Former participant'} · {o.actor_role || 'account'}</b><span className="muted">{dt(o.created_at)}</span></div>
          <p>{o.message}</p>
          <div className="meta"><span><b>{money2(o.price)}</b> / pc</span><span>{num(o.quantity)} pcs</span><span>{o.lead_days} days</span></div>
          {o.payment_terms && <p className="muted">Payment: {o.payment_terms}</p>}
          {o.specifications && <p className="muted">Specifications: {o.specifications}</p>}
        </article>)}
      </div>
      {canCounter && form && <form className="form" onSubmit={submit}>
        <h4>Send a counteroffer</h4>
        <div className="row3">
          <label>Price / pc ($)<input type="number" min="0.01" step="any" value={form.price} onChange={e => set('price', e.target.value)} required /></label>
          <label>Quantity<input type="number" min="1" max="10000000" value={form.quantity} onChange={e => set('quantity', e.target.value)} required /></label>
          <label>Lead time (days)<input type="number" min="1" max="365" value={form.lead_days} onChange={e => set('lead_days', e.target.value)} required /></label>
        </div>
        <label>Payment terms<input maxLength="500" value={form.payment_terms} onChange={e => set('payment_terms', e.target.value)} placeholder="e.g. 30% advance, balance before dispatch" /></label>
        <label>Specifications<textarea rows="3" maxLength="2000" value={form.specifications} onChange={e => set('specifications', e.target.value)} placeholder="Fabric, GSM, size split, colours, packaging…" /></label>
        <label>Message<textarea rows="2" maxLength="1000" value={message} onChange={e => setMessage(e.target.value)} required placeholder="Explain your counteroffer" /></label>
        <div className="form-err" role="alert">{err}</div>
        <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send counteroffer'}</button>
      </form>}
    </>}
  </Modal>;
}
