import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { money, usd } from '../lib.js';
import { Art } from '../components/Tile.jsx';
import Band from '../components/Band.jsx';

const BANDS = [['Under $5 a piece', 0, 5, '#FFB800'], ['Under $10 a piece', 5, 10, '#0B57FF'], ['Under $20 a piece', 10, 20, '#FFFFFF']];

export default function Deals() {
  const [items, setItems] = useState([]), [qty, setQty] = useState(200);
  useEffect(() => { document.title = 'Wholesale deals | Bulk Buyers'; api('/products?cat=garment-apparel-new-arrival&sort=price_asc&limit=96').then(r => setItems(r.items)).catch(() => {}); }, []);
  return <>
    <Band colour="orange" title="Deals by the stack" lead="Set how many you want. Every price below becomes your order total."
      aside={<div className="band-card"><label htmlFor="dq"><span>{qty.toLocaleString('en-US')} pieces of each</span></label><input id="dq" type="range" min="100" max="1000" step="50" value={qty} onChange={e => setQty(+e.target.value)} /><Link className="cta navy wide" to="/quote">Ask for a better price</Link></div>} />
    {BANDS.map(([title, lo, hi, bg]) => { const list = items.filter(p => usd(p.price_min) > lo && usd(p.price_min) <= hi).slice(0, 8);
      if (!list.length) return null;
      return <section key={title} className="pad" style={{ background: bg, color: bg === '#0B57FF' ? '#fff' : '#001B4D' }}>
        <h2 className="xl2">{title}</h2><div className="tiles2">{list.map(p => <Link key={p.id} className="tile2" to={'/product?p=' + p.slug}><Art p={p} /><b className="n">{p.name}</b><span className="row"><em>{money(p.price_min * qty)}</em><small>{money(p.price_min)} each</small></span></Link>)}</div></section>; })}
    <section className="pad shortfall"><h2 className="xl2">Short of the minimum? Share it.</h2><p>Join an MOQ pool and split the minimum with other buyers. You pay only when the pool fills.</p><Link className="cta navy" to="/pools">See MOQ pools</Link></section>
  </>;
}
