// Génère /sitemap.xml : la liste des pages à faire indexer par les moteurs de recherche.
// Ajouter ici toute nouvelle page publique (la page d'attente LifePulse en est exclue volontairement).
const site = 'https://sendoukm.github.io/';
const pages = [
  '',
  'pages/portfolioApp.html',
  'pages/contact.html',
  'pages/projets/projet-pokemon-tcg.html',
  'pages/projets/projet-ecocoin.html',
  'pages/projets/resistance.html',
  'pages/projets/projet-ctf.html',
  'pages/projets/cliqueclaque.html',
];

export function GET() {
  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = pages
    .map((p) => `  <url>\n    <loc>${site}${p}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`)
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
