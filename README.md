# Bullet 350 Showcase

A one-page, scroll-driven showroom for the Bullet 350, laid out like
[ktm-bikeville-showcase](https://github.com/alagappan567/ktm-bikeville-showcase):
you walk in from the street, pick a bike from the line-up, build it, walk the
gallery and book a ride. Bullet maroon and gold stand in for KTM orange.

`Vite` · `Vanilla JS` · `three.js` · `GSAP + ScrollTrigger` · `Lenis` · `Plain CSS` · `Web Audio`

## The page in one scroll

| # | Section | What happens |
|---|---|---|
| 0 | Preloader | A heartbeat line and a counter while the first photo and fonts load. |
| 1 | Walk in | The showroom at night after rain. Scroll and you walk through the glass doors; "Join the thumping club" waits inside. |
| 2 | Choose your Bullet | Five paints ride onto a lit stage in 3D. Point at one to light it; click to configure it. On phones, swipe or use the arrows. |
| 3 | Configurator | Trim (price changes), five paint swatches, Studio / Sunset / Night light, a 3D "350" behind the bike. Drag to swing it. |
| 4 | Gallery | A 3D corridor you scroll down: a road, murals, the "Ridden by heart" sign and four rooms (1932, Madras, Road, Hills) with posters, framed photos and bikes on plinths. Tabs jump to a room. |
| 5 | Offers band | A leaning maroon marquee that speeds up when you scroll fast. |
| 6 | Trims | Three slanted doors: Military, Black Gold, Standard. Open one for its price and features. |
| 7 | Engineering | An exploded view of the bike; part labels appear one by one. On phones the view pans to each part. |
| 8 | Thump | Press Start: a single-cylinder engine is synthesised live. Hold to rev; the tacho and letters follow every beat. |
| 9 | Rider reels | A wheel of vertical reels that plays itself. Open one full screen: tap to skip, hold to pause, "See it" opens the matching paint. |
| 10 | Trade | EMI calculator and a test-ride booking form with a trade-in option. |
| 11 | Footer | A maroon plate; the bike rides in and uncovers "Born in 1932. Still thumping." |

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
| `src/data.js` | All copy, prices, specs, trims, paints, gallery rooms, reels, part labels, address. Change content here. |
| `src/modules/` | One file per section. `three-kit.js` holds the shared 3D helpers; `env.js` small DOM helpers. |
| `src/styles/` | `base.css` (tokens, type, buttons, header), then `top`, `middle`, `bottom` in page order. |
| `public/img/` | `bullet-*.webp` five paints (configurator), `lineup-*.webp` smaller cuts for the 3D scenes, `hero-*`, `showroom-*`, `engineering-*`, `reel-*` backgrounds. |

## About the photos

- The two supplied bike photos already had transparent backgrounds. The other
  paints were made from the black-and-gold photo by recolouring the tank, side
  panels and mudguards only.
- The showroom outside and inside, the exploded engineering view and two rider
  reels (coast, mountain pass) are **AI-generated**. The other two reels are
  crops of the showroom pictures. Swap in real photos when you have them: keep
  the same file names and sizes, and for `engineering-exploded.webp` move the
  dots in `ENGINEERING` (`src/data.js`, a 1000 × 565 grid) onto the new parts.

## Before you publish

- Prices, specs, offers, the Forest Green and Gunmetal paints, the showroom
  address, phone and email are **placeholders**. Check them in `src/data.js`.
- The booking form has no backend: bookings are kept in the visitor's browser
  (`localStorage`). Connect it to a form service or your own API before going live.
- Bullet and Royal Enfield are trademarks of their owner. If this is not an
  official dealer site, keep the footer note that says so.

## Accessibility and speed

- Works with keyboard: radio groups take arrow keys, the reels take ←/→, the
  viewer takes ←/→, Space and Esc, the throttle takes a held Space.
- `prefers-reduced-motion` turns off pinning and plays no animation.
- If WebGL is missing, the line-up and gallery fall back to plain lists.
- 3D scenes only render while on screen. Phones keep native scrolling; Lenis
  smooth scroll runs only on mouse devices.
- The engine stops when its section leaves the screen or the tab is hidden.
