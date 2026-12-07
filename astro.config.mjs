import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://sendoukm.github.io',
  // Garde les URL historiques : /pages/contact.html, /pages/projets/xxx.html
  build: { format: 'file' },
  // Pas de minification du HTML : évite de supprimer des espaces entre éléments inline
  compressHTML: false,
});
