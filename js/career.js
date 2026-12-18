// Banda Tycoon · career.js
// Modo carrera: eventos con decisión, premios anuales, logros y fin de carrera.
// El contenido (textos, eventos, logros) está en data.js; acá está el motor.

const mem = rol => S.members.find(m => m.rol === rol);
// datos que necesita el evento activo (se eligen al crearlo y quedan fijos)
const eventData = () => S.evData || {};
function prepEventData(e) {
  const d = {};
  if (e.id === 'discografica') d.g = pick(Object.keys(GEN));
  if (e.id === 'publicidad') { const r = S.songs.filter(s => s.rec); d.song = pick(r).title; }
  if (e.id === 'pelea') { const a = RI(0, 3); let b = RI(0, 3); while (b === a) b = RI(0, 3); d.pair = [a, b]; }
  if (e.id === 'famoso') { d.cand = genCand(pick(ROLES), 'epico'); }
  return d;
}
function eligible(when) { return EVENTS.filter(e => e.when === when && (!e.cond || e.cond()) && !(S.evSeen || []).includes(e.id)); }
function markSeen(id) { S.evSeen = [...(S.evSeen || []), id].slice(-6); S.evLast = S.week; }

// ---------- Eventos de la semana ----------
function maybeWeekEvent() {
  if (S.pendingEv || S.week - (S.evLast || 0) < EVENT_GAP || Math.random() > EVENT_CHANCE) return;
  const list = eligible('week'); if (!list.length) return;
  const e = pick(list); S.evData = prepEventData(e); S.pendingEv = e.id; markSeen(e.id);
}
function showEvent(e, onPick) {
  openModal(`<p style="margin:0;color:var(--sup);font-size:13px">Evento · Semana ${S.week}</p>
    <h2 class="px">${e.icon} ${esc(e.title)}</h2><p style="color:var(--ink)">${esc(e.text())}</p>
    <div style="display:grid;gap:8px">${e.options.map((o, i) => `<button class="venue" data-op="${i}" style="${i === 0 ? 'border:2px solid var(--sup)' : ''}"><span><b>${esc(o.label)}</b><br><small>${esc(o.desc)}</small></span><small>Elegir</small></button>`).join('')}</div>`);
  $('ov').dataset.lock = '1';
  $('box').querySelectorAll('[data-op]').forEach(b => b.onclick = () => { delete $('ov').dataset.lock; onPick(e.options[+b.dataset.op]); });
}
function resultModal(e, msg) {
  openModal(`<h2 class="px">${e.icon} ${esc(e.title)}</h2><p style="color:var(--ink)">${esc(msg)}</p><div class="row"><button class="go" data-close>Seguir</button></div>`);
}
// se llama seguido desde el bucle: muestra el evento pendiente cuando no hay otra ventana abierta
function eventTick() {
  if (!S || !S.pendingEv || busy || $('ov').classList.contains('on') || !$('title').classList.contains('off')) return;
  const e = EVENTS.find(x => x.id === S.pendingEv);
  if (!e) { S.pendingEv = null; return; }
  sfx('door');
  showEvent(e, o => { const msg = o.run(); S.pendingEv = null; log(e.icon + ' ' + e.title + ': ' + msg); commit(); resultModal(e, msg); });
}
// ---------- Eventos antes de un show ----------
function maybeShowEvent(vi) {
  if (Math.random() > SHOW_EVENT_CHANCE) return false;
  const list = eligible('show'); if (!list.length) return false;
  const e = pick(list); markSeen(e.id); S.evData = {};
  sfx('door');
  showEvent(e, o => {
    const r = o.run(); log(e.icon + ' ' + e.title + ': ' + r.msg);
    if (r.cancel) { advanceWeek(); commit(); resultModal(e, r.msg); return; }
    closeModal(); r.mod.msg = r.msg; r.mod.title = e.title; gig(vi, r.mod);
  });
  return true;
}

// ---------- Semana a semana: efectos temporales, contrato, premios, logros, fin de carrera ----------
function careerWeek() {
  S.members.forEach(m => { if (m.tmp && --m.tmp.weeks <= 0) delete m.tmp; });
  if (S.label && S.week > S.label.until) { log('📝 Terminó el contrato con la discográfica. Vuelven a ser independientes.'); S.label = null; }
  if (S.week > 1 && (S.week - 1) % 52 === 0) S.pendingAwards = Math.floor((S.week - 1) / 52);
  maybeWeekEvent();
  checkAch();
  if (S.week > CAREER_WEEKS && !S.careerDone) S.pendingEnd = true;
}
// ---------- Logros ----------
function checkAch() {
  S.ach = S.ach || [];
  for (const a of ACHIEVEMENTS) if (!S.ach.includes(a.id) && a.check()) { S.ach.push(a.id); log('🏅 Logro desbloqueado: ' + a.n); achToast(a); }
}
function achToast(a) {
  let t = $('achToast');
  if (!t) { t = document.createElement('div'); t.id = 'achToast'; t.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:40;background:var(--pan);border:2px solid var(--sup);border-radius:12px;padding:10px 14px;box-shadow:0 6px 20px #0008;max-width:300px;transition:opacity .4s'; document.body.appendChild(t); }
  t.innerHTML = `<div style="color:var(--sup);font-size:12px">🏅 Logro desbloqueado</div><b>${a.icon} ${esc(a.n)}</b><div style="color:var(--mut);font-size:13px">${esc(a.d)}</div>`;
  t.style.opacity = '1'; sfx('level');
  clearTimeout(t._h); t._h = setTimeout(() => { t.style.opacity = '0'; }, 3500);
}
function showAch() {
  const got = S ? (S.ach || []) : [];
  openModal(`<h2 class="px">Logros (${got.length}/${ACHIEVEMENTS.length})</h2>
    <div class="res">${ACHIEVEMENTS.map(a => `<div style="opacity:${got.includes(a.id) ? 1 : .45}"><span>${got.includes(a.id) ? a.icon : '🔒'} <b>${esc(a.n)}</b><br><small style="color:var(--mut)">${esc(a.d)}</small></span><b>${got.includes(a.id) ? '✓' : ''}</b></div>`).join('')}</div>
    <div class="row"><button class="go" data-close>Cerrar</button></div>`);
}
// ---------- Premios Bandoneón de Oro (al terminar cada año) ----------
function awardsTick() {
  if (!S || !S.pendingAwards || busy || $('ov').classList.contains('on') || !$('title').classList.contains('off')) return;
  const year = S.pendingAwards; S.pendingAwards = 0;
  const ys = S.yearStats || {}, best = S.songs.filter(s => s.rec && (s.year || 1) === year).sort((a, b) => b.q - a.q)[0];
  const rivalBest = Math.round(55 + year * 6 + R(-5, 8));
  const cats = [
    {n:'Mejor canción del año', you:best ? best.q : 0, rival:rivalBest, det:best ? `"${best.title}" (${best.q})` : 'no grabaron temas'},
    {n:'Mejor show en vivo', you:ys.bestPerf || 0, rival:Math.round(60 + year * 5 + R(-5, 8)), det:ys.bestPerf ? 'su mejor show: ' + ys.bestPerf + '/100' : 'no tocaron en vivo'},
    {n:year === 1 ? 'Banda revelación' : 'Banda del año', you:S.fans - (ys.fansStart || 0), rival:Math.round((year === 1 ? 800 : 4000 * year) * R(.8, 1.3)), det:'+' + fmt(S.fans - (ys.fansStart || 0)) + ' fans en el año'}
  ];
  let wins = 0;
  cats.forEach(c => { c.win = c.you > c.rival; if (c.win) wins++; });
  if (wins) { const f = Math.round(S.fans * .08 * wins); S.fans += f; S.awards = (S.awards || 0) + wins; moodAll(10 * wins); }
  log('🏆 Premios Bandoneón de Oro ' + year + ': ganaron ' + wins + ' de 3.');
  S.yearStats = {fansStart:S.fans, bestPerf:0};
  checkAch(); commit();
  sfx(wins ? 'cheer' : 'err');
  openModal(`<p style="margin:0;color:var(--sup);font-size:13px">Fin del año ${year}</p><h2 class="px">🏆 Premios Bandoneón de Oro</h2>
    <div class="res">${cats.map(c => `<div><span><b>${c.n}</b><br><small style="color:var(--mut)">${esc(c.det)}</small></span><b style="color:${c.win ? 'var(--ok)' : 'var(--acc)'}">${c.win ? '🏆 ¡Ganaron!' : 'Ganó un rival'}</b></div>`).join('')}</div>
    <p>${wins ? '¡La banda festejó toda la noche! Más fans y ánimo por las nubes.' : 'Este año no hubo suerte. A trabajar para el próximo.'}</p>
    <div class="row"><button class="go" data-close>Seguir</button></div>`);
}
// ---------- Fin de carrera ----------
function careerScore() {
  const rec = S.songs.filter(s => s.rec);
  const parts = [
    ['Fans', Math.round(S.fans / 10)],
    ['Temas grabados', rec.reduce((a, s) => a + s.q * 10, 0)],
    ['Premios', (S.awards || 0) * 2500],
    ['Estadio lleno', S.won ? 10000 : 0],
    ['Logros', (S.ach || []).length * 1000],
    ['Plata', Math.max(0, Math.round(S.money / 100))]
  ];
  return {parts, total:parts.reduce((a, p) => a + p[1], 0)};
}
function careerTitle(t) { return t >= 60000 ? 'Leyenda del rock nacional' : t >= 35000 ? 'Ídolos de estadio' : t >= 18000 ? 'Banda consagrada' : t >= 8000 ? 'Banda de culto' : t >= 3000 ? 'Promesa del under' : 'Banda de garage'; }
function endTick() {
  if (!S || !S.pendingEnd || busy || $('ov').classList.contains('on') || !$('title').classList.contains('off') || S.pendingAwards || S.pendingEv) return;
  S.pendingEnd = false; S.careerDone = true;
  const sc = careerScore(), title = careerTitle(sc.total);
  S.finalScore = sc.total; commit();
  try { const best = +localStorage.getItem('bandaTycoonBest') || 0; if (sc.total > best) localStorage.setItem('bandaTycoonBest', sc.total); } catch (e) {}
  sfx('cheer');
  openModal(`<p style="margin:0;color:var(--sup);font-size:13px">Fin de la carrera · ${CAREER_WEEKS / 52} años</p><h2 class="px">${esc(S.band)}</h2>
    <p style="color:var(--ink);font-size:18px">Pasaron a la historia como: <b style="color:var(--sup)">${title}</b></p>
    <div class="res">${sc.parts.map(p => `<div><span>${p[0]}</span><b>${fmt(p[1])}</b></div>`).join('')}<div><span><b>Puntaje final</b></span><b style="color:var(--sup);font-size:20px">${fmt(sc.total)}</b></div></div>
    <p>Podés seguir jugando en modo libre o arrancar otra carrera para superar tu récord.</p>
    <div class="row"><button id="endNew">Nueva carrera</button><button class="go" data-close>Seguir en modo libre</button></div>`);
  $('endNew').onclick = () => { closeModal(); showTitle(); $('tNew').click(); };
}
