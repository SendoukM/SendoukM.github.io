// Modale d'agrandissement d'image, partagée par les pages projet.
// Utilisée avec le composant src/components/ImageModal.astro.
export function openModal(src) {
  const modal = document.getElementById('imageModal');
  const modalImg = document.getElementById('modalImage');
  modal.classList.remove('hidden');
  void modal.offsetWidth; // force le reflow pour que la transition se joue
  modal.classList.remove('opacity-0');
  setTimeout(() => {
    modalImg.classList.remove('scale-95');
    modalImg.classList.add('scale-100');
  }, 50);
  modalImg.src = src;
  document.body.style.overflow = 'hidden';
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
}

// Les attributs onclick="openModal(...)" du HTML ont besoin de fonctions globales
window.openModal = openModal;
window.closeModal = closeModal;
