// All content for the page lives here, so copy and numbers can change in one place.
// Prices and specs are indicative: confirm them with the showroom before you publish.

// `also` lists other sections that light up the same link.
export const NAV = [
  { id: 'home', label: 'Home' },
  { id: 'bikes', label: 'Bikes', also: ['bike'] },
  { id: 'gallery', label: 'Gallery' },
  { id: 'trims', label: 'Trims' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'thump', label: 'Thump' },
  { id: 'reels', label: 'Reels' },
  { id: 'own', label: 'Trade' },
  { id: 'contact', label: 'Contact' },
];

export const SPECS = [
  ['Engine', '349 cc, single-cylinder, air-oil cooled'],
  ['Power', '20.2 hp @ 6,100 rpm'],
  ['Torque', '27 Nm @ 4,000 rpm'],
  ['Gearbox', '5-speed'],
  ['Kerb weight', '195 kg'],
  ['Fuel tank', '13 L'],
  ['Seat height', '805 mm'],
  ['Wheels', '19" front / 18" rear, spoked'],
];

export const TRIMS = [
  {
    id: 'military',
    name: 'Military',
    price: 174000,
    line: 'The plain one. One colour, no fuss, all thump.',
    features: ['Single-channel ABS', 'Rear drum brake', 'Solid tank colour'],
    finish: 'signal-red',
  },
  {
    id: 'standard',
    name: 'Standard',
    price: 197000,
    line: 'The one your uncle rode, with brakes he never had.',
    features: ['Dual-channel ABS', 'Rear disc brake', 'Tank pinstripes'],
    finish: 'maroon',
  },
  {
    id: 'black-gold',
    name: 'Black Gold',
    price: 216000,
    line: 'Gloss black, gold lines, and every eye on the street.',
    features: ['Dual-channel ABS', 'Rear disc brake', 'Gold pinstripes and badges'],
    finish: 'black-gold',
  },
];

// `hex` paints the swatch; `src` is the photo with that paint, `lineup` a smaller cut for the 3D rooms.
// `trim` is the trim that paint comes on, which sets the price shown with it.
export const FINISHES = [
  { id: 'signal-red', name: 'Signal Red', hex: '#8f1612', trim: 'military', src: 'img/bullet-military-red.webp', lineup: 'img/lineup-military-red.webp' },
  { id: 'forest', name: 'Forest Green', hex: '#1b3d27', trim: 'standard', src: 'img/bullet-forest.webp', lineup: 'img/lineup-forest.webp' },
  { id: 'black-gold', name: 'Black & Gold', hex: '#0d0d0d', ring: '#c9a14a', trim: 'black-gold', src: 'img/bullet-black-gold.webp', lineup: 'img/lineup-black-gold.webp' },
  { id: 'maroon', name: 'Maroon', hex: '#5e0f14', trim: 'standard', src: 'img/bullet-maroon.webp', lineup: 'img/lineup-maroon.webp' },
  { id: 'gunmetal', name: 'Gunmetal', hex: '#4a5153', trim: 'military', src: 'img/bullet-battleship.webp', lineup: 'img/lineup-battleship.webp' },
];

export const LIGHTS = [
  { id: 'studio', name: 'Studio' },
  { id: 'sunset', name: 'Sunset' },
  { id: 'night', name: 'Night' },
];

// Rooms of the gallery corridor, in walking order. `bike` is the paint on the plinth.
export const ROOMS = [
  {
    id: '1932', tab: '1932', poster: '1932', sub: 'A name is born',
    text: 'The Enfield works in Redditch, England, shows a new single and calls it the Bullet.',
    photo: 'img/detail-badge.webp', caption: 'The wing badge', bike: 'gunmetal',
  },
  {
    id: '1955', tab: 'Madras', poster: 'Madras', sub: '1955 · Built here',
    text: 'Enfield India opens in Madras to build Bullets for the army. The bike never leaves.',
    photo: 'img/detail-engine.webp', caption: 'The long-stroke single', bike: 'signal-red',
  },
  {
    id: 'road', tab: 'Road', poster: 'Road', sub: 'Every highway, every day',
    text: 'Coast roads, ghat roads, the commute. The same steady beat at 80 km/h.',
    photo: 'img/reel-coast.webp', caption: 'ECR at sunrise', bike: 'maroon',
  },
  {
    id: 'hills', tab: 'Hills', poster: 'Hills', sub: 'Thin air, same thump',
    text: 'From the Nilgiris to Ladakh, it pulls from low revs and keeps going.',
    photo: 'img/reel-pass.webp', caption: 'Up to the pass', bike: 'forest',
  },
];

// Rider reels: still photos played as short slow-moving clips.
export const REELS = [
  { id: 'coast', src: 'img/reel-coast.webp', tag: 'Open road', secs: 12, title: 'Sea on the left', place: 'ECR, Chennai', text: 'Out before sunrise, back for breakfast. Third gear, 60 km/h and the sea for company.', match: 'black-gold' },
  { id: 'pass', src: 'img/reel-pass.webp', tag: 'Mountains', secs: 15, title: 'Thin air, same thump', place: 'Ladakh', text: 'Hairpin after hairpin above 4,000 m. The single pulls from low revs and never sounds bothered.', match: 'maroon' },
  { id: 'showroom', src: 'img/reel-showroom.webp', tag: 'Up close', secs: 10, title: 'Lined up, lit up', place: 'Anna Salai showroom', text: 'Every paint on the floor, every one with a key in it. Pick one and take it round the block.', match: 'forest' },
  { id: 'night', src: 'img/reel-night.webp', tag: 'After hours', secs: 9, title: 'Rain on the forecourt', place: 'Anna Salai', text: 'Closing time after a monsoon shower. Chrome, wet tarmac and a row of round lamps.', match: 'signal-red' },
];

// Engineering labels. Coordinates are in the 1000 × 565 box of engineering-exploded.webp:
// (x, y) is the part, (lx, ly) is where the label sits.
export const ENGINEERING = [
  { name: 'Headlamp', spec: 'Round, chrome bezel', x: 735, y: 115, lx: 850, ly: 50 },
  { name: 'Fuel tank', spec: '13 litres', x: 537, y: 150, lx: 590, ly: 40 },
  { name: 'Sprung seat', spec: '805 mm, room for two', x: 368, y: 140, lx: 330, ly: 46 },
  { name: 'Spoked wheels', spec: '19" front / 18" rear', x: 813, y: 385, lx: 890, ly: 470 },
  { name: '349 cc engine', spec: '20.2 hp · 27 Nm', x: 485, y: 285, lx: 690, ly: 525 },
  { name: 'Front forks', spec: '41 mm telescopic', x: 684, y: 250, lx: 880, ly: 250 },
  { name: 'Exhaust', spec: 'Long chrome silencer', x: 300, y: 395, lx: 200, ly: 300 },
];

export const OFFERS = [
  'Easy EMI from ₹4,999 a month',
  'Exchange bonus up to ₹10,000',
  'Free first service',
  'Genuine accessories',
  'Test rides seven days a week',
];

export const SHOWROOM = {
  name: 'Bullet Showcase',
  address: ['Anna Salai', 'Chennai', 'TN 600002'],
  hours: [['Mon – Sat', '9:30 am – 8 pm'], ['Sunday', '10 am – 6 pm']],
  email: 'hello@bulletshowcase.in',
  phone: '+91 44 0000 0000',
};

export const finishById = (id) => FINISHES.find((f) => f.id === id);
export const trimById = (id) => TRIMS.find((t) => t.id === id);
export const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
