import { defineConfig } from 'astro/config';
import solid from '@astrojs/solid-js';

export default defineConfig({
  site: 'https://sleep.mugisus.me',
  integrations: [solid()],
  output: 'static',
});
