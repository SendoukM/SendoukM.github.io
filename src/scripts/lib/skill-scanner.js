// Contrôleur du scanner de compétences : onglets + fiches (sans 3D),
// puis chargement différé de la scène 3D quand la section devient visible.

const stage = document.getElementById('scanner-stage');
const tabs = [...document.querySelectorAll('.scanner-tab')];
const panels = [...document.querySelectorAll('.scanner-panel')];
const resetBtn = document.getElementById('scanner-reset');
const status = document.getElementById('scanner-status');

let scene3d = null; // API de la scène 3D, une fois chargée
let current = null;

export function select(group, { from3d = false } = {}) {
  current = group;
  tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.group === group)));
  panels.forEach((p) => p.classList.toggle('hidden', p.id !== (group ? `panel-${group}` : 'panel-intro')));
  resetBtn?.classList.toggle('hidden', !group);
  if (!from3d) scene3d?.select(group);
}

tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => select(current === tab.dataset.group ? null : tab.dataset.group));
  // Flèches gauche/droite pour passer d'un onglet à l'autre
  tab.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    next.focus();
    select(next.dataset.group);
  });
});
resetBtn?.addEventListener('click', () => select(null));

// --- Chargement différé de la 3D ---
function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

async function load3d() {
  if (!webglAvailable()) {
    status.textContent = '3D INDISPONIBLE SUR CET APPAREIL';
    return;
  }
  status.textContent = 'CHARGEMENT DU SCANNER… 0 %';
  try {
    const { createScanner } = await import('./scanner3d.js');
    scene3d = await createScanner({
      stage,
      canvasHost: document.getElementById('scanner-canvas'),
      hotspotHost: document.getElementById('scanner-hotspots'),
      labels: Object.fromEntries(tabs.map((t) => [t.dataset.group, t.textContent.trim()])),
      onProgress: (p) => { status.textContent = `CHARGEMENT DU SCANNER… ${Math.round(p * 100)} %`; },
      onSelect: (g) => select(g, { from3d: true }),
    });
    document.getElementById('scanner-poster')?.classList.add('opacity-0');
    status.textContent = 'SCAN ACTIF · 7 SYSTÈMES';
    if (current) scene3d.select(current);
  } catch (err) {
    console.error(err);
    status.textContent = 'ERREUR DE CHARGEMENT 3D';
  }
}

if (stage) {
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      io.disconnect();
      load3d();
    }
  }, { rootMargin: '300px 0px' });
  io.observe(stage);
}
