import { defineConfig } from 'astro/config';
import solid from '@astrojs/solid-js';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://sleep.mugisus.me',
  integrations: [solid()],
  vite: { plugins: [tailwindcss()] },
  output: 'static',
});
