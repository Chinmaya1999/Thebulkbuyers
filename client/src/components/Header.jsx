import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useCart } from '../cart.jsx';
import { useCategories } from '../hooks.js';
import { img, money } from '../lib.js';
import { DEPARTMENTS, isDark } from '../catalog.js';
import * as Ic from './icons.jsx';
import { AnimatePresence, m } from './motion.jsx';

export const Logo = ({ light, h }) => <Link to="/" className="logo" aria-label="Bulk Buyers — home"><img src={light ? '/brand/logo-light.png?v=3' : '/brand/logo.png?v=3'} alt="Bulk Buyers" width="176" height="46" style={h ? { height: h } : undefined} /></Link>;

const NAV = [['New Arrival', 'garment-apparel-new-arrival'], ['Men', 'mens'], ['Women', 'womens'], ['Kids & Baby', 'kids'], ['Footwear', 'footwear'], ['Sportswear', 'sportswear'], ['Innerwear', 'innerwear'], ['Winter', 'winter']];

/* ---------- drop panels ---------- */
function DeptPanel({ d, nodes }) {
  const types = nodes.filter(n => n.parent_id === d.id).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const count = types.length;
  return <div className="drop dept">
    <div className="drop-art" style={{ background: d.bg, color: isDark(d.bg) ? '#fff' : '#001B4D' }}><b>{d.name}</b>{count > 0 && <span>{count} types</span>}<img src={d.art} alt="" /></div>
    <div className="drop-body"><ul>{types.slice(0, 40).map(t => <li key={t.id}><Link to={`/shop?cat=${d.id}&sub=${t.id}`}>{t.name}</Link></li>)}</ul>
      <div className="drop-acts"><Link className="cta navy" to={'/department/' + d.slug}>Open {d.name.toLowerCase()}</Link><Link className="cta soft" to={'/shop?cat=' + d.id}>See what is in stock</Link></div></div></div>;
}
const WAYS = [['/quick-order', 'Quick order', 'Paste SKUs or upload a CSV.', '#0B57FF'], ['/pools', 'MOQ pools', 'Share a minimum with other buyers.', '#FF4F12'], ['/quote', 'Request a quotation', 'For big or unusual quantities.', '#FFB800'], ['/dashboard/orders', 'Track an order', 'See every stage to delivery.', '#001B4D']];
const COMPANY = [['/about', 'About', 'Who we are and what we stand for'], ['/contact', 'Contact', 'We reply within one business day'], ['/dashboard/orders', 'Track an order', 'See every stage to delivery']];

function SearchPanel({ onDone }) {
  const [q, setQ] = useState(''), [res, setRes] = useState(null), nav = useNavigate();
  useEffect(() => {
    const s = q.trim(); if (s.length < 2) { setRes(null); return; }
    const t = setTimeout(() => api('/search/suggest?q=' + encodeURIComponent(s)).then(setRes).catch(() => {}), 200); return () => clearTimeout(t);
  }, [q]);
  return <div className="drop search-drop">
    <form onSubmit={e => { e.preventDefault(); onDone(); nav('/shop?q=' + encodeURIComponent(q.trim())); }}><label htmlFor="site-search">Search by product, SKU or colour</label>
      <input id="site-search" type="search" autoFocus autoComplete="off" value={q} onChange={e => setQ(e.target.value)} placeholder="Hoodie" /></form>
    {!res && <div className="hints">{['Hoodies', 'T-Shirts', 'Caps', 'Sarees', 'Sneakers', 'School uniforms'].map(w => <button type="button" key={w} onClick={() => setQ(w)}>{w}</button>)}</div>}
    {res && (res.products.length ? <div className="hits">{res.products.map(p => <Link key={p.slug} to={'/product?p=' + p.slug} onClick={onDone}><img src={img(p.image, 200)} alt="" /><span><b>{p.name}</b><small>{money(p.price_min)} a piece</small></span></Link>)}</div>
      : <p className="none">Nothing matches that yet. Try hoodie, tee or cap.</p>)}
  </div>;
}

export function SearchOverlay({ open, onClose }) {
  return open ? <div className="search-overlay"><button className="ic close" onClick={onClose} aria-label="Close search"><Ic.Close /></button><SearchPanel onDone={onClose} /></div> : null;
}

export default function Header({ onMenu, onSearch }) {
  const { user } = useAuth(), { count, setOpen, wish } = useCart(), { data: nodes } = useCategories(), loc = useLocation();
  const [menu, setMenu] = useState(''), box = useRef();
  useEffect(() => setMenu(''), [loc.pathname, loc.search, loc.hash]);
  useEffect(() => {
    if (!menu) return;
    const away = e => !box.current?.contains(e.target) && setMenu(''), esc = e => e.key === 'Escape' && setMenu('');
    document.addEventListener('mousedown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [menu]);
  const toggle = k => setMenu(m => m === k ? '' : k);
  const tab = (k, label) => <button type="button" key={k} className={menu === k ? 'on' : ''} aria-expanded={menu === k} onClick={() => toggle(k)}>{label}<Ic.Down width="14" height="14" /></button>;
  const dept = DEPARTMENTS.find(d => d.id === menu);
  const nav = ['mens', 'womens', 'kids', 'footwear', 'sportswear', 'innerwear', 'winter'].map(id => DEPARTMENTS.find(d => d.id === id));

  return <header className="hdr" ref={box}>
    <div className="hdr-main">
      <Logo />
      <button type="button" className="hdr-searchbar desk-only" aria-expanded={menu === 'search'} onClick={() => toggle('search')}><Ic.Search />Search by product, SKU or colour</button>
      <div className="hdr-actions">
        <button className="sq mob-only" onClick={onSearch} aria-label="Search"><Ic.Search /></button>
        <Link className="sq desk-only" to={user ? '/dashboard' : '/login'} aria-label={user ? 'My account' : 'Sign in'}><Ic.User /></Link>
        <Link className="sq desk-only" to={user ? '/dashboard/wishlist' : '/login?next=/dashboard/wishlist'} aria-label="Wishlist"><Ic.Heart />{wish.size > 0 && <span className="cnt">{wish.size}</span>}</Link>
        <button className="sq" onClick={() => setOpen(true)} aria-label={`Cart, ${count} pieces`}><Ic.Bag />{count > 0 && <span className="cnt">{count > 999 ? '999+' : count}</span>}</button>
        <Link className="hdr-quote desk-only" to="/quote">Get a quote</Link>
        <button className="sq navy mob-only" onClick={onMenu} aria-label="Open menu"><Ic.Menu /></button>
      </div>
    </div>
    <nav className="deptnav desk-only" aria-label="Main">
      <Link to="/new-arrivals">New</Link>
      {nav.map(d => tab(d.id, d.name))}
      <Link to="/deals">Deals</Link><Link to="/pools">MOQ pools</Link>
      {tab('order', 'Ways to order')}{tab('company', 'Company')}
    </nav>
    {dept && <DeptPanel d={dept} nodes={nodes || []} />}
    {menu === 'order' && <div className="drop cards">{WAYS.map(([to, h, t, bg]) => <Link key={h} to={to} style={{ background: bg, color: bg === '#0B57FF' || bg === '#001B4D' ? '#fff' : '#001B4D' }}><b>{h}</b><span>{t}</span></Link>)}</div>}
    {menu === 'company' && <div className="drop company">{COMPANY.map(([to, h, t]) => <Link key={h} to={to}><b>{h}</b><span>{t}</span></Link>)}</div>}
    {menu === 'search' && <SearchPanel onDone={() => setMenu('')} />}
  </header>;
}

/* ---------- mobile ---------- */
export function MobileMenu({ open, onClose, nodes, cats }) {
  const [acc, setAcc] = useState(null), { user } = useAuth();
  return <AnimatePresence>{open && <>
    <m.div className="drawer-scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
    <m.aside className="panel-l" initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'tween', duration: .35, ease: [.22, .8, .2, 1] }} aria-label="Menu">
      <div className="panel-h"><Logo h={34} /><button className="ic" onClick={onClose} aria-label="Close menu"><Ic.Close /></button></div>
      {NAV.map(([label, id]) => { const c = cats.find(x => x.id === id); if (!c) return null; const types = nodes.filter(n => n.parent_id === id).sort((a, b) => b.count - a.count).slice(0, 10);
        return <div className="acc-item" key={id}><button onClick={() => setAcc(acc === id ? null : id)} aria-expanded={acc === id}>{label}<Ic.Down style={{ width: 16, transform: acc === id ? 'rotate(180deg)' : '', transition: '.3s' }} /></button>
          {acc === id && <div className="sub"><Link to={'/shop?cat=' + id} onClick={onClose} style={{ fontWeight: 600 }}>Shop all {label}</Link>{types.map(t => <Link key={t.id} to={`/shop?cat=${id}&sub=${t.id}`} onClick={onClose}>{t.name}</Link>)}<Link to={'/categories#' + id} onClick={onClose} className="link" style={{ justifySelf: 'start' }}>All types</Link></div>}</div>; })}
      <div className="acc-item"><Link to="/deals" onClick={onClose} style={{ display: 'block', padding: '18px 24px', font: '500 13px var(--sans)', letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--accent)' }}>Wholesale Deals</Link></div>
      <div className="acc-item"><Link to="/pools" onClick={onClose} style={{ display: 'block', padding: '18px 24px', font: '500 13px var(--sans)', letterSpacing: '.14em', textTransform: 'uppercase' }}>MOQ Pools</Link></div>
      <div style={{ padding: 24, display: 'grid', gap: 12 }}>{user ? <Link className="btn block" to="/dashboard" onClick={onClose}>My account</Link> : <><Link className="btn block" to="/login" onClick={onClose}>Sign in</Link><Link className="btn ghost block" to="/register?role=buyer" onClick={onClose}>Create business account</Link></>}
        <Link to="/quote" onClick={onClose} className="link" style={{ justifySelf: 'start' }}>Request a quotation</Link></div>
    </m.aside></>}</AnimatePresence>;
}

export function BottomNav({ onMenu, onSearch }) {
  const { user } = useAuth(), { count, setOpen } = useCart(), { pathname } = useLocation();
  return <nav className="bottomnav" aria-label="Quick navigation">
    <Link to="/" className={pathname === '/' ? 'active' : ''}><Ic.Home />Home</Link>
    <button onClick={onMenu}><Ic.Layers />Categories</button>
    <button onClick={onSearch}><Ic.Search />Search</button>
    <Link to={user ? '/dashboard' : '/login'} className={pathname.startsWith('/dashboard') ? 'active' : ''}><Ic.User />Account</Link>
    <button onClick={() => setOpen(true)}><Ic.Bag />Cart{count > 0 && <span className="cnt">{count > 99 ? '99+' : count}</span>}</button>
  </nav>;
}
