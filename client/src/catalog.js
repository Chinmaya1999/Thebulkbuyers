// Look of the storefront: cut-out art for showcase styles and the colour scheme of each department.
const HOME = n => `/home/${n}.webp`, ART = n => `/art/${n}.webp`;
export const CUTOUTS = {
  'UNT-HOD-010': { src: HOME('mandala'), bg: '#FFB800' }, 'UNT-HOD-016': { src: HOME('galaxy'), bg: '#C6D8FF' }, 'UNT-HOD-012': { src: HOME('soul'), bg: '#FF4F12' },
  'UNT-CAP-013': { src: HOME('cosmic'), bg: '#FF4F12' }, 'UNT-CAP-012': { src: HOME('pink'), bg: '#001B4D' }, 'UNT-CAP-009': { src: HOME('bucket'), bg: '#FFB800' },
  'UNT-TEE-018': { src: ART('tee18'), bg: '#0B57FF' }, 'UNT-TEE-017': { src: ART('tee17'), bg: '#FFB800' }, 'UNT-TEE-016': { src: ART('tee16'), bg: '#C6D8FF' },
  'UNT-TEE-015': { src: ART('tee15'), bg: '#FF4F12' }, 'UNT-TEE-013': { src: ART('tee13'), bg: '#0B57FF' }, 'UNT-TEE-012': { src: ART('tee12'), bg: '#001B4D' }
};
export const TILE_COLOURS = ['#FFB800', '#0B57FF', '#FF4F12', '#C6D8FF', '#001B4D'];
export const isDark = c => c === '#0B57FF' || c === '#001B4D';

export const DEPARTMENTS = [
  { id: 'mens', slug: 'men', name: 'Men', bg: '#FFB800', art: ART('men'), blurb: 'From plain T-shirts to sherwanis, in any quantity you name.' },
  { id: 'womens', slug: 'women', name: 'Women', bg: '#C6D8FF', art: ART('women'), blurb: 'Sarees, dresses, denim and workwear for shops and brands.' },
  { id: 'kids', slug: 'kids', name: 'Kids & baby', bg: '#0B57FF', art: ART('kids'), blurb: 'Newborn sets to school uniforms, sized and packed for retail.' },
  { id: 'footwear', slug: 'footwear', name: 'Footwear', bg: '#FFB800', art: ART('footwear'), blurb: 'Sneakers, school shoes, sandals and boots in full size runs.' },
  { id: 'sportswear', slug: 'sportswear', name: 'Sportswear', bg: '#C6D8FF', art: ART('sportswear'), blurb: 'Team kits, gym wear and track sets for clubs and schools.' },
  { id: 'winter', slug: 'winter', name: 'Winter', bg: '#FFB800', art: ART('winter'), blurb: 'Jackets, knitwear and thermals, ordered ahead of the season.' },
  { id: 'innerwear', slug: 'innerwear', name: 'Innerwear', bg: '#FF4F12', art: ART('innerwear'), blurb: 'Everyday basics and sleepwear by the carton.' }
];
