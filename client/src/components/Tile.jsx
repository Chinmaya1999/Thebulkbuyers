import { Link } from 'react-router-dom';
import { CUTOUTS, TILE_COLOURS } from '../catalog.js';
import { img, money } from '../lib.js';

export const artFor = p => CUTOUTS[p.sku] || { bg: TILE_COLOURS[(p.id || 0) % TILE_COLOURS.length] };
// The product picture on its colour block: the cut-out when there is one, otherwise the catalogue photo.
export function Art({ p, ratio = '4 / 5' }) {
  const a = artFor(p);
  return <span className="art" style={{ background: a.bg, aspectRatio: ratio }}>{a.src ? <img className="cut" src={a.src} alt={p.name} loading="lazy" /> : <img className="photo" src={img(p.image, 700)} alt={p.name} loading="lazy" />}</span>;
}
export default function Tile({ p }) {
  return <Link className="tile2" to={'/product?p=' + p.slug}><Art p={p} />
    <b className="n">{p.name}</b>
    <span className="row"><em>{money(p.price_min)}</em><small>{p.stock_qty ? `${p.stock_qty.toLocaleString('en-US')} ready` : 'Made to order'}</small></span></Link>;
}
