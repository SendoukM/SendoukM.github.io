# Portfolio - Mohamed Sendouk

Développeur passionné de médecine --> voici le lien du portfolio : https://sendoukm.github.io

## Travailler sur le site

Le site est construit avec [Astro](https://astro.build) et Tailwind CSS.

```bash
npm install      # une seule fois
npm run dev      # puis ouvrir http://localhost:4321
```

Publier : pousser sur `main`. GitHub Actions construit et met en ligne le site (environ 1 minute).

## Organisation

- `src/pages/` : une page `.astro` par page du site (les URL restent en `.html`)
- `src/layouts/BaseLayout.astro` : le `<head>` commun (SEO, aperçu des liens, favicon)
- `src/components/ImageModal.astro` : la modale d'agrandissement d'image
- `src/scripts/` : le JavaScript des pages et les modules partagés (AOS, modale)
- `public/assets/` : images, documents, CSS propres à chaque page
