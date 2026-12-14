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

const CHECK_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>Bullet Showcase: file check</title>
    <link rel="stylesheet" href="css/check.css" />
    <script defer src="js/check.js"></script>
  </head>
  <body>
    <main>
      <h1>File check</h1>
      <p>Tests every file the site needs, from this server. Red rows say what went wrong.</p>
      <p class="summary" data-summary>Checking…</p>
      <table>
        <thead><tr><th>File</th><th>Result</th><th>Status</th><th>Type the server sends</th><th>Size</th><th></th></tr></thead>
        <tbody data-rows></tbody>
      </table>
      <p><a href="index.html">← Back to the site</a></p>
    </main>
  </body>
</html>
`;

const CHECK_CSS = `body { margin: 0; font: 15px/1.5 system-ui, sans-serif; background: #f4f1ec; color: #1a1714; }
main { max-width: 1040px; margin: 0 auto; padding: 32px 20px 60px; }
h1 { margin: 0 0 4px; color: #7a1219; }
.summary { font-weight: 700; font-size: 18px; }
.summary.ok { color: #1d7a3a; } .summary.bad { color: #b3141c; }
table { width: 100%; border-collapse: collapse; background: #fff; }
th, td { padding: 8px 10px; border-bottom: 1px solid #e6e0d6; text-align: left; vertical-align: middle; }
th { background: #1a1714; color: #fff; font-weight: 600; }
tr.ok td:nth-child(2) { color: #1d7a3a; font-weight: 700; }
tr.warn td:nth-child(2) { color: #a35f00; font-weight: 700; }
tr.bad { background: #fdecec; } tr.bad td:nth-child(2) { color: #b3141c; font-weight: 700; }
td img { height: 34px; display: block; }
code { font-size: 13px; }
`;

const CHECK_JS = `
const TYPES = { css: 'text/css', js: 'javascript', webp: 'image/webp', svg: 'image/svg', woff2: 'font' };
const rows = document.querySelector('[data-rows]');
const kb = (n) => (n ? (n / 1024).toFixed(0) + ' KB' : '–');

function why(status, type, ext, decoded) {
  if (status === 0) return 'Blocked or no response (hotlink protection, firewall or offline)';
  if (status === 404) return 'Missing: the file is not on the server at this path (check the folder and the exact file name)';
  if (status === 403) return 'Forbidden: check file permissions (644) and hotlink protection in cPanel';
  if (status >= 300 && status < 400) return 'Redirected: the server sends this file somewhere else';
  if (status !== 200) return 'Server error ' + status;
  if (type.includes('text/html')) return 'The server sent a web page instead of the file (usually a missing file or a redirect)';
  if (decoded === false) return 'The file arrived but the browser cannot show it (damaged upload: upload it again)';
  if (!type.includes(TYPES[ext] || '')) return 'Loads, but with the wrong type: make sure .htaccess was uploaded';
  return '';
}

async function check(path) {
  const ext = path.split('.').pop();
  const tr = document.createElement('tr');
  rows.appendChild(tr);
  let status = 0, type = '', size = 0, decoded = null;
  try {
    const r = await fetch(path + '?check=' + Date.now(), { cache: 'no-store' });
    status = r.status;
    type = r.headers.get('content-type') || '';
    const blob = await r.blob();
    size = blob.size;
    if (ext === 'webp' || ext === 'svg') {
      decoded = await new Promise((done) => {
        const img = new Image();
        img.onload = () => done(true);
        img.onerror = () => done(false);
        img.src = URL.createObjectURL(blob);
      });
    }
  } catch (e) { status = 0; }
  const problem = why(status, type, ext, decoded);
  const warnOnly = problem.startsWith('Loads, but');
  tr.className = !problem ? 'ok' : warnOnly ? 'warn' : 'bad';
  const preview = decoded ? '<img src="' + path + '" alt="" />' : '';
  tr.innerHTML = '<td><code>' + path + '</code></td><td>' + (problem || 'OK') + '</td><td>' + (status || '–') +
    '</td><td><code>' + (type || '–') + '</code></td><td>' + kb(size) + '</td><td>' + preview + '</td>';
  return !problem || warnOnly;
}

(async () => {
  const results = [];
  for (const f of FILES) results.push(await check(f));
  const bad = results.filter((ok) => !ok).length;
  const s = document.querySelector('[data-summary]');
  s.className = 'summary ' + (bad ? 'bad' : 'ok');
  s.textContent = bad
    ? bad + ' of ' + FILES.length + ' files have a problem. The red rows say what to fix.'
    : 'All ' + FILES.length + ' files load correctly from this server.';
})();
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
5. Open  your-address/check.html  to test every file from your server.
   Green means fine. Red rows name the file and say what to fix.

Other hosts (Netlify Drop, GitHub Pages, Vercel) work the same: upload the folder.

ON YOUR COMPUTER
Double-click index.html: the whole site opens and every picture shows,
loaded from the images/ folder. Browsers don't let a page opened from disk
hand its pictures to the 3D engine, so in that case the bikes and photos in
the line-up and gallery are drawn as plain images in the same 3D space.
On a web server the full 3D version (mirror-floor reflections) is used.
For the full version on your computer, run a small local server in this
folder, for example:  npx serve .  or the "Live Server" extension in VS Code.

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
    // check.html: open it on the server to test every file the site needs
    const needed = [
      'css/style.css', 'js/app.js',
      ...readdirSync(`${OUT}/fonts`).map((f) => `fonts/${f}`),
      ...names.map((n) => `images/${n}`),
    ];
    writeFileSync(`${OUT}/check.html`, CHECK_HTML);
    writeFileSync(`${OUT}/css/check.css`, CHECK_CSS);
    writeFileSync(`${OUT}/js/check.js`, `const FILES = ${JSON.stringify(needed, null, 2)};\n${CHECK_JS}`);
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
