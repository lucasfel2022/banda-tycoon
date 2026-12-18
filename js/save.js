// Banda Tycoon · save.js
// Respaldo de partida (código para copiar y pegar) y estadísticas de juego.
// Las estadísticas quedan solo en el navegador del jugador: no se envían a ningún lado.

// ---------- Estadísticas ----------
const STATS_KEY = 'bandaTycoonStats';
let ST = {sessions:0, seconds:0, views:{}, songs:0, records:0, gigs:0, rehearsals:0, rests:0, hires:0, buys:0, bands:0, wins:0, first:null, last:null};
try { Object.assign(ST, JSON.parse(localStorage.getItem(STATS_KEY)) || {}); } catch (e) {}
ST.sessions++; ST.first = ST.first || new Date().toISOString(); ST.last = new Date().toISOString();
let statSaveT = 0;
function saveStats() { try { localStorage.setItem(STATS_KEY, JSON.stringify(ST)); } catch (e) {} }
function stat(k, n) { ST[k] = (ST[k] || 0) + (n == null ? 1 : n); saveStats(); }
// se llama en cada cuadro: suma tiempo de juego y tiempo por sección (solo con la pestaña visible y fuera del menú)
function statTick(dt) {
  if (document.hidden || !S || !$('title').classList.contains('off')) return;
  ST.seconds += dt; ST.views[view] = (ST.views[view] || 0) + dt;
  statSaveT += dt; if (statSaveT > 10) { statSaveT = 0; saveStats(); }
}
const VIEW_NAMES = Object.fromEntries(VIEWS.map(v => [v.id, v.i + ' ' + v.n]));
function fmtTime(s) { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? h + ' h ' + m + ' min' : m ? m + ' min' : s + ' s'; }
function showStats() {
  const views = Object.entries(ST.views).sort((a, b) => b[1] - a[1]);
  const maxV = views.length ? views[0][1] : 1;
  openModal(`<h2 class="px">Estadísticas</h2>
    <p>Se guardan solo en este navegador.</p>
    <div class="res">
      <div><span>Tiempo jugado</span><b>${fmtTime(ST.seconds)}</b></div>
      <div><span>Sesiones</span><b>${ST.sessions}</b></div>
      <div><span>Bandas creadas</span><b>${ST.bands}</b></div>
      <div><span>Temas compuestos / grabados</span><b>${ST.songs} / ${ST.records}</b></div>
      <div><span>Shows / ensayos / descansos</span><b>${ST.gigs} / ${ST.rehearsals} / ${ST.rests}</b></div>
      <div><span>Músicos fichados / compras</span><b>${ST.hires} / ${ST.buys}</b></div>
      <div><span>Estadios llenos</span><b>${ST.wins}</b></div>
    </div>
    <div class="lbl">Dónde pasás más tiempo</div>
    ${views.map(([v, s]) => `<div class="sk" style="grid-template-columns:8em minmax(0,1fr) 5em;margin:4px 0"><span>${esc(VIEW_NAMES[v] || v)}</span><div class="bar"><i style="width:${s / maxV * 100}%"></i></div><span>${fmtTime(s)}</span></div>`).join('') || '<p>Todavía no hay datos.</p>'}
    <div class="row" style="margin-top:12px"><button class="go" data-close>Cerrar</button></div>`);
}

// ---------- Exportar / importar partida ----------
// El código es la partida en JSON, pasada a base64 y con un prefijo para reconocerla.
function saveCode() { return 'BT1:' + btoa(unescape(encodeURIComponent(JSON.stringify(S)))); }
function readCode(code) {
  code = (code || '').trim();
  if (!code.startsWith('BT1:')) throw new Error('El código no es de Banda Tycoon (tiene que empezar con BT1:).');
  const d = JSON.parse(decodeURIComponent(escape(atob(code.slice(4)))));
  if (!d || d.v !== 1 || !Array.isArray(d.members) || !Array.isArray(d.songs)) throw new Error('El código está incompleto o dañado.');
  return d;
}
function loadGame(d) {
  S = d; migrate(); commit();
  for (const k in V3) delete V3[k];
  if (typeof T3 !== 'undefined') { T3.sig = ''; T3.charKey = ''; }
  stage.walk = [];
  $('title').classList.add('off'); location.hash = ''; route();
}
function showSave() {
  openModal(`<h2 class="px">Tu partida</h2>
    ${S ? `<p>Copiá este código y guardalo donde quieras (un mail, una nota). Con él podés seguir jugando en otra compu o recuperar la partida si se borra.</p>
    <textarea id="svOut" readonly rows="4" style="width:100%;font:13px/1.4 monospace;background:var(--bg);color:var(--ink);border:2px solid var(--line);border-radius:8px;padding:8px">${esc(saveCode())}</textarea>
    <div class="row" style="justify-content:flex-start;margin:8px 0 14px"><button class="go" id="svCopy">📋 Copiar código</button><span id="svMsg" style="color:var(--ok);align-self:center"></span></div>` : '<p>Todavía no tenés una partida para exportar.</p>'}
    <div class="lbl">Cargar una partida</div>
    <p style="margin:2px 0 6px">Pegá un código de partida. Reemplaza la partida actual.</p>
    <textarea id="svIn" rows="3" placeholder="BT1:..." style="width:100%;font:13px/1.4 monospace;background:var(--bg);color:var(--ink);border:2px solid var(--line);border-radius:8px;padding:8px;font-size:16px"></textarea>
    <p id="svErr" style="color:var(--acc);min-height:1.2em;margin:4px 0"></p>
    <div class="row"><button data-close>Cerrar</button><button class="go" id="svLoad">Cargar partida</button></div>`);
  if ($('svCopy')) $('svCopy').onclick = async () => {
    try { await navigator.clipboard.writeText($('svOut').value); $('svMsg').textContent = '¡Copiado!'; }
    catch (e) { $('svOut').focus(); $('svOut').select(); $('svMsg').textContent = 'Seleccioné el código: copialo con Ctrl+C.'; }
  };
  $('svLoad').onclick = () => {
    let d;
    try { d = readCode($('svIn').value); } catch (e) { $('svErr').textContent = e.message; return; }
    const go2 = () => { loadGame(d); closeModal(); sfx('level'); };
    if (!S) return go2();
    openModal(`<h2 class="px">¿Reemplazar la partida?</h2><p>Se pierde ${esc(S.band)} y se carga ${esc(d.band)} (semana ${d.week}).</p><div class="row"><button data-close>Cancelar</button><button class="go" id="svOk">Sí, cargar</button></div>`);
    $('svOk').onclick = go2;
  };
}
