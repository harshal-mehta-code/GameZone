import { defineConfig } from 'vite';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
const r = (p) => resolve(import.meta.dirname, p);
export default defineConfig({
  worker: { format: 'es' },
  build: { target: 'safari16.4', chunkSizeWarningLimit: 1200, rolldownOptions: { input: { home: r('index.html'), wingbeat: r('wingbeat/index.html'), shadowcraft: r('shadowcraft/index.html'), marmalade: r('marmalade/index.html'), foldaway: r('foldaway/index.html'), sunchaser: r('sunchaser/index.html'), wallflower: r('wallflower/index.html'), moonpull: r('moonpull/index.html'), redqueen: r('redqueen/index.html') } } },
  server: { proxy: { '/elev': { target: 'https://s3.amazonaws.com', changeOrigin: true, rewrite: (p) => p.replace('/elev', '/elevation-tiles-prod/terrarium') } } },
});
