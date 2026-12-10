import AOS from '../lib/aos.js';

  AOS.init({ duration: 1000, once: true });
  
  const scrollToTopBtn = document.getElementById('scrollToTop');
  // L'indication « Défiler pour en savoir plus » est fixée en bas de l'écran : on la cache dès qu'on défile
  const scrollHint = document.querySelector('.scroll-down');
  window.addEventListener('scroll', () => {
    scrollToTopBtn.classList.toggle('show', window.scrollY > 300);
    if (scrollHint) scrollHint.style.display = window.scrollY > 80 ? 'none' : '';
  });
  scrollToTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
