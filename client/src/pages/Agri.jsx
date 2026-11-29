import { Link } from 'react-router-dom';
import { useSite } from '../site.js';
import '../styles/splash.css';

export default function Agri() {
  const { contact: C } = useSite();
  return <main className="agri-page">
    <img src="/brand/logo.png?v=3" alt="The Bulk Buyers" />
    <p className="eyebrow">Agri Global</p>
    <h1 className="display h-lg">Agriculture products, coming soon</h1>
    <p className="lead">Our online agriculture catalogue is being prepared. For bulk enquiries, contact us directly.</p>
    <div className="acts-row">
      <a className="btn" href={`https://wa.me/${C.whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp us</a>
      <a className="btn ghost" href={'mailto:' + C.email + '?subject=Agri%20Global%20enquiry'}>Email us</a>
    </div>
    <Link className="link" to="/welcome">Back to our businesses</Link>
  </main>;
}
