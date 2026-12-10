// Formulaire de contact : envoi via Web3Forms si une clé est configurée,
// sinon ouverture de la messagerie du visiteur avec le message prérempli.
import { CONTACT_EMAIL, WEB3FORMS_KEY } from '../../config.js';

const form = document.getElementById('contactForm');
const status = document.getElementById('cf-status');
const button = form?.querySelector('button[type="submit"]');

function setStatus(text, ok) {
  status.textContent = text;
  status.className = `text-sm text-center min-h-[1.25rem] ${ok ? 'text-green-700' : 'text-red-600'}`;
}

async function sendWithWeb3Forms(data) {
  const res = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      access_key: WEB3FORMS_KEY,
      from_name: 'Portfolio sendoukm.github.io',
      subject: data.subject || `Nouveau message de ${data.name}`,
      name: data.name,
      email: data.email,
      message: data.message,
      botcheck: data.botcheck,
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) throw new Error(json.message || `HTTP ${res.status}`);
}

function openMailClient(data) {
  const subject = data.subject || `Contact depuis le portfolio — ${data.name}`;
  const body = `${data.message}\n\n—\n${data.name}\n${data.email}`;
  window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }
  const data = Object.fromEntries(new FormData(form));
  if (data.botcheck) return; // robot

  if (!WEB3FORMS_KEY) {
    openMailClient(data);
    setStatus(`Votre messagerie s'ouvre avec le message prérempli. Rien ne s'ouvre ? Écrivez directement à ${CONTACT_EMAIL}.`, true);
    return;
  }

  button.disabled = true;
  setStatus('Envoi en cours…', true);
  try {
    await sendWithWeb3Forms(data);
    form.reset();
    setStatus('Merci ! Votre message a bien été envoyé, je vous réponds rapidement.', true);
  } catch {
    setStatus(`L'envoi a échoué. Vous pouvez m'écrire directement à ${CONTACT_EMAIL}.`, false);
  } finally {
    button.disabled = false;
  }
});
