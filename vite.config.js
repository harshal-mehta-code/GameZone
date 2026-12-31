import { defineConfig } from 'vite';
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
const r = (p) => resolve(import.meta.dirname, p);
// Every folder with its own index.html is a game page, so a new game needs no line here.
const games = Object.fromEntries(readdirSync(r('.')).filter((d) => !['dist', 'node_modules', 'public', 'src', 'tests'].includes(d) && existsSync(r(`${d}/index.html`))).map((d) => [d, r(`${d}/index.html`)]));
export default defineConfig({
  worker: { format: 'es' },
  build: { target: 'safari16.4', chunkSizeWarningLimit: 1200, rolldownOptions: { input: { home: r('index.html'), ...games } } },
  server: { proxy: { '/elev': { target: 'https://s3.amazonaws.com', changeOrigin: true, rewrite: (p) => p.replace('/elev', '/elevation-tiles-prod/terrarium') } } },
});
