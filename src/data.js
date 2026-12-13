// All content for the page lives here, so copy and numbers can change in one place.
// Prices and specs are indicative: confirm them with the showroom before you publish.

export const NAV = [
  { id: 'home', label: 'Home' },
  { id: 'bike', label: 'Bike' },
  { id: 'heritage', label: 'Heritage' },
  { id: 'trims', label: 'Trims' },
  { id: 'anatomy', label: 'Anatomy' },
  { id: 'thump', label: 'Thump' },
  { id: 'rides', label: 'Rides' },
  { id: 'own', label: 'Own it' },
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

// `hex` paints the swatch; `src` is the photo with that paint.
export const FINISHES = [
  { id: 'black-gold', name: 'Black & Gold', hex: '#0d0d0d', ring: '#c9a14a', src: 'img/bullet-black-gold.webp' },
  { id: 'maroon', name: 'Maroon', hex: '#5e0f14', src: 'img/bullet-maroon.webp' },
  { id: 'signal-red', name: 'Signal Red', hex: '#8f1612', src: 'img/bullet-military-red.webp' },
  { id: 'forest', name: 'Forest Green', hex: '#1b3d27', src: 'img/bullet-forest.webp' },
  { id: 'gunmetal', name: 'Gunmetal', hex: '#4a5153', src: 'img/bullet-battleship.webp' },
];

export const LIGHTS = [
  { id: 'studio', name: 'Studio' },
  { id: 'sunset', name: 'Sunset' },
  { id: 'night', name: 'Night' },
];

export const HERITAGE = [
  {
    year: '1932',
    title: 'A name is born',
    text: 'The Enfield works in Redditch, England, shows a new single-cylinder machine and calls it the Bullet.',
    img: 'img/detail-badge.webp',
  },
  {
    year: '1955',
    title: 'Madras',
    text: 'Enfield India is set up in Madras to build Bullets for the Indian Army. The bike never really leaves.',
    img: 'img/detail-engine.webp',
  },
  {
    year: '1994',
    title: 'New hands',
    text: 'The Eicher group takes over, and the company becomes Royal Enfield Motors. The Bullet stays in the line-up.',
    img: 'img/detail-tank.webp',
  },
  {
    year: '2023',
    title: 'The new thump',
    text: 'A new Bullet 350 arrives on the J-series engine. Smoother, quieter at the bars, the same beat underneath.',
    img: 'img/detail-headlight.webp',
  },
  {
    year: 'Now',
    title: 'Your turn',
    text: 'Ninety years on, the shape is the same: round lamp, long tank, pinstripes, and one big cylinder.',
    img: 'img/detail-wheel.webp',
  },
];

// Anatomy hotspots: x and y are shares (0 to 1) of the photo bullet-black-gold.webp.
export const PARTS = [
  { id: 'lamp', x: 0.795, y: 0.275, zoom: 2.1, name: 'Headlamp', text: 'Round lamp in a chrome bezel. The face everyone knows.' },
  { id: 'tank', x: 0.535, y: 0.345, zoom: 1.9, name: 'Tank', text: '13 litres, with pinstripes and the wing badge on each side.' },
  { id: 'engine', x: 0.52, y: 0.6, zoom: 1.9, name: 'Engine', text: '349 cc single, air-oil cooled. 20.2 hp and 27 Nm, low and early.' },
  { id: 'exhaust', x: 0.2, y: 0.79, zoom: 1.8, name: 'Exhaust', text: 'A long chrome silencer. The last stop of the thump.' },
  { id: 'brake', x: 0.85, y: 0.77, zoom: 1.9, name: 'Front brake', text: '300 mm disc, ABS as standard. Rear disc on Standard and Black Gold.' },
  { id: 'seat', x: 0.25, y: 0.36, zoom: 1.8, name: 'Seat', text: 'One long ribbed seat, 805 mm off the ground. Room for two.' },
];

export const RIDES = [
  { name: 'ECR to Puducherry', km: 150, hours: '3 h', season: 'Nov – Feb', path: 'M10 80 C 40 70, 50 40, 80 42 S 130 20, 150 12', note: 'Sea on your left, filter coffee at the end.' },
  { name: 'Yelagiri hills', km: 230, hours: '5 h', season: 'All year', path: 'M10 70 C 40 80, 60 30, 80 50 S 110 70, 120 40 S 140 10, 150 18', note: '14 hairpins, each with a name board.' },
  { name: 'Kodaikanal', km: 530, hours: '10 h', season: 'Mar – Jun', path: 'M10 20 C 30 60, 70 10, 90 50 S 120 90, 150 70', note: 'Plains at dawn, mist by afternoon.' },
  { name: 'Coorg via Mysuru', km: 520, hours: '10 h', season: 'Oct – Mar', path: 'M10 60 C 40 20, 60 80, 90 40 S 130 50, 150 22', note: 'Coffee estates and wet, twisty roads.' },
  { name: 'Manali to Leh', km: 430, hours: '2 days', season: 'Jun – Sep', path: 'M10 85 L 35 60 L 55 70 L 80 30 L 100 45 L 125 15 L 150 25', note: 'The ride every Bullet is asked about.' },
  { name: 'Spiti loop', km: 650, hours: '5 days', season: 'Jun – Sep', path: 'M20 50 C 20 10, 80 10, 90 30 S 150 40, 140 70 S 40 95, 20 50', note: 'Thin air, the engine pulls on anyway.' },
];

export const OFFERS = [
  'Easy EMI from ₹4,999 a month',
  'Free first service',
  'Genuine accessories',
  'Test rides seven days a week',
  'Exchange your old bike',
];

export const SHOWROOM = {
  name: 'Bullet Showcase',
  address: ['Anna Salai', 'Chennai', 'TN 600002'],
  hours: [['Mon – Sat', '9:30 am – 8 pm'], ['Sunday', '10 am – 6 pm']],
  email: 'hello@bulletshowcase.in',
  phone: '+91 44 0000 0000',
};

export const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
