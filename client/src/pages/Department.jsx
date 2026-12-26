import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useCategories } from '../hooks.js';
import { DEPARTMENTS, TILE_COLOURS, isDark } from '../catalog.js';
import Tile from '../components/Tile.jsx';

export default function Department() {
  const { slug } = useParams(), d = DEPARTMENTS.find(x => x.slug === slug), nav = useNavigate(), { data: nodes } = useCategories();
  const [find, setFind] = useState(''), [list, setList] = useState({}), [shelf, setShelf] = useState([]), art = useRef();
  useEffect(() => { setList({}); setFind(''); setShelf([]); if (!d) return; document.title = `${d.name} wholesale | Bulk Buyers`; api(`/products?cat=${d.id}&sort=popular&limit=8`).then(r => setShelf(r.items)).catch(() => {}); }, [slug]); // eslint-disable-line
  if (!d) return <Navigate to="/categories" replace />;

  const types = (nodes || []).filter(n => n.parent_id === d.id), shown = types.filter(t => t.name.toLowerCase().includes(find.trim().toLowerCase()));
  const chosen = Object.entries(list), total = chosen.reduce((a, [, n]) => a + n, 0);
  const put = (t, n) => setList(o => { const x = { ...o }; if (n == null) delete x[t]; else x[t] = n; return x; });
  // The inflated object leans towards the pointer.
  const lean = e => { if (e.pointerType === 'touch' || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const b = e.currentTarget.getBoundingClientRect(); art.current.style.transform = `perspective(1100px) rotateY(${(((e.clientX - b.left) / b.width - .5) * 34).toFixed(1)}deg) rotateX(${(-((e.clientY - b.top) / b.height - .5) * 22).toFixed(1)}deg)`; };
  const send = () => nav('/quote', { state: { qty: total, message: `${d.name}: ` + chosen.map(([t, n]) => `${t} × ${n}`).join(', ') } });

  return <>
    <section className="dhero" style={{ background: d.bg, color: isDark(d.bg) ? '#fff' : '#001B4D' }} onPointerMove={lean} onPointerLeave={() => { art.current.style.transform = 'none'; }}>
      <div><h1>{d.name}</h1><p>{d.blurb}</p><div className="acts-row"><a className="cta orange" href="#list">Build your list</a><a className="cta white" href="#shelf">See what is in stock</a></div></div>
      <div className="dart" ref={art}><img className="bob" src={d.art} alt="" /></div>
    </section>

    <section id="list" className="pad dlist">
      <div className="types"><div className="head"><h2 className="xl2">{types.length} types, made to order</h2><label>Find a type<input type="search" value={find} onChange={e => setFind(e.target.value)} /></label></div>
        <div className="typechips">{shown.map(t => <button type="button" key={t.id} aria-pressed={t.name in list} onClick={() => put(t.name, t.name in list ? null : 100)}>{t.name}</button>)}</div>
        {!shown.length && types.length > 0 && <p>No type matches that. Ask for it in a quotation.</p>}</div>
      <aside className="yourlist" aria-label="Your list"><div className="top"><h2>Your list</h2><b>{total.toLocaleString('en-US')} pieces</b></div>
        {chosen.map(([t, n]) => <div className="line" key={t}><span>{t}</span><input type="number" min="0" step="50" value={n} aria-label={t + ' pieces'} onChange={e => put(t, Math.max(0, parseInt(e.target.value, 10) || 0))} /><button type="button" onClick={() => put(t, null)} aria-label={'Remove ' + t}>×</button></div>)}
        <p>{chosen.length ? 'Sourced from verified manufacturers. Price and lead time come with the quotation.' : 'Pick a type to start your list.'}</p>
        <button type="button" className="cta orange wide" disabled={!total} onClick={send}>Send for a quotation</button></aside>
    </section>

    <section id="shelf" className="pad shelf"><div className="head"><h2 className="xl2">In stock now</h2><Link className="cta soft" to={'/shop?cat=' + d.id}>See all</Link></div>
      {shelf.length ? <div className="tiles2">{shelf.map(p => <Tile key={p.id} p={p} />)}</div> : <p>Nothing on the shelf here yet. Build a list and we will source it.</p>}</section>

    <section className="pad more"><h2 className="xl2">More departments</h2><div>{DEPARTMENTS.filter(x => x.id !== d.id).map((x, i) => { const bg = TILE_COLOURS[(i + 1) % 4];
      return <Link key={x.id} to={'/department/' + x.slug} style={{ background: bg, color: isDark(bg) ? '#fff' : '#001B4D' }}><b>{x.name}</b><img src={x.art} alt="" loading="lazy" /></Link>; })}</div></section>
  </>;
}
