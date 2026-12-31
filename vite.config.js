import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { renderResume } from './src/resumePage.js';

/** Writes the résumé into resume.html, from the data the bricks are made of. */
const resumePage = {
  name: 'resume-page',
  transformIndexHtml(html) {
    if (!html.includes('<!-- resume -->')) return html;
    const path = new URL('./public/assets/resume.json', import.meta.url);
    const resume = renderResume(JSON.parse(readFileSync(path, 'utf8')));
    return html.replace('<!-- resume -->', () => resume);
  },
};

export default defineConfig({
  base: './',
  plugins: [resumePage],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: true,
    rolldownOptions: {
      input: ['index.html', 'resume.html'],
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/phaser/')) return 'phaser';
        },
      },
    },
  },
  server: {
    port: 8080,
    open: true,
  },
});
