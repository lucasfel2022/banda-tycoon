// Banda Tycoon · pwa.js
// Convierte el juego en una app instalable: registra el service worker (para jugar sin internet)
// y muestra el botón "Instalar app" cuando el navegador lo permite.
// Todos los archivos comparten el mismo ámbito global y se cargan en el orden de index.html.

const PWA = {prompt:null, installed:false};
const isStandalone = () => { try { return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true; } catch (e) { return false; } };
const isIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const inFrame = () => { try { return window.top !== window.self; } catch (e) { return true; } };

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && !inFrame()) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
}
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); PWA.prompt = e;
  if (!$('title').classList.contains('off')) showTitle();
});
window.addEventListener('appinstalled', () => { PWA.installed = true; PWA.prompt = null; toastMsg('¡Listo! Banda Tycoon quedó instalado en tu pantalla de inicio.'); });

// el botón aparece si Chrome/Edge ofrecen instalar, o en iPhone fuera de una app instalada
function installBtnHtml() {
  if (isStandalone() || PWA.installed || inFrame()) return '';
  if (PWA.prompt || (isIOS() && 'serviceWorker' in navigator)) return '<button id="tInst">📲 Instalar en el celular</button>';
  return '';
}
function doInstall(back) {
  if (PWA.prompt) {
    PWA.prompt.prompt();
    PWA.prompt.userChoice.finally(() => { PWA.prompt = null; if (back) back(); });
    return;
  }
  openModal(`<h2 class="px">📲 Instalar en iPhone</h2>
    <p style="color:var(--ink)">1. Tocá el botón <b>Compartir</b> de Safari (el cuadrado con la flecha para arriba).<br>2. Elegí <b>Agregar a inicio</b>.<br>3. Tocá <b>Agregar</b>.</p>
    <p>El juego queda con su ícono, abre a pantalla completa y anda sin internet.</p>
    <div class="row"><button class="go" id="iosOk">Entendido</button></div>`);
  $('iosOk').onclick = () => back ? back() : closeModal();
}
