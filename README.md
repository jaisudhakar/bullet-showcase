# Bullet 350 Showcase

A one-page, scroll-driven showroom for the Bullet 350. It follows the idea of
[ktm-bikeville-showcase](https://github.com/alagappan567/ktm-bikeville-showcase):
scrolling is walking in, and every section fills one screen.

`Vite` · `Vanilla JS` · `GSAP + ScrollTrigger` · `Lenis` · `Plain CSS` · `Web Audio`

## The page in one scroll

| # | Section | What happens |
|---|---|---|
| 0 | Preloader | A heartbeat line and a counter while the first photo and fonts load. |
| 1 | Hero | The bike sits dark on a night road. Scroll, and the lamp comes on, the road runs and four messages swap. |
| 2 | Configurator | Pick a trim (price changes), one of five paints, and a Studio / Sunset / Night light. A gold "350" rises behind the bike. Drag to swing it. |
| 3 | Heritage | 1932 → 1955 → 1994 → 2023 → now, sliding sideways as you scroll down. |
| 4 | Offers band | A leaning marquee that speeds up when you scroll fast. |
| 5 | Trims | Three leaning doors: Military, Standard, Black Gold. Open one and the bike comes out in colour. |
| 6 | Anatomy | The camera walks over the photo: headlamp, tank, engine, exhaust, brake, seat. |
| 7 | Thump | Press Start: a single-cylinder engine is synthesised live in the browser. Hold to rev; the tacho and the letters follow every beat. |
| 8 | Rides | A drag-to-spin wheel of ride routes from Chennai. |
| 9 | Own it | EMI calculator and a test-ride booking form. |
| 10 | Footer | The bike rides in and uncovers the headline. Point at the button for a wheelie. |

## Run it

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

The build in `dist/` uses relative paths, so it can go straight to GitHub Pages,
Netlify or any static host.

## Where things live

| Path | What |
|---|---|
| `src/data.js` | All copy, prices, specs, trims, paints, routes, address. Change content here. |
| `src/modules/` | One file per section, plus `env.js` (helpers) and `stretch.js` (headline letters). |
| `src/styles/` | `base.css` (tokens, type, buttons), then `top`, `middle`, `bottom` in page order. |
| `public/img/` | Bike photos. `bullet-*.webp` are the five paints, `detail-*.webp` are close crops. |

## About the photos

The two supplied photos already had transparent backgrounds. The four extra
paints (maroon, red, green, gunmetal) were made from the black-and-gold photo by
recolouring only the tank, side panels and mudguards, keeping the original
reflections, pinstripes and badges.

## Before you publish

- Prices, specs and offers are **indicative placeholders**. Check them against
  the current price list.
- The showroom address, phone and email in `src/data.js` are placeholders.
- The booking form has no backend: bookings are kept in the visitor's browser
  (`localStorage`). Connect it to a form service or your own API before going live.
- Bullet and Royal Enfield are trademarks of their owner. If this is not an
  official dealer site, keep the footer note that says so.

## Accessibility and speed

- Works with keyboard: radio groups take arrow keys, the route wheel takes ←/→,
  the throttle takes a held Space.
- `prefers-reduced-motion` shows the finished state of every animation.
- Phones keep native scrolling; Lenis smooth scroll runs only on mouse devices.
- The engine stops when its section leaves the screen or the tab is hidden.
