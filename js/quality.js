// Banda Tycoon · quality.js
// Calidad gráfica del 3D: detecta si el dispositivo es flojo, deja elegir Baja / Media / Alta
// y, en modo automático, baja la calidad sola si el juego va lento.
// Todos los archivos comparten el mismo ámbito global y se cargan en el orden de index.html.

const QUAL_KEY = 'bandaQual';
const QLEV = ['baja', 'media', 'alta'];
// pr = cuánta resolución usa (1 = la de la pantalla, hasta maxPr)
const QSET = {
  baja:  {maxPr:1,   shadows:false, map:512,  aa:false, name:'Baja',  info:'Sin sombras y menos resolución. Para celulares y compus viejas.'},
  media: {maxPr:1.5, shadows:true,  map:512,  aa:false, name:'Media', info:'Sombras simples. Buen equilibrio para la mayoría.'},
  alta:  {maxPr:2,   shadows:true,  map:1024, aa:true,  name:'Alta',  info:'Sombras suaves y bordes lisos. Para compus con buena placa de video.'}
};
const QUAL = {pref:'auto', level:'alta', detected:'alta', gpu:'', save:1, win:{ms:0, n:0}, warm:0, notified:false};

function isMobile() {
  try { return matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent); }
  catch (e) { return false; }
}
// Mira la placa de video, los núcleos y la memoria para adivinar qué calidad aguanta.
function detectQual() {
  const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      QUAL.gpu = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
      const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
    }
  } catch (e) {}
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(QUAL.gpu)) return 'baja';
  if (isMobile()) return cores >= 8 && mem >= 6 ? 'media' : 'baja';
  if (cores <= 2 || mem <= 2) return 'baja';
  if (cores <= 4 || mem <= 4 || /intel|uhd|hd graphics|mali|adreno/i.test(QUAL.gpu)) return 'media';
  return 'alta';
}
function loadQual() {
  try { QUAL.pref = localStorage.getItem(QUAL_KEY) || 'auto'; } catch (e) {}
  if (!['auto', '2d'].concat(QLEV).includes(QUAL.pref)) QUAL.pref = 'auto';
  QUAL.detected = detectQual();
  QUAL.level = QLEV.includes(QUAL.pref) ? QUAL.pref : QUAL.detected;
}
loadQual();

// Prueba varias formas de crear el 3D antes de rendirse y pasar a 2D.
function makeRenderer(cvs) {
  const aa = QSET[QUAL.level].aa;
  const tries = [
    {antialias:aa, powerPreference:'high-performance'},
    {antialias:false},
    {antialias:false, powerPreference:'low-power', precision:'mediump'},
    {antialias:false, precision:'lowp', failIfMajorPerformanceCaveat:false, depth:true, stencil:false}
  ];
  let last;
  for (const o of tries) {
    try { return new THREE.WebGLRenderer(Object.assign({canvas:cvs}, o)); }
    catch (e) { last = e; }
  }
  throw last || new Error('sin WebGL');
}
function qualPixelRatio() {
  const s = QSET[QUAL.level];
  return Math.max(.5, Math.min(s.maxPr, window.devicePixelRatio || 1) * QUAL.save);
}
// Aplica la calidad actual al renderer y a todas las escenas ya armadas.
function applyQual() {
  if (!T3.R3) return;
  const s = QSET[QUAL.level], R3 = T3.R3;
  R3.setPixelRatio(qualPixelRatio());
  const typ = QUAL.level === 'alta' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  const changed = R3.shadowMap.enabled !== s.shadows || R3.shadowMap.type !== typ;
  R3.shadowMap.enabled = s.shadows; R3.shadowMap.type = typ;
  const scenes = [T3.sc].concat(Object.values(typeof V3 === 'object' ? V3 : {}).map(o => o && o.sc));
  scenes.forEach(sc => {
    if (!sc) return;
    sc.traverse(o => {
      if (o.isDirectionalLight && o.shadow) {
        if (o.shadow.mapSize.x !== s.map) {
          o.shadow.mapSize.set(s.map, s.map);
          if (o.shadow.map) { o.shadow.map.dispose(); o.shadow.map = null; }
        }
      }
      if (changed && o.material) [].concat(o.material).forEach(m => m.needsUpdate = true);
    });
  });
  // fuerza a recalcular el tamaño con la nueva resolución
  if (T3.box) { const w = T3.box.clientWidth, h = T3.box.clientHeight; if (w && h) R3.setSize(w, h, false); }
}
function setQual(pref) {
  const prevAA = QSET[QUAL.level].aa, was2d = QUAL.pref === '2d' || !T3.ok;
  QUAL.pref = pref;
  try { localStorage.setItem(QUAL_KEY, pref); } catch (e) {}
  if (pref === '2d') { fallback2d('elegido por el jugador', true); return; }
  QUAL.save = 1; QUAL.notified = false; QUAL.warm = 0; QUAL.win = {ms:0, n:0};
  QUAL.level = QLEV.includes(pref) ? pref : QUAL.detected;
  // volver del 2D al 3D, o cambiar el suavizado de bordes, necesita recargar
  if (was2d || QSET[QUAL.level].aa !== prevAA) { try { if (S) save(); } catch (e) {} location.reload(); return; }
  applyQual();
}
// Modo automático: si durante unos segundos va a menos de 24 cuadros por segundo, baja un escalón.
function qualTick(ms) {
  if (QUAL.pref !== 'auto' || document.hidden || ms > 400) return;
  QUAL.warm += ms; if (QUAL.warm < 3000) return; // los primeros segundos arma escenas: no cuentan
  QUAL.win.ms += ms; QUAL.win.n++;
  if (QUAL.win.ms < 4000) return;
  const fps = QUAL.win.n * 1000 / QUAL.win.ms;
  QUAL.win = {ms:0, n:0};
  if (fps >= 24) return;
  const i = QLEV.indexOf(QUAL.level);
  if (i > 0) { QUAL.level = QLEV[i - 1]; applyQual(); qualToast(); }
  else if (QUAL.save > .6) { QUAL.save = Math.round((QUAL.save - .2) * 10) / 10; applyQual(); qualToast(); }
}
function qualToast() {
  if (QUAL.notified) return; QUAL.notified = true;
  toastMsg('Bajé un poco la calidad gráfica para que el juego ande más fluido. Podés cambiarla en ⚙️ Gráficos.');
}
function toastMsg(txt) {
  const n = document.createElement('div');
  n.style.cssText = 'position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:40;background:var(--pan);border:2px solid var(--sup);border-radius:12px;padding:10px 14px;width:max-content;max-width:min(420px,calc(100vw - 24px));font-size:14px;transition:opacity .4s';
  n.textContent = txt;
  document.body.appendChild(n); setTimeout(() => n.style.opacity = '0', 7000); setTimeout(() => n.remove(), 7600);
}
function qualLabel() {
  if (QUAL.pref === '2d' || (typeof T3 === 'object' && !T3.ok)) return '2D';
  return QUAL.pref === 'auto' ? `Auto (${QSET[QUAL.level].name})` : QSET[QUAL.level].name;
}
function showQual(back) {
  const no3d = typeof T3 === 'object' && !T3.ok && QUAL.pref !== '2d';
  const opt = (id, name, info) => `<button class="venue${QUAL.pref === id ? ' sel' : ''}" data-q="${id}" style="${QUAL.pref === id ? 'border:2px solid var(--sup)' : 'border:2px solid transparent'}"><span><b>${name}</b><br><small>${info}</small></span><span>${QUAL.pref === id ? '✓' : ''}</span></button>`;
  openModal(`<h2 class="px">⚙️ Gráficos</h2>
    ${no3d ? '<p>Tu navegador no pudo abrir el 3D, por eso estás viendo el juego en pixel art 2D. Si activás la <b>aceleración de gráficos</b> del navegador (en Chrome: Configuración → Sistema) y elegís una calidad, el juego prueba el 3D de nuevo.</p>' : `<p>Ahora: <b>${qualLabel()}</b>. Tu dispositivo parece andar bien en <b>${QSET[QUAL.detected].name}</b>.</p>`}
    ${opt('auto', 'Automático (recomendado)', 'Elige según tu dispositivo y baja la calidad sola si el juego va lento.')}
    ${QLEV.map(l => opt(l, QSET[l].name, QSET[l].info)).join('')}
    ${opt('2d', 'Pixel art 2D', 'Sin 3D. Anda en cualquier dispositivo, hasta en los más viejos.')}
    <p style="font-size:13px">Algunos cambios recargan la página. Tu partida se guarda antes.</p>
    <div class="row"><button data-close id="qClose">Listo</button></div>`);
  document.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
    setQual(b.dataset.q);
    if (back) back(); else showQual();
  });
  if (back) $('qClose').onclick = () => back();
}
