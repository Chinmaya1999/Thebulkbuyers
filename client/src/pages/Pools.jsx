import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useAsync } from '../hooks.js';
import { dt, img, money2, num } from '../lib.js';
import { useToast } from '../toast.jsx';
import { Empty, Loading, Modal } from '../dashboard/ui.jsx';

function JoinModal({ pool, onClose, onSaved }) {
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const remaining = Math.max(0, pool.target_quantity - pool.reserved_quantity + pool.my_quantity);
  const submit = async e => {
    e.preventDefault(); setErr(''); setBusy(true);
    const form = Object.fromEntries(new FormData(e.target));
    try {
      const result = await api(`/pools/${pool.id}/join`, { method: 'POST', body: form });
      onSaved(result);
    } catch (error) { setErr(error.message); }
    finally { setBusy(false); }
  };
  return <Modal title={`Join pool — ${pool.product_name}`} onClose={onClose}>
    <p className="mute">MOQ target: {num(pool.target_quantity)} pcs · still needed: {remaining} pcs · deadline {dt(pool.deadline)}</p>
    <form className="form" onSubmit={submit}>
      <label>Your quantity<input name="quantity" type="number" min="1" max={remaining} defaultValue={pool.my_quantity || ''} required /></label>
      <label>Size / colour allocation<textarea name="allocation" rows="3" maxLength="1000" defaultValue={pool.my_allocation || ''} placeholder="Example: Black M ×40, Black L ×60" /></label>
      <p className="mute">No payment is taken while the pool is open. If the MOQ is reached, you’ll receive a separate order and invoice for your allocation.</p>
      <div className="form-err" role="alert">{err}</div>
      <button className="btn btn-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Reserve allocation'}</button>
    </form>
  </Modal>;
}

export default function Pools() {
  const [sp] = useSearchParams(), productSlug = sp.get('product') || '';
  const [selected, setSelected] = useState(null), [days, setDays] = useState('14'), [err, setErr] = useState('');
  const nav = useNavigate(), toast = useToast(), { user } = useAuth();
  const product = useAsync(() => productSlug ? api('/products/' + encodeURIComponent(productSlug)).then(x => x.product) : Promise.resolve(null), [productSlug]);
  const pools = useAsync(() => api('/pools' + (productSlug ? '?product=' + encodeURIComponent(productSlug) : '')), [productSlug]);
  const mine = useAsync(() => user?.role === 'buyer' ? api('/pools/mine') : Promise.resolve([]), [user?.id]);

  const create = async () => {
    if (!user) return nav('/login?next=' + encodeURIComponent('/pools?product=' + productSlug));
    if (user.role !== 'buyer') return setErr('Only buyer accounts can start or join a pool.');
    setErr('');
    try {
      const result = await api('/pools', { method: 'POST', body: { product_id: product.data.id, deadline_days: days } });
      toast('MOQ pool created — invite buyers to join');
      nav('/pools');
      pools.reload(); mine.reload();
      return result;
    } catch (error) { setErr(error.message); }
  };
  const joined = (pool, result) => {
    setSelected(null); pools.reload(); mine.reload();
    toast(result.filled ? 'MOQ reached — your separate order is ready' : `${num(result.reserved_quantity)} of ${num(result.target_quantity)} pcs reserved`);
  };

  return <section className="section"><div className="container" style={{ maxWidth: 1050 }}>
    <p className="eyebrow">Community sourcing</p>
    <h1 className="display h-lg" style={{ margin: '10px 0 8px' }}>MOQ pools</h1>
    <p className="lead" style={{ marginBottom: 24 }}>Combine buyer allocations to meet a manufacturer’s minimum order. No payment or order is created until the MOQ is reached; then each buyer gets a separate order and invoice.</p>
    {productSlug && (product.loading ? <Loading /> : product.error ? <p className="form-err" role="alert">{product.error.message}</p> : product.data && <>
      <div className="ocard" style={{ marginBottom: 18 }}>
        <div className="hd"><div className="who"><img className="thumb" src={img(product.data.image, 120)} alt="" /><div><h4>{product.data.name}</h4><small>{product.data.seller_company} · MOQ {num(product.data.moq)} pcs</small></div></div></div>
        {product.data.stock_qty > 0
          ? <p className="mute">This product has ready stock; order it directly instead of starting a production pool.</p>
          : <div className="foot"><label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>Pool deadline
            <select value={days} onChange={e => setDays(e.target.value)}><option value="7">7 days</option><option value="14">14 days</option><option value="21">21 days</option><option value="30">30 days</option></select>
          </label><button className="btn btn-primary btn-sm" onClick={create}>Start a pool</button></div>}
        <div className="form-err" role="alert">{err}</div>
      </div>
    </>)}

    {pools.loading && !pools.data ? <Loading /> : pools.error ? <p className="form-err" role="alert">{pools.error.message}</p> : pools.data?.length
      ? <div className="cards-list">{pools.data.map(pool => {
        const remaining = Math.max(0, pool.target_quantity - pool.reserved_quantity);
        const pct = Math.min(100, Math.round(pool.reserved_quantity / pool.target_quantity * 100));
        return <article className="ocard" key={pool.id}>
          <div className="hd"><div className="who"><Link to={'/product?p=' + pool.product_slug}><img className="thumb" src={img(pool.product_image, 120)} alt="" /></Link><div><h4>{pool.product_name}</h4><small>{pool.seller_company || 'Manufacturer'} · MOQ {num(pool.target_quantity)} pcs</small></div></div><b className="num">{pct}%</b></div>
          <div className="meta"><span><b>{num(pool.reserved_quantity)}</b> reserved</span><span><b>{remaining}</b> remaining</span><span>{num(pool.participant_count)} buyers</span><span>Closes {dt(pool.deadline)}</span></div>
          <div style={{ height: 7, borderRadius: 8, background: 'var(--line)', overflow: 'hidden', margin: '12px 0' }}><div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent)' }} /></div>
          <div className="foot"><span className="mute">{money2(pool.price_min)}–{money2(pool.price_max)} / pc once MOQ is met</span>
            {user?.role === 'buyer' ? <button className="b p" onClick={() => setSelected(pool)}>{pool.my_quantity ? `Update allocation (${num(pool.my_quantity)})` : 'Join pool'}</button>
              : <Link className="b p" to={'/login?next=' + encodeURIComponent('/pools')}>Sign in to join</Link>}
          </div>
        </article>;
      })}</div>
      : <Empty title="No open pools right now">{productSlug ? 'Start one above, then share it with other buyers.' : 'Open an apparel product and choose “Start or join an MOQ pool” to create the first pool.'}</Empty>}

    {user?.role === 'buyer' && <div className="dcard" style={{ marginTop: 28 }}>
      <h2 className="h-md">My pool allocations</h2>
      {mine.loading && !mine.data ? <Loading /> : mine.error ? <p className="form-err">{mine.error.message}</p> : mine.data?.length
        ? <div className="cards-list">{mine.data.map(x => <div className="ocard" key={x.id}>
          <div className="hd"><h4>{x.product_name}</h4><span className="pill" data-s={x.status}>{x.status}</span></div>
          <div className="meta"><span>My allocation <b>{num(x.my_quantity)} pcs</b></span><span>{num(x.reserved_quantity)} / {num(x.target_quantity)} reserved</span>{x.order_id && <Link className="link" to="/dashboard/orders">Order #{x.order_id}</Link>}</div>
        </div>)}</div>
        : <p className="mute">Your pool allocations will appear here.</p>}
    </div>}
    {selected && <JoinModal pool={{ ...selected, my_quantity: selected.my_quantity || 0, my_allocation: mine.data?.find(x => x.id === selected.id)?.my_allocation || '' }} onClose={() => setSelected(null)} onSaved={joined} />}
  </div></section>;
}
