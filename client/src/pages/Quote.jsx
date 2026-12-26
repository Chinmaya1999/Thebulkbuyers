import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useToast } from '../toast.jsx';
import Band from '../components/Band.jsx';

// The slider runs from 100 to 50,000 pieces on a log scale.
const toQty = pos => { const n = 100 * 500 ** (pos / 1000), s = n < 1000 ? 50 : n < 10000 ? 500 : 1000; return Math.round(n / s) * s; };
const toPos = qty => Math.round(1000 * Math.log(Math.min(50000, Math.max(100, qty)) / 100) / Math.log(500));

export default function Quote() {
  const { state } = useLocation(), { user } = useAuth(), toast = useToast();
  const [pos, setPos] = useState(() => toPos(state?.qty || 500)), [done, setDone] = useState(false), [busy, setBusy] = useState(false);
  const qty = toQty(pos);
  useEffect(() => { document.title = 'Request a quotation | Bulk Buyers'; }, []);
  const submit = async e => {
    e.preventDefault(); setBusy(true);
    const f = Object.fromEntries(new FormData(e.target));
    const message = [`Quotation request: ${qty} pieces`, f.product && `Product: ${f.product}`, f.to && `Deliver to: ${f.to}`, f.by && `Needed by: ${f.by}`, f.notes].filter(Boolean).join('\n').slice(0, 2000);
    try { await api('/inquiries', { method: 'POST', body: { name: f.name, email: f.email, phone: f.phone, company: f.company, message } }); e.target.reset(); setDone(true); } catch (er) { toast(er.message); }
    setBusy(false);
  };
  return <>
    <Band colour="yellow" title="Name your number" lead="Tell us what you need and how many. We reply within one business day." />
    <section className="pad qgrid">
      <div className="qcount"><b>{qty.toLocaleString('en-US')}</b><span>pieces</span><label htmlFor="qq">Drag to set your quantity</label><input id="qq" type="range" min="0" max="1000" value={pos} onChange={e => setPos(+e.target.value)} /></div>
      <form className="form" onSubmit={submit} key={user?.id || 'guest'}>
        <label>Product<input name="product" placeholder="Hoodies, school uniforms, sneakers…" /></label>
        <div className="row2"><label>Name<input name="name" required maxLength={80} defaultValue={user?.name || ''} autoComplete="name" /></label><label>Company<input name="company" defaultValue={user?.company || ''} autoComplete="organization" /></label></div>
        <div className="row2"><label>Business email<input name="email" type="email" required defaultValue={user?.email || ''} autoComplete="email" /></label><label>Phone or WhatsApp<input name="phone" autoComplete="tel" /></label></div>
        <div className="row2"><label>Deliver to<input name="to" placeholder="City, country" /></label><label>Needed by<input name="by" type="date" /></label></div>
        <label>Anything else<textarea name="notes" rows="5" maxLength={1500} defaultValue={state?.message || ''} /></label>
        <button className="cta orange wide" disabled={busy}>Send request</button>{done && <div className="notice ok">Thank you. We have your request and will reply soon.</div>}
      </form>
    </section>
  </>;
}
