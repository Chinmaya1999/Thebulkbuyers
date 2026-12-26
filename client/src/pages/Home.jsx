import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useCart } from '../cart.jsx';
import { useToast } from '../toast.jsx';
import { useSite } from '../site.js';
import { img, money, sizeList } from '../lib.js';
import { useCategories } from '../hooks.js';
import { DEPARTMENTS } from '../catalog.js';
import '../styles/home.css';

// The showcase styles, by SKU. Names, prices and stock come from the catalogue; only the cut-out art is set here.
const SHOWCASE = [
  { sku: 'UNT-HOD-010', cut: 'mandala', bg: '#FFB800', fit: { left: '-3%', width: '106%', bottom: 0 } },
  { sku: 'UNT-HOD-016', cut: 'galaxy', bg: '#C6D8FF', fit: { left: '11%', width: '78%', bottom: 0 } },
  { sku: 'UNT-CAP-013', cut: 'cosmic', bg: '#FF4F12', fit: { left: 0, width: '96%', bottom: 92 } },
  { sku: 'UNT-HOD-012', cut: 'soul', bg: '#0B57FF', fit: { left: 0, width: '67%', bottom: 0 } },
  { sku: 'UNT-CAP-012', cut: 'pink', bg: '#001B4D', fit: { left: '3%', width: '94%', bottom: 80 } },
  { sku: 'UNT-CAP-009', cut: 'bucket', bg: '#FFB800', fit: { left: '5%', width: '90%', bottom: 84 } }
];
// The three things the hero stack can be built from.
const KINDS = [
  { id: 'cloth', label: 'Hoodies', sku: 'UNT-HOD-001', bg: '#0B57FF', ink: '#FFFFFF', track: '#0B57FF' },
  { id: 'tee', label: 'T-shirts', sku: 'UNT-TEE-001', bg: '#FF4F12', ink: '#001B4D', track: '#FF4F12' },
  { id: 'cap', label: 'Caps', sku: 'UNT-CAP-001', bg: '#FFB800', ink: '#001B4D', track: '#D98E00' }
];
const GRID_STYLES = [['UNT-HOD-010', '#FFB800'], ['UNT-HOD-016', '#C6D8FF'], ['UNT-HOD-012', '#FF4F12']];
const SIZE_COLOURS = ['#0B57FF', '#FF4F12', '#FFB800', '#001B4D', '#6FA0FF', '#8A5200'];
const MARKS = [1, 10, 100, 1000, 10000];
const ADVANTAGES = [
  ['Prices fall as you grow', 'Tiered per-piece prices, with every tier shown before you order.'],
  ['Samples welcome', 'Order from the manufacturer’s MOQ, or buy below it at retail price.'],
  ['Every size and colour at once', 'Enter quantities for all variants together and see totals update live.'],
  ['Tracked to delivery', 'Stock is checked, prices are verified and each stage is recorded.'],
  ['GST done properly', 'GSTIN on file, GST on every line and a full breakdown on the invoice.'],
  ['Reorder in one click', 'Any past order goes back in your cart, variants and quantities included.']
];
const count = pos => { const n = 10 ** (pos / 250), s = n < 20 ? 1 : n < 200 ? 5 : n < 2000 ? 50 : 100; return Math.max(1, Math.min(10000, Math.round(n / s) * s)); };
const fmt = n => n.toLocaleString('en-US');
const unitAt = (p, qty) => qty >= p.moq ? (p.price_tiers.filter(t => qty >= t.min_qty).pop()?.price ?? p.price_max) : p.retail_price;
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const url = p => '/product?p=' + p.slug;

function HeroAndQuantity({ bySku, fallback }) {
  const [kind, setKind] = useState('cloth'), K = KINDS.find(k => k.id === kind), product = bySku[K.sku] || fallback;
  const [pos, setPos] = useState(500), [flat, setFlat] = useState(false);
  const canvas = useRef(), hero = useRef(), scene = useRef(), latest = useRef(pos);
  latest.current = pos;
  const latestKind = useRef(kind);
  latestKind.current = kind;
  const n = count(pos);

  // three.js is loaded on demand, so the other pages do not pay for it.
  useEffect(() => {
    let dead = false;
    const mq = matchMedia('(prefers-reduced-motion: reduce)'), onMq = () => scene.current?.still(mq.matches);
    import('../components/stackScene.js').then(({ mountStack }) => {
      if (dead) return;
      scene.current = mountStack(canvas.current, { qty: count(latest.current), still: mq.matches, host: hero.current });
      if (latestKind.current !== 'cloth') scene.current.world(latestKind.current, count(latest.current));
    }).catch(() => !dead && setFlat(true));
    mq.addEventListener('change', onMq);
    return () => { dead = true; mq.removeEventListener('change', onMq); scene.current?.stop(); scene.current = null; };
  }, []);

  const move = p => { setPos(p); scene.current?.qty(count(p)); };

  const world = id => { if (id === kind) return; setKind(id); scene.current?.world(id, n); };
  const stock = product?.stock_qty;
  const status = !product ? '' : n < product.moq ? `Sample order, below the ${product.moq}-piece MOQ`
      : !stock ? 'Made to order' : n <= stock ? 'In stock and ready to ship' : `More than the ${fmt(stock)} in stock, so ask for a quote`;
  const canOrder = product && (!stock || n <= stock);
  const total = product ? money(n * unitAt(product, n)) : '—';

  return <>
    <section ref={hero} className={'tb-hero' + (flat ? ' flat' : '')} style={{ backgroundColor: K.bg, color: K.ink }}>
      <canvas ref={canvas} role="img" aria-label="A 3D stack that grows as the quantity goes up" />
      <div className="tb-hero-copy">
        <h1 className="tb-word" style={{ fontStretch: Math.round(50 + 100 * (pos / 1000) ** 1.6) + '%' }}>Buy in bulk.</h1>
        <p>Garments, footwear, accessories and uniforms at factory prices. Slide the quantity and watch your order stack up.</p>
      </div>
    </section>

    <section className="tb-qty" aria-label="Set your quantity" style={{ '--fill': pos / 10 + '%', '--ac': K.track }}>
      <div className="tb-qty-what">
        <div className="tb-toggle" role="group" aria-label="What are you buying">{KINDS.map(k => <button type="button" key={k.id} aria-pressed={k.id === kind} style={k.id === kind ? { background: k.bg, color: k.ink } : undefined} onClick={() => world(k.id)}>{k.label}</button>)}</div>
        <div><b>{product?.name || 'Loading…'}</b>
          <span className="tb-soft">{product && `${money(unitAt(product, product.moq))} per piece, wholesale`}</span></div>
      </div>
      <div className="tb-qty-slide">
        <label htmlFor="qty"><span className="tb-big">{fmt(n)}</span>{n === 1 ? 'piece' : 'pieces'}</label>
        <input id="qty" type="range" min="0" max="1000" step="1" value={Math.round(pos)} onChange={e => move(Number(e.target.value))} aria-valuetext={`${fmt(n)} pieces`} />
        <div className="tb-marks">{MARKS.map((v, i) => <button type="button" key={v} style={{ left: `calc(22px + (100% - 44px) * ${i / 4})` }} onClick={() => move(Math.log10(v) * 250)}>{fmt(v)}</button>)}</div>
      </div>
      <div className="tb-qty-total">
        <div><div className="tb-total">{total}</div><div className="tb-soft">{status}</div></div>
        {canOrder ? <Link className="tb-btn orange" to={url(product)}>Build this order</Link> : <Link className="tb-btn orange" to="/quote">Request a quotation</Link>}
      </div>
    </section>
  </>;
}

function Films() {
  const film = (name, dir, alt) => <picture><source media="(prefers-reduced-motion: reduce)" srcSet={`/${dir}/${name}.jpg`} /><img src={`/${dir}/${name}.webp`} alt={alt} loading="lazy" /></picture>;
  return <section aria-label="What we move">
    <div className="tb-film cloth">{film('cloth', 'home', 'Orange cloth falling over a stack of cartons')}
      <div><h2>We move cloth.</h2><p>Wholesale garments, footwear, accessories and uniforms, straight from verified factory partners.</p><Link className="tb-btn white" to="/shop">Shop apparel</Link></div></div>
    <div className="tb-film crowd">{film('crowd', 'art', 'A puffer jacket, dress, sneaker, T-shirt, hoodie, track pants and baby bodysuit turning in the air')}
      <div><h2>We dress crowds.</h2><p>Men, women, kids, teams and shop floors, from newborn sets to school shoes.</p><Link className="tb-btn navy" to="/categories">Browse departments</Link></div></div>
  </section>;
}

function Departments() {
  const { data: nodes } = useCategories(), all = nodes || [];
  const types = all.filter(n => n.level === 2).length, WIDTH = ['150%', '122%', '118%', '96%', '78%', '76%', '68%'];
  return <section id="departments" className="tb-depts">
    <div className="tb-head"><h2>{types || 'Hundreds of'} product types. If it is not on the shelf, we source it to order.</h2><Link className="tb-btn navy" to="/categories">All categories</Link></div>
    {['womens', 'kids', 'mens', 'footwear', 'sportswear', 'winter', 'innerwear'].map((id, i) => { const d = DEPARTMENTS.find(x => x.id === id), k = all.filter(n => n.parent_id === id).length;
      return <Link key={id} className="tb-dept" to={'/department/' + d.slug}><span className="tb-word" style={{ fontStretch: WIDTH[i] }}>{d.name}</span>{k > 0 && <b>{k} types</b>}<img src={d.art} alt="" loading="lazy" /></Link>; })}
  </section>;
}

function Rail({ items, total }) {
  const rail = useRef();
  // Cards turn away from the viewer as they leave the centre of the rail.
  const tilt = () => {
    const r = rail.current; if (!r) return; const flat = reducedMotion(), w = r.clientWidth;
    r.querySelectorAll('article').forEach(c => {
      const k = Math.max(-1, Math.min(1, ((c.offsetLeft - r.offsetLeft + c.offsetWidth / 2 - r.scrollLeft) / w - .5) * 1.5));
      c.style.transform = flat ? 'none' : `rotateY(${(-k * 20).toFixed(2)}deg) translateZ(${(-Math.abs(k) * 46).toFixed(1)}px)`;
    });
  };
  useEffect(() => { tilt(); addEventListener('resize', tilt); return () => removeEventListener('resize', tilt); }, [items]); // eslint-disable-line
  const slide = d => rail.current?.scrollBy({ left: d * 376, behavior: reducedMotion() ? 'auto' : 'smooth' });
  const arrow = d => <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.6"><path d={d} /></svg>;

  return <section id="rail" className="tb-rail-sec">
    <div className="tb-head">
      <div><h2>New on the rail</h2><p className="tb-soft">{total > 0 && <>{total} new styles. </>}<Link to="/new-arrivals">See them all</Link></p></div>
      <div className="tb-arrows"><button type="button" onClick={() => slide(-1)} aria-label="Previous styles">{arrow('M19 11H4M10 4l-7 7 7 7')}</button><button type="button" className="solid" onClick={() => slide(1)} aria-label="More styles">{arrow('M3 11h15M12 4l7 7-7 7')}</button></div>
    </div>
    <div className="tb-rail" ref={rail} onScroll={tilt} tabIndex="0" role="region" aria-label="New styles">
      {items.map(({ p, cut, bg, fit }) => <article key={p.id}>
        <Link to={url(p)} className="tb-art" style={{ background: bg }} aria-label={p.name}>
          <span>{cut ? <img src={`/home/${cut}.webp`} alt="" style={fit} loading="lazy" /> : <img className="photo" src={img(p.image, 700)} alt="" loading="lazy" />}</span>
        </Link>
        <h3><Link to={url(p)}>{p.name}</Link></h3>
        <div className="tb-row"><b>{money(p.price_min)}</b><span className="tb-soft">{p.stock_qty ? `${fmt(p.stock_qty)} ready` : 'Made to order'}</span></div>
        <div className="tb-soft">{p.sizes}</div>
      </article>)}
    </div>
  </section>;
}

function QuickGrid({ styles }) {
  const [sel, setSel] = useState(0), [qty, setQty] = useState([20, 30, 30, 20, 0, 0]), { addLines } = useCart(), toast = useToast();
  const { p } = styles[Math.min(sel, styles.length - 1)];
  const sizes = (p.size_options?.length ? p.size_options : sizeList(p.sizes)).slice(0, 12);
  const q = sizes.map((_, i) => qty[i] || 0), tot = q.reduce((a, b) => a + b, 0), unit = unitAt(p, tot);
  const cells = q.flatMap((v, i) => Array(Math.min(v, 100)).fill(SIZE_COLOURS[i % 6])).slice(0, 100);
  while (cells.length < 100) cells.push('#FFFFFF');
  const set = (i, value) => { const v = Math.max(0, Math.min(999, parseInt(value, 10) || 0)); setQty(old => { const a = sizes.map((_, k) => old[k] || 0); a[i] = v; return a; }); };
  const fill = () => setQty(sizes.map((_, i) => Math.floor(p.moq / sizes.length) + (i < p.moq % sizes.length ? 1 : 0)));
  const add = () => {
    if (!addLines(p, sizes.map((size, i) => ({ size, color: p.colors?.[0] || '', qty: q[i] })))) return toast('Enter a quantity first');
    toast(`${fmt(tot)} pieces added to your cart`);
  };

  return <section id="order" className="tb-order">
    <div>
      <h2>One grid.<br />Every size.</h2>
      <p>Type how many you need in each size. The carton fills up and the total follows.</p>
      <div className="tb-styles" role="group" aria-label="Choose a style">
        {styles.map((s, i) => <button type="button" key={s.p.id} className={i === sel ? 'on' : ''} aria-pressed={i === sel} onClick={() => setSel(i)}>
          <span style={{ background: s.tile }}><img src={`/home/${s.cut}.webp`} alt="" /></span><b>{s.p.name}</b><em>{money(s.p.price_min)}</em></button>)}
      </div>
    </div>
    <div className="tb-card">
      <div className="tb-sizes">{sizes.map((z, i) => <label key={z}><span><i style={{ background: SIZE_COLOURS[i % 6] }} />{z}</span>
        <input type="number" min="0" max="999" inputMode="numeric" value={q[i]} onChange={e => set(i, e.target.value)} /></label>)}</div>
      <div className="tb-carton" role="img" aria-label={`${tot} of ${p.moq} pieces`}>{cells.map((c, i) => <span key={i} style={{ background: c }} />)}</div>
      <div className="tb-moq"><b>{tot >= p.moq ? `${fmt(tot)} pieces. Minimum reached.` : `${tot} of ${p.moq} pieces`}</b><button type="button" onClick={fill}>Fill a {p.moq}-piece pack</button></div>
      <div className="tb-sum">
        <div><div className="tb-soft">{fmt(tot)} pieces at {money(unit)}</div><div className="tb-big">{money(tot * unit)}</div></div>
        <div className="tb-sum-acts"><button type="button" className="tb-btn orange" onClick={add}>Add to cart</button><Link to="/quote">Request a quotation</Link></div>
      </div>
    </div>
  </section>;
}

export default function Home() {
  const { contact: C } = useSite();
  const [data, setData] = useState(null);
  useEffect(() => { document.title = 'Bulk Buyers — Buy in bulk. Wholesale apparel'; }, []);
  useEffect(() => {
    const skus = [...KINDS.map(k => k.sku), ...SHOWCASE.map(s => s.sku)];
    Promise.all([api('/products/by-sku?skus=' + skus.join(',')).catch(() => []), api('/products?cat=garment-apparel-new-arrival&sort=new&limit=1').catch(() => ({ total: 0 })), api('/products?sort=new&limit=6').catch(() => ({ items: [] }))])
      .then(([found, fresh, newest]) => setData({ found, total: fresh.total, newest: newest.items }));
  }, []);

  const bySku = Object.fromEntries((data?.found || []).map(p => [p.sku, p]));
  const show = SHOWCASE.filter(s => bySku[s.sku]).map(s => ({ ...s, p: bySku[s.sku] }));
  // If the showcase styles are no longer in the catalogue, show the newest products instead.
  const rail = show.length ? show : (data?.newest || []).map((p, i) => ({ p, bg: SHOWCASE[i % 6].bg }));
  const grid = GRID_STYLES.filter(([sku]) => bySku[sku]).map(([sku, tile]) => ({ p: bySku[sku], tile, cut: SHOWCASE.find(s => s.sku === sku).cut }));

  return <div className="tb">
    <HeroAndQuantity bySku={bySku} fallback={rail[0]?.p} />
    <Films />
    <Rail items={rail} total={data?.total || 0} />
    {grid.length > 0 && <QuickGrid styles={grid} />}

    <section id="why" className="tb-why">
      <h2>Built for the way businesses buy</h2>
      <div>{ADVANTAGES.map(([h, t]) => <div key={h}><h3>{h}</h3><p>{t}</p></div>)}</div>
    </section>

    <Departments />

    <section id="account" className="tb-join">
      <h2>Start with one. Come back for ten thousand.</h2>
      <div><Link className="tb-btn navy" to="/register?role=buyer">Create business account</Link><a className="tb-btn white" href={'tel:' + C.phone.replace(/\s/g, '')}>Call {C.phone}</a></div>
    </section>
  </div>;
}
