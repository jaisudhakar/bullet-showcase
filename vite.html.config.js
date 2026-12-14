import { readFileSync, writeFileSync, readdirSync, renameSync } from 'node:fs';
import { defineConfig } from 'vite';

// A readable folder build: index.html holds only markup, and the rest sits in
// css/, js/, fonts/ and images/, with readable (not minified) code. Run: npm run build:html
const OUT = 'dist-html';

// Apache / LiteSpeed (cPanel): correct file types, index page, compression and caching.
const HTACCESS = `DirectoryIndex index.html

<IfModule mod_mime.c>
  AddType text/javascript .js .mjs
  AddType text/css .css
  AddType image/webp .webp
  AddType image/svg+xml .svg
  AddType font/woff2 .woff2
  AddType font/woff .woff
</IfModule>

<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/css text/javascript application/javascript image/svg+xml
</IfModule>

<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType text/html "access plus 0 seconds"
  ExpiresByType text/css "access plus 7 days"
  ExpiresByType text/javascript "access plus 7 days"
  ExpiresByType image/webp "access plus 30 days"
  ExpiresByType font/woff2 "access plus 1 year"
</IfModule>
`;

const README = `BULLET 350 SHOWCASE
===================

index.html     the page markup only
css/style.css  all styles
js/app.js      all the code: the site's sections, animations, 3D scenes and engine
               sound, plus the libraries it uses (three.js, GSAP, Lenis)
fonts/         Saira font files
images/        all photos and the favicon
.htaccess      server settings for Apache / LiteSpeed (cPanel). It is a hidden file:
               keep it next to index.html.

HOST ON CPANEL
1. cPanel > File Manager > public_html (or a sub-folder for a sub-address).
2. Upload this zip there and choose Extract.
3. Open the extracted folder. Move everything inside it (index.html, css, js,
   fonts, images, .htaccess) up into public_html if the site should open at
   your main address. In File Manager > Settings, tick "Show Hidden Files"
   so you can see and move .htaccess too.
4. Open your address in a private window (or press Ctrl+F5) to skip old cached files.

Other hosts (Netlify Drop, GitHub Pages, Vercel) work the same: upload the folder.

ON YOUR COMPUTER
Run a small local server in this folder, for example:  npx serve .
or use the "Live Server" extension in VS Code. Double-clicking index.html
opens the page, but browsers block the 3D scenes on files opened from disk.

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
    // load the script the classic way, after the page is parsed
    let html = readFileSync(`${OUT}/index.html`, 'utf8');
    html = html
      .replace(/<script type="module" crossorigin src="\.\/js\/app\.js"><\/script>/, '<script defer src="./js/app.js"></script>')
      .replace(/\s*<link rel="modulepreload"[^>]*>/g, '')
      .replace(/<link rel="stylesheet" crossorigin /, '<link rel="stylesheet" ');
    writeFileSync(`${OUT}/index.html`, html);
    writeFileSync(`${OUT}/.htaccess`, HTACCESS);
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
        // a classic script (not a module): it runs on any server, whatever file type it reports for .js
        format: 'iife',
        entryFileNames: 'js/app.js',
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
