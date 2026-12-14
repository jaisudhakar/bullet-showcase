import { readFileSync, writeFileSync, readdirSync, renameSync } from 'node:fs';
import { defineConfig } from 'vite';

// A readable folder build: index.html holds only markup, and the rest sits in
// css/, js/, fonts/ and images/, with readable (not minified) code. Run: npm run build:html
const OUT = 'dist-html';

const README = `BULLET 350 SHOWCASE
===================

index.html        the page markup only
css/style.css     all styles
js/app.js         the site's own code (sections, animations, 3D scenes, engine sound)
js/vendor.js      libraries: three.js, GSAP + ScrollTrigger, Lenis
fonts/            Saira font files
images/           all photos and the favicon

HOW TO OPEN
Upload the whole folder to any web host (Netlify Drop, GitHub Pages, Vercel,
cPanel...). To view it on your computer, run a small local server in this folder:

    npx serve .

or use the "Live Server" extension in VS Code.
Double-clicking index.html will NOT work: browsers block JavaScript modules
and 3D textures on pages opened straight from disk.

EDITING
Text and prices are in js/app.js (search for the text you want to change).
Colours are the variables at the top of css/style.css (--maroon, --gold...).
To change a photo, replace the file in images/ with one of the same name and size.
`;

const tidy = () => ({
  name: 'tidy-folders',
  apply: 'build',
  closeBundle() {
    // public/img is copied as img/: call it images/ and update every path to it
    renameSync(`${OUT}/img`, `${OUT}/images`);
    const names = readdirSync(`${OUT}/images`);
    const files = ['index.html', 'css/style.css', ...readdirSync(`${OUT}/js`).map((f) => `js/${f}`)];
    for (const f of files) {
      let text = readFileSync(`${OUT}/${f}`, 'utf8');
      const up = f.startsWith('css/') ? '../' : ''; // CSS paths are relative to css/
      for (const n of names) text = text.split(`img/${n}`).join(`${up}images/${n}`);
      writeFileSync(`${OUT}/${f}`, text);
    }
    writeFileSync(`${OUT}/README.txt`, README);
  },
});

export default defineConfig({
  base: './',
  plugins: [tidy()],
  build: {
    target: 'es2020',
    outDir: OUT,
    minify: false,
    cssMinify: false,
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
    chunkSizeWarningLimit: 5000,
    rollupOptions: {
      output: {
        entryFileNames: 'js/app.js',
        chunkFileNames: 'js/[name].js',
        manualChunks: (id) => (id.includes('node_modules') ? 'vendor' : undefined),
        assetFileNames: (a) => {
          const n = a.names?.[0] ?? a.name ?? '';
          if (n.endsWith('.css')) return 'css/style.css';
          if (/\.(woff2?|ttf|otf)$/.test(n)) return 'fonts/[name][extname]';
          return 'images/[name][extname]';
        },
      },
    },
  },
});
