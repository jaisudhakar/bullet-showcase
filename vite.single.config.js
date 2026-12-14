import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// One self-contained HTML file: scripts, styles, fonts and every photo are inlined,
// so it opens with a double-click (no server needed). Run: npm run build:single
const OUT = 'dist-single';

const inlineImages = () => ({
  name: 'inline-public-images',
  apply: 'build',
  closeBundle() {
    const file = `${OUT}/index.html`;
    let html = readFileSync(file, 'utf8');
    for (const name of readdirSync('public/img')) {
      const uri = `data:image/webp;base64,${readFileSync(`public/img/${name}`).toString('base64')}`;
      html = html.split(`img/${name}`).join(uri);
    }
    writeFileSync(file, html);
  },
});

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [viteSingleFile(), inlineImages()],
  build: { target: 'es2020', outDir: OUT, assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 100_000 },
});
