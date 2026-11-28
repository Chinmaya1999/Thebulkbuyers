import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AGRI_URL, unsplash } from '../lib.js';
import { m, AnimatePresence, useReducedMotion } from '../components/motion.jsx';
import '../styles/splash.css';

const KEY = 'bb-business';
let picked = false; // fallback when the browser blocks sessionStorage
// The chooser is shown once per browser session; after picking apparel, "/" opens the store directly.
export const hasPickedStore = () => { try { return picked || sessionStorage.getItem(KEY) === 'apparel'; } catch { return picked; } };
const rememberStore = () => { picked = true; try { sessionStorage.setItem(KEY, 'apparel'); } catch { /* in-memory flag is enough */ } };

const EASE = [.22, .8, .2, 1];
const rise = (delay = 0) => ({ initial: { opacity: 0, y: 22 }, animate: { opacity: 1, y: 0 }, transition: { duration: .8, delay, ease: EASE } });

const BUSINESSES = [
  { id: 'apparel', name: 'Bulk Buyers', tag: 'Apparel', text: 'Wholesale garments, footwear, accessories and uniforms.', cta: 'Shop apparel', image: '/media/poster.jpg' },
  { id: 'agri', name: 'Agri Global', tag: 'Agriculture', text: 'Agriculture products supplied in bulk.', cta: 'View agri products', image: unsplash('photo-1500382017468-9049fed747ef', 1400) }
];

let introSeen = false; // coming back to the chooser skips the logo intro

export default function Splash() {
  const [intro, setIntro] = useState(!introSeen), reduce = useReducedMotion(), navigate = useNavigate();
  useEffect(() => { if (!intro) introSeen = true; }, [intro]);
  useEffect(() => { const t = setTimeout(() => setIntro(false), reduce ? 1200 : 2600); return () => clearTimeout(t); }, [reduce]);
  useEffect(() => { document.title = 'Bulk Buyers — Apparel & Agriculture in Bulk'; }, []);

  const choose = id => {
    if (id === 'apparel') { rememberStore(); scrollTo(0, 0); navigate('/'); }
    else if (AGRI_URL) location.assign(AGRI_URL);
    else navigate('/agri');
  };

  return <div className="splash">
    <AnimatePresence mode="wait">
      {intro
        ? <m.button key="intro" type="button" className="sp-intro" onClick={() => setIntro(false)} aria-label="Skip intro" exit={{ opacity: 0, y: -16 }} transition={{ duration: .45 }}>
          <m.img src="/brand/logo.png" alt="BBS Bulk Buyers" initial={reduce ? false : { opacity: 0, scale: .86 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1, ease: EASE }} />
          <m.span className="sp-name" {...rise(.5)}>The Bulk Buyers</m.span>
          <span className="sp-bar"><m.i initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: reduce ? 1.1 : 2.4, ease: 'easeInOut' }} /></span>
        </m.button>
        : <m.main key="choose" className="sp-choose" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .4 }}>
          <m.header {...rise()}><img src="/brand/logo.png" alt="BBS Bulk Buyers" /><p className="eyebrow">One group · Two businesses</p><h1>What are you looking for?</h1></m.header>
          <div className="sp-cards">
            {BUSINESSES.map((b, i) => <m.button key={b.id} type="button" className={'sp-card ' + b.id} onClick={() => choose(b.id)} {...rise(.15 + i * .12)}>
              <img src={b.image} alt="" />
              <span className="sp-body"><span className="sp-tag">{b.tag}</span><span className="sp-title">{b.name}</span><span className="sp-text">{b.text}</span><span className="sp-cta">{b.cta} →</span></span>
            </m.button>)}
          </div>
        </m.main>}
    </AnimatePresence>
  </div>;
}
