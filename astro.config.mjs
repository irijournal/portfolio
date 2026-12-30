import { defineConfig } from 'astro/config';

// Netlify says where the site lives while it builds it. For GitHub Pages, .github/workflows/deploy.yml fills it in.
// So links keep working at every address, and on your own domain later.
export default defineConfig({
  site: process.env.NETLIFY ? process.env.URL : undefined,
  devToolbar: { enabled: false },
});
