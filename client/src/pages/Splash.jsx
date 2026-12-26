import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AGRI_URL } from '../lib.js';
import { mountRail } from '../components/rail.js';
import '../styles/splash.css';

const KEY = 'bb-business';
let picked = false; // fallback when the browser blocks sessionStorage
// The chooser is shown once per browser session; after picking apparel, "/" opens the store directly.
export const hasPickedStore = () => { try { return picked || sessionStorage.getItem(KEY) === 'apparel'; } catch { return picked; } };
const rememberStore = () => { picked = true; try { sessionStorage.setItem(KEY, 'apparel'); } catch { /* in-memory flag is enough */ } };

// One rail, two businesses: clothes on the left, crops on the right.
const BUSINESSES = [
  { id: 'apparel', name: 'Bulk Buyers', tag: 'Apparel', text: 'Wholesale garments, footwear, accessories and uniforms.', cta: 'Shop apparel', href: '/', goods: ['shoes', 'jacket', 'shirt', 'dress', 'trousers'] },
  { id: 'agri', name: 'Agri Global', tag: 'Agriculture', text: 'Agriculture products supplied in bulk.', cta: 'View agri products', href: AGRI_URL || '/agri', goods: ['peanut', 'onion', 'maize', 'wheat', 'sack'] }
];
// Which of the 15 turned views a piece starts on: the ones further out are turned towards the middle.
const cell = j => { const f = 7 - Math.max(-1, Math.min(1, j - 2)) * 5; return `${(f % 5) * 25}% ${Math.floor(f / 5) * 50}%`; };

export default function Splash() {
  const navigate = useNavigate(), root = useRef(), sides = useRef(), stage = useRef(), rail = useRef();
  useEffect(() => { document.title = 'Bulk Buyers — Apparel & Agriculture in Bulk'; }, []);
  useEffect(() => { rail.current = mountRail(root.current, sides.current, stage.current); return () => rail.current.stop(); }, []);

  const choose = (e, id) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return; // let "open in a new tab" work
    e.preventDefault();
    if (id === 'apparel') { rememberStore(); scrollTo(0, 0); navigate('/'); }
    else if (AGRI_URL) location.assign(AGRI_URL);
    else navigate('/agri');
  };

  return <div className="splash"><main className="wl" ref={root}>
    <header><img src="/brand/logo.png?v=3" alt="The Bulk Buyers" /><h1>What are you looking for?</h1><p>One group · Two businesses</p></header>
    <div className="wl-sides" ref={sides} onPointerMove={e => rail.current?.move(e)} onPointerLeave={() => rail.current?.leave()}>
      {BUSINESSES.map((b, i) => <a key={b.id} className={'wl-side ' + b.id} href={b.href} onClick={e => choose(e, b.id)} onFocus={() => rail.current?.focus(i)} onBlur={() => rail.current?.leave()}>
        <span className="wl-tag">{b.tag}</span><span className="wl-name">{b.name}</span><span className="wl-say">{b.text}</span><span className="wl-go">{b.cta} →</span>
      </a>)}
      <div className="wl-stage" ref={stage} aria-hidden="true">
        <div className="wl-bar" /><div className="wl-bar" />
        {BUSINESSES.flatMap((b, i) => b.goods.map((g, j) => <div className="wl-item" key={g} style={{ left: 0, zIndex: 20 - Math.abs(j - 2) * 2 }}><div style={{ backgroundImage: `url(/welcome/${g}.webp)`, backgroundPosition: cell(j) }} /></div>))}
      </div>
    </div>
  </main></div>;
}
