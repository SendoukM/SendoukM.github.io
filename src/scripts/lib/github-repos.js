// Dépôts GitHub affichés sur l'accueil (utilisé au build ET dans le navigateur).
// Règle : on montre les dépôts publics qui ont du contenu et une description,
// du plus récemment modifié au plus ancien. Pour faire apparaître un nouveau
// projet, il suffit de lui ajouter une description d'au moins 10 caractères sur GitHub.

export const GITHUB_USER = 'SendoukM';
export const REPOS_URL = `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=pushed`;
const MAX = 4;

const LANG_COLORS = {
  HTML: '#e34c26', CSS: '#563d7c', JavaScript: '#f1e05a', TypeScript: '#3178c6', Astro: '#ff5a03',
  PHP: '#4f5d95', Java: '#b07219', Python: '#3572a5', C: '#555555', 'C++': '#f34b7d', Shell: '#89e051', Vue: '#41b883',
};

// Une vraie phrase, pas juste le nom du dépôt (ex. « Me »)
const hasRealDescription = (r) => {
  const d = r.description?.trim() ?? '';
  return d.length >= 10 && d.toLowerCase() !== r.name.toLowerCase();
};

export function pickRepos(list) {
  return list
    .filter((r) => !r.fork && !r.archived && r.size > 0 && r.name !== GITHUB_USER && hasRealDescription(r))
    .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at))
    .slice(0, MAX)
    .map((r) => {
      const isUserSite = r.name.toLowerCase() === `${GITHUB_USER}.github.io`.toLowerCase();
      return {
        name: r.name,
        description: r.description.trim(),
        language: r.language,
        color: LANG_COLORS[r.language] ?? '#9ca3af',
        url: r.html_url,
        demo: r.homepage || (r.has_pages && !isUserSite ? `https://${GITHUB_USER.toLowerCase()}.github.io/${r.name}/` : null),
        pushedAt: r.pushed_at,
      };
    });
}

// « il y a 3 jours », « il y a 2 mois »…
export function timeAgo(iso, now = Date.now()) {
  const s = (new Date(iso).getTime() - now) / 1000;
  const rtf = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });
  const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [u, sec] of units) if (Math.abs(s) >= sec) return rtf.format(Math.round(s / sec), u);
  return "à l'instant";
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Carte d'un dépôt (même rendu au build et dans le navigateur)
export function cardHTML(r) {
  return `
  <article class="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 p-6 flex flex-col">
    <div class="flex items-start justify-between gap-3 mb-3">
      <h4 class="font-bold text-lg text-gray-900 break-all">${esc(r.name)}</h4>
      <span class="shrink-0 text-[11px] text-gray-500" title="${esc(new Date(r.pushedAt).toLocaleDateString('fr-FR'))}">${esc(timeAgo(r.pushedAt))}</span>
    </div>
    <p class="text-sm text-gray-600 leading-relaxed mb-5">${esc(r.description)}</p>
    <div class="mt-auto flex items-center justify-between gap-3 flex-wrap">
      ${r.language ? `<span class="inline-flex items-center gap-1.5 text-xs text-gray-600"><span class="w-2.5 h-2.5 rounded-full" style="background:${r.color}"></span>${esc(r.language)}</span>` : '<span></span>'}
      <span class="flex items-center gap-3 text-sm font-semibold">
        ${r.demo ? `<a href="${esc(r.demo)}" target="_blank" rel="noopener" class="text-blue-700 hover:text-blue-900">Démo ↗</a>` : ''}
        <a href="${esc(r.url)}" target="_blank" rel="noopener" class="text-gray-700 hover:text-blue-700">Code ↗</a>
      </span>
    </div>
  </article>`;
}
