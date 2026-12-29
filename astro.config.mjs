import { defineConfig } from 'astro/config';

// The address is filled in by .github/workflows/deploy.yml, so links keep working
// at irijournal.github.io/portfolio now and on your own domain later.
export default defineConfig({
  devToolbar: { enabled: false },
});
