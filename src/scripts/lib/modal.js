// Modale d'agrandissement d'image, partagée par les pages projet.
// Utilisée avec le composant src/components/ImageModal.astro.
// Accessible au clavier : Tab pour atteindre une image, Entrée/Espace pour l'agrandir, Échap pour fermer.

let lastTrigger = null;

const isOpen = () => {
  const modal = document.getElementById('imageModal');
  return modal && !modal.classList.contains('hidden');
};

export function openModal(src) {
  const modal = document.getElementById('imageModal');
  const modalImg = document.getElementById('modalImage');

  // Élément qui a ouvert la modale (pour lui rendre le focus à la fermeture)
  const ev = window.event;
  lastTrigger = ev?.currentTarget instanceof Element ? ev.currentTarget : document.activeElement;
  if (lastTrigger?.alt) modalImg.alt = lastTrigger.alt;

  modal.classList.remove('hidden');
  void modal.offsetWidth; // force le reflow pour que la transition se joue
  modal.classList.remove('opacity-0');
  setTimeout(() => {
    modalImg.classList.remove('scale-95');
    modalImg.classList.add('scale-100');
  }, 50);
  modalImg.src = src;
  document.body.style.overflow = 'hidden';
  modal.focus();
}

export function closeModal() {
  const modal = document.getElementById('imageModal');
  const modalImg = document.getElementById('modalImage');
  modalImg.classList.remove('scale-100');
  modalImg.classList.add('scale-95');
  modal.classList.add('opacity-0');
  setTimeout(() => {
    modal.classList.add('hidden');
    document.body.style.overflow = '';
  }, 300);
  lastTrigger?.focus?.();
  lastTrigger = null;
}

// Rend les images agrandissables utilisables au clavier
document.querySelectorAll('[onclick*="openModal"]').forEach((el) => {
  if (el.matches('a, button')) return;
  el.tabIndex = 0;
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', el.alt ? `Agrandir l'image : ${el.alt}` : "Agrandir l'image");
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      el.click();
    }
  });
});

// Échap (ou Entrée/Espace sur la modale) ferme l'image agrandie
document.addEventListener('keydown', (e) => {
  if (!isOpen()) return;
  if (e.key === 'Escape' || ((e.key === 'Enter' || e.key === ' ') && e.target.id === 'imageModal')) {
    e.preventDefault();
    closeModal();
  }
});

// Les attributs onclick="openModal(...)" du HTML ont besoin de fonctions globales
window.openModal = openModal;
window.closeModal = closeModal;
