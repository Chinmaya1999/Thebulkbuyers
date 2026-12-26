import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useCategories } from '../hooks.js';
import { money } from '../lib.js';
import Tile from '../components/Tile.jsx';
import Band from '../components/Band.jsx';

const CAT = 'garment-apparel-new-arrival';

export default function NewArrivals() {
  const { data: nodes } = useCategories(), [items, setItems] = useState([]), [total, setTotal] = useState(0), [type, setType] = useState('');
  useEffect(() => { document.title = 'New arrivals | Bulk Buyers'; api(`/products?cat=${CAT}&sort=new&limit=96`).then(r => { setItems(r.items); setTotal(r.total); }).catch(() => {}); }, []);
  const types = (nodes || []).filter(n => n.parent_id === CAT && n.count > 0).sort((a, b) => b.count - a.count);
  const shown = type ? items.filter(p => p.subcategory === type) : items;
  const from = id => { const x = items.filter(p => p.subcategory === id).map(p => p.price_min).filter(Boolean); return x.length ? 'From ' + money(Math.min(...x)) : 'Ask for a price'; };
  return <>
    <Band colour="sky" title="New arrivals" lead={`${total || ''} unisex styles, printed and embroidered, ready to order in bulk.`} aside={<img className="band-art bob" src="/art/new.webp" alt="" />}>
      <div className="acts-row"><a className="cta navy" href="#drop">See the drop</a><Link className="cta white" to="/shop">Open the wall</Link></div></Band>
    <section className="pad types-row">{types.map(t => <button type="button" key={t.id} aria-pressed={type === t.id} onClick={() => setType(type === t.id ? '' : t.id)}><b>{t.name}</b><span>{t.count} styles</span><small>{from(t.id)}</small></button>)}</section>
    <section id="drop" className="pad"><h2 className="xl2">Fresh off the line</h2><div className="tiles2">{shown.map(p => <Tile key={p.id} p={p} />)}</div></section>
  </>;
}
