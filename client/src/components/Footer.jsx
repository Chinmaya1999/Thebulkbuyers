import { Link } from 'react-router-dom';
import { useSite } from '../site.js';
import { Logo } from './Header.jsx';
import { useToast } from '../toast.jsx';
import { DEPARTMENTS } from '../catalog.js';

const Col = ({ title, links }) => <div><h5>{title}</h5><ul>{links.map(([to, label]) => <li key={label}>{/^(https?|tel|mailto):/.test(to) ? <a href={to}>{label}</a> : <Link to={to}>{label}</Link>}</li>)}</ul></div>;

export default function Footer() {
  const toast = useToast(), { contact: C, footer: F } = useSite();
  return <><footer className="footer">
    <div className="fgrid">
      <div><Logo /><p className="legal">{F.legal.split('\n').map((l, i) => <span key={i}>{i > 0 && <br />}{l}</span>)}</p></div>
      <Col title="Shop" links={[['/shop', 'All collections'], ['/new-arrivals', 'New arrivals'], ['/deals', 'Wholesale deals'], ['/pools', 'MOQ pools'], ['/categories', 'All categories']]} />
      <Col title="Departments" links={DEPARTMENTS.map(d => ['/department/' + d.slug, d.name])} />
      <Col title="For business" links={[['/register?role=buyer', 'Create business account'], ['/quick-order', 'Quick order by SKU or CSV'], ['/quote', 'Request a quotation'], ['/dashboard/orders', 'Track an order']]} />
      <Col title="Company" links={[['/about', 'About'], ['/contact', 'Contact'], ['/welcome', 'Our businesses'], ['https://bulkbuyers.in', 'Corporate site'], ['tel:' + C.phone.replace(/\s/g, ''), C.phone], ['mailto:' + C.email, 'Email us']]} />
      <div className="news"><h5>{F.newsletterTitle}</h5><p>{F.newsletterText}</p>
        <form onSubmit={e => { e.preventDefault(); toast('Thanks — we’ll be in touch'); e.target.reset(); }}><input type="email" required placeholder="Business email" aria-label="Business email" /><button type="submit">Subscribe</button></form></div>
    </div>
    <div className="fbot">© {new Date().getFullYear()} Bulk Buyers. All rights reserved.</div>
  </footer>
  <a className="wa" href={`https://wa.me/${C.whatsapp}`} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm5.2 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1.1.1-3.6-.9-3-1.3-4.9-4.4-5.1-4.6-.1-.2-1.2-1.6-1.2-3s.8-2.1 1-2.4c.3-.3.6-.3.8-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.3.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.4.1.6-.1l.8-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.1.1.6-.1 1.1z" /></svg></a></>;
}
