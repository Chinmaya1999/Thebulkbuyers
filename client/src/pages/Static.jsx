import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useToast } from '../toast.jsx';
import Band from '../components/Band.jsx';
import { useSite } from '../site.js';
import { Reveal } from '../components/motion.jsx';

export function About() {
  const { about } = useSite();
  return <><Band title={about.title} lead={about.lead} />
    <section className="pad split"><Reveal><h2 className="xl2">The world’s most trusted sourcing partner</h2><p className="lead">We aim to be a bridge that lets brands turn bold ideas into exceptional products — with transparent processes and responsible production at every stage.</p><p className="lead">By fostering long-term partnerships and providing end-to-end manufacturing solutions, we help brands scale with confidence. This marketplace opens the same verified factory network to every business buyer.</p></Reveal>
      <img src="/art/container.jpg" alt="Cartons being loaded into a shipping container" loading="lazy" /></section>
    <section className="trio">{[['Transparent', 'Price tiers, MOQs, GST and lead times shown before you order.'], ['Verified', 'Every manufacturer and every listing passes an admin review.'], ['Trackable', 'From quotation or checkout to delivery, each stage is recorded.']].map(([h, p]) => <div key={h}><h3 className="xl2">{h}</h3><p>{p}</p></div>)}</section></>;
}

export function Contact() {
  const BRAND = useSite().contact, toast = useToast(), [done, setDone] = useState(false), [busy, setBusy] = useState(false);
  const submit = async e => { e.preventDefault(); setBusy(true); try { await api('/inquiries', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) }); e.target.reset(); setDone(true); } catch (er) { toast(er.message); } setBusy(false); };
  return <><Band colour="orange" title="Talk to a person" lead="We reply within one business day." />
    <section className="pad split"><Reveal><h2 className="xl2">Reach us directly</h2><ul className="reach"><li><span>Phone</span><a href={'tel:' + BRAND.phone.replace(/\s/g, '')}>{BRAND.phone}</a></li><li><span>Email</span><a href={'mailto:' + BRAND.email}>{BRAND.email}</a></li><li><span>Office</span>{BRAND.address}</li></ul>
        <div className="acts-row"><Link className="cta navy" to="/quote">Request a quotation</Link></div></Reveal>
      <Reveal delay={.1}><form className="form" onSubmit={submit}><div className="row2"><label>Name<input name="name" required maxLength={80} autoComplete="name" /></label><label>Email<input name="email" type="email" required autoComplete="email" /></label></div>
        <div className="row2"><label>Phone<input name="phone" autoComplete="tel" /></label><label>Company<input name="company" autoComplete="organization" /></label></div>
        <label>Message<textarea name="message" rows="5" required minLength={5} maxLength={2000} placeholder="Products, quantities, timeline…" /></label>
        <button className="cta orange wide" disabled={busy}>Send inquiry</button>{done && <div className="notice ok">Thank you — we’ve received your inquiry and will reply soon.</div>}</form></Reveal></section></>;
}

export const NotFound = () => <section className="band yellow" style={{ minHeight: '65vh', alignContent: 'center' }}><div><h1>This shelf is empty</h1><p>The page you’re looking for has moved or no longer exists.</p><div className="acts-row"><Link className="cta navy" to="/shop">Open the wall</Link><Link className="cta white" to="/">Go home</Link></div></div></section>;
