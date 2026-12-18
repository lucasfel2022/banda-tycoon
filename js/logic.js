// Banda Tycoon · logic.js
// Lógica del juego: estado de la partida, semanas, fans, ánimo, rivales y acciones (componer, grabar, tocar...).
// Todos los archivos comparten el mismo ámbito global y se cargan en el orden de index.html.

// ================= ESTADO =================
let S = null, busy = false, view = 'casa';
let cSel = [], cTh = null; // selección en "Componer"
function newState(band) {
  const names = [...NAMES].sort(() => Math.random() - .5);
  return {
    v:1, band, week:1, money:300, fans:15, energy:100, trend:pick(Object.keys(GEN)), trendLeft:4, won:false, nextId:1,
    members: ROLES.map((rol, i) => ({rol, name:names[i], skill:RI(3,5), comp:RI(2,5), car:RI(2,5), lvl:1, xp:0,
      look:{hair:pick(HAIR), shirt:pick(SHIRT), skin:pick(SKIN), long:Math.random() < .4}})),
    songs:[], log:[], cands:null, castLeft:4
  };
}
// Genera un candidato para un rol, con rareza al azar (las mejores son más raras)
function genCand(rol, forceRar) {
  const total = Object.values(RAR).reduce((a, x) => a + x.w, 0);
  let roll = Math.random() * total, rk = 'comun';
  for (const [k, x] of Object.entries(RAR)) { if ((roll -= x.w) < 0) { rk = k; break; } }
  if (forceRar) rk = forceRar;
  const rr = RAR[rk], tk = pick(Object.keys(TRAITS)), tr = TRAITS[tk];
  const st = () => RI(rr.st[0], rr.st[1]);
  const used = (typeof S !== 'undefined' && S && S.members) ? S.members.map(m => m.name) : [];
  const c = {rol, rar:rk, trait:tk, name:pick(NAMES.filter(n => !used.includes(n))), skill:st(), comp:st() - 1, car:st() - 1, lvl:1, xp:0, mood:80, fav:pick(Object.keys(GEN)),
    look:{hair:pick(HAIR), shirt:pick(SHIRT), skin:pick(SKIN), long:Math.random() < .4}};
  for (const [k, v] of Object.entries(tr.mod)) c[k] += v;
  c.cost = Math.round(rr.cost * (tk === 'problematico' ? .7 : 1) * R(.9, 1.15) / 10) * 10;
  return c;
}
const genCands = () => [0, 1, 2, 3].map(i => genCand(ROLES[i % 4])).concat([genCand(pick(ROLES))]);
// Completa campos que no existían en partidas guardadas con versiones anteriores
function migrate() {
  S.members.forEach(m => { m.rar = m.rar || 'comun'; m.trait = m.trait || 'tranqui'; if (m.mood == null) m.mood = 70; if (!m.fav) m.fav = pick(Object.keys(GEN)); });
  S.songs.forEach(x => { if (x.plays == null) x.plays = 0; });
  if (!S.ident) { S.ident = {}; S.songs.filter(x => x.rec).forEach(x => x.g.forEach(g => S.ident[g] = (S.ident[g] || 0) + 1)); }
  if (!S.rivals) S.rivals = RIVALS0.map(x => ({...x}));
  if (!S.rhits) S.rhits = [];
  if (!S.setlist) S.setlist = [];
  if (!S.yearStats) S.yearStats = {fansStart:S.fans, bestPerf:0};
  if (!S.ach) S.ach = [];
  if (!S.gear) S.gear = {voz:0, guitarra:0, bajo:0, bateria:0, sonido:0, van:0, estudio:0};
  if (!S.cands) S.cands = genCands();
  S.cands.forEach(c => { if (!c.fav) c.fav = pick(Object.keys(GEN)); if (c.mood == null) c.mood = 80; });
  if (S.castLeft == null) S.castLeft = 4;
}
const need = m => 80 + 40 * m.lvl;
// Identidad: el género que más grabó la banda (y qué porcentaje representa)
function identity() {
  const e = Object.entries(S.ident || {}), tot = e.reduce((a, [, v]) => a + v, 0);
  if (tot < 2) return null;
  e.sort((a, b) => b[1] - a[1]);
  return {g:e[0][0], pct:Math.round(e[0][1] / tot * 100)};
}
// Frescura: cuanto más tocás un tema, menos impacta (se recupera con las semanas)
const fresh = x => Math.max(.4, 1 - x.plays * .15);
const clamp = v => Math.max(0, Math.min(100, v));
function moodAll(d) { S.members.forEach(m => m.mood = clamp(m.mood + d)); }
function save() { try { localStorage.setItem('bandaTycoon1', JSON.stringify(S)); } catch (e) {} }
function load() { try { const d = JSON.parse(localStorage.getItem('bandaTycoon1')); if (d && d.v === 1) return d; } catch (e) {} return null; }
function log(t) { S.log.unshift({w:S.week, t}); S.log = S.log.slice(0, 40); }
const logText = l => typeof l === 'string' ? l : 'S' + l.w + ' · ' + l.t; // compatible con partidas viejas
const avg = k => S.members.reduce((a, m) => a + m[k] + (k === 'skill' ? gearOf(m) : 0) + ((m.tmp && m.tmp[k]) || 0), 0) / S.members.length;
const recCost = s => Math.round((100 + s.q * 4) * (1 - BANDGEAR.estudio.v[S.gear?.estudio || 0] / 100));

function gainXP(m, x) {
  m.xp += Math.round(x);
  while (m.xp >= need(m)) {
    m.xp -= need(m); m.lvl++; m.skill++;
    if (Math.random() < .5) m.comp++; else m.car++;
    log('⭐ ' + m.name + ' (' + m.rol.toLowerCase() + ') subió a nivel ' + m.lvl);
    stage.levelUp = 1.5; sfx('level');
  }
}
function advanceWeek() {
  S.week++;
  S.energy = Math.min(100, S.energy + 8);
  if (--S.trendLeft <= 0) {
    S.trend = pick(Object.keys(GEN)); S.trendLeft = RI(3, 6);
    log('📈 Ahora está de moda el ' + GEN[S.trend].n.toLowerCase());
  }
  if (S.energy < 30) moodAll(-4);
  const probs = S.members.filter(m => TRAITS[m.trait]?.risk);
  if (probs.length >= 2) { probs.forEach(m => m.mood = clamp(m.mood - 5)); if (Math.random() < .4) log('💥 ' + probs[0].name + ' y ' + probs[1].name + ' se pelearon otra vez en la sala'); }
  S.songs.forEach(x => x.plays = Math.max(0, x.plays - .3));
  // rivales: crecen y a veces lanzan un hit
  for (const rv of S.rivals) {
    rv.fans = Math.round(rv.fans * (1 + R(.005, .02) * rv.pow) + R(3, 12));
    if (Math.random() < .22) {
      const h = {title:pick(W1) + ' ' + pick(W2[pick(Object.keys(W2))]), g:rv.g, q:Math.round(Math.min(98, R(35, 70) + rv.pow * 12)), hype:1, band:rv.name};
      S.rhits.push(h); rv.fans += Math.round(h.q * rv.pow);
      log('🥊 ' + rv.name + ' lanzó "' + h.title + '" (' + GEN[rv.g].n.toLowerCase() + ')');
    }
  }
  S.rhits.forEach(h => h.hype *= .75); S.rhits = S.rhits.filter(h => h.hype >= .08);
  if (--S.castLeft <= 0) { S.cands = genCands(); S.castLeft = 4; log('📌 Hay avisos nuevos en el tablón: músicos buscando banda'); }
  let gained = 0, cash = 0, clashed = null;
  for (const s of S.songs) {
    if (!s.rec || s.hype < .05) continue;
    const tm = s.g.includes(S.trend) ? 1.6 : 1;
    let f = Math.round((s.q * s.q / 100) * s.hype * 3 * tm * (1 + S.fans / 20000));
    const clash = S.rhits.find(h => s.g.includes(h.g) && h.q * h.hype > s.q * s.hype);
    if (clash) { f = Math.round(f * .55); clashed = [clash, s]; }
    gained += f; cash += f * 2 * (S.label ? .3 : 1); s.hype *= .8;
  }
  if (clashed) log('📉 "' + clashed[0].title + '" de ' + clashed[0].band + ' les está tapando "' + clashed[1].title + '" en los rankings');
  if (typeof careerWeek === 'function') setTimeout(careerWeek, 0);
  if (gained) { S.fans += gained; S.money += cash; log('📻 Las canciones en rankings sumaron ' + fmt(gained) + ' fans y $' + fmt(cash) + ' de regalías'); }
  // ánimo: avisos y renuncias
  S.members.forEach((m, i) => {
    if (m.mood <= 0) {
      const lost = Math.round(S.fans * .1); S.fans -= lost;
      const rp = genCand(m.rol, 'comun'); S.members[i] = rp; stage.walk = [];
      log('💔 ' + m.name + ' se peleó con todos y se fue de la banda (se llevó ' + fmt(lost) + ' fans). Entró ' + rp.name + ' de reemplazo.');
    } else if (m.mood < 25 && !m.warned) { m.warned = true; log('😠 ' + m.name + ' está podrido. Si no le mejora el ánimo, se va.'); }
    else if (m.mood >= 35) m.warned = false;
  });
}
function rankOf(s) {
  if (!s.rec || s.hype < .05) return null;
  const sc = s.q * s.hype;
  return Math.max(1, Math.round(110 - sc * 1.05)) + (S.rhits || []).filter(h => h.q * h.hype > sc).length;
}

// ================= ACCIONES =================
function compose(g, th) {
  if (busy) return;
  if (S.energy < 20) return toast('La banda está fundida. Descansen primero (el sillón de la casa).');
  cSel = []; cTh = null;
  go('casa');
  startAct('compose', 30, 'Componiendo ' + fusion(g)[0].toLowerCase() + ' sobre ' + THEMES[th].toLowerCase(), () => composeDone(g, th), {song:{id:S.nextId, g, q:50}});
}
function composeDone(g, th) {
  stat('songs');
  S.energy -= 20;
  const [fn, fb] = fusion(g);
  const tb = g.some(x => GEN[x].t.includes(th)) ? 10 : 0;
  const lab = S.label && !g.includes(S.label.g) ? -10 : 0;
  const q = Math.max(1, Math.min(100, Math.round(avg('comp') * 3 + avg('skill') * 2 + fb + tb + lab + (avg('mood') - 60) * .15 + R(-8, 12))));
  const title = pick(W1) + ' ' + pick(W2[th]);
  const s = {id:S.nextId++, title, g, th, fn, q, rec:false, hype:0, plays:0, year:Math.floor((S.week - 1) / 52) + 1};
  S.members.forEach(m => m.mood = clamp(m.mood + (g.includes(m.fav) ? 6 : -4)));
  S.songs.unshift(s);
  S.members.forEach(m => gainXP(m, 20 + m.comp * 2));
  log('🎼 Compusieron "' + title + '" (' + fn + ', ' + THEMES[th].toLowerCase() + ') · calidad ' + q);
  advanceWeek();
  commit();
  openModal(`<h2 class="px">"${esc(s.title)}"</h2>
    <p>${esc(s.fn)} · letra sobre ${THEMES[s.th].toLowerCase()}</p>
    <div class="res"><div><span>Calidad</span><b>${s.q}/100</b></div>
      <div><span>Mezcla de géneros</span><b>${fb > 0 ? '+' : ''}${fb}</b></div>
      <div><span>Letra y género</span><b>${tb ? '+10' : '0'}</b></div></div>
    <p>Ya la pueden tocar en vivo. Si la graban, entra a los rankings y suma fans y regalías cada semana.</p>
    <div class="row"><button data-close>Después</button><button class="go" id="recNow">Grabar ($${fmt(recCost(s))})</button></div>`);
  $('recNow').onclick = () => { closeModal(); record(s.id); };
}
function record(id) {
  const s = S.songs.find(x => x.id === id); if (!s || s.rec) return;
  const cost = recCost(s);
  if (S.money < cost) return toast('Grabar "' + s.title + '" sale $' + fmt(cost) + '. Toquen en vivo para juntar plata.');
  if (S.energy < 15) return toast('Necesitan al menos 15 de energía para grabar.');
  if (busy) return;
  startAct('record', 20, 'Grabando "' + s.title + '"', () => recordDone(id), {song:s});
}
function recordDone(id) {
  stat('records');
  const s = S.songs.find(x => x.id === id), cost = recCost(s);
  S.money -= cost; S.energy -= 15; s.rec = true; s.hype = 1;
  sfx('cash');
  const idn = identity();
  if (idn && idn.pct >= 50 && !s.g.includes(idn.g)) {
    const lost = Math.round(S.fans * R(.04, .08)); S.fans -= lost;
    log('😤 Los fans de ' + GEN[idn.g].n.toLowerCase() + ' no se bancaron el cambio de estilo: −' + fmt(lost) + ' fans');
  }
  s.g.forEach(g => S.ident[g] = (S.ident[g] || 0) + 1);
  moodAll(-3);
  S.members.forEach(m => gainXP(m, 25));
  log('💿 Grabaron y lanzaron "' + s.title + '" por $' + fmt(cost));
  advanceWeek(); commit();
  openModal(`<h2 class="px">💿 ¡Tema lanzado!</h2><p>"${esc(s.title)}" ya suena en las radios. Cada semana va a sumar fans y regalías mientras esté en los rankings.</p><div class="res"><div><span>Calidad</span><b>${s.q}/100</b></div><div><span>Puesto de entrada</span><b>${rankOf(s) > 100 ? 'fuera del top 100' : '#' + rankOf(s)}</b></div><div><span>Costo del estudio</span><b>$${fmt(cost)}</b></div></div><div class="row"><button class="go" data-close>Seguir</button></div>`);
}
function hire(i) {
  if (busy) return;
  const c = S.cands[i]; if (!c) return;
  const rr = RAR[c.rar];
  if (S.fans < rr.fans) return toast('Un músico ' + rr.n.toLowerCase() + ' solo se suma a una banda con ' + fmt(rr.fans) + ' fans o más.');
  if (S.money < c.cost) return toast('La firma de ' + c.name + ' sale $' + fmt(c.cost) + ' y no alcanza la plata.');
  const idx = ROLES.indexOf(c.rol), old = S.members[idx];
  openModal(`<h2 class="px">¿Fichar a ${esc(c.name)}?</h2>
    <p>${RAR[c.rar].n} · ${c.rol} · ${TRAITS[c.trait].n}. Reemplaza a <b style="color:var(--ink)">${esc(old.name)}</b> (nivel ${old.lvl}, instrumento ${old.skill}), que deja la banda.</p>
    <div class="res"><div><span>Instrumento</span><b>${old.skill} → ${c.skill}</b></div>
      <div><span>Composición</span><b>${old.comp} → ${c.comp}</b></div>
      <div><span>Carisma</span><b>${old.car} → ${c.car}</b></div>
      <div><span>Firma</span><b>$${fmt(c.cost)}</b></div></div>
    <div class="row"><button data-close>Mejor no</button><button class="go" id="okHire">Fichar</button></div>`);
  $('okHire').onclick = () => {
    closeModal();
    S.money -= c.cost;
    const {cost, ...m} = c;
    S.members[idx] = m; stat('hires');
    S.members.forEach((mm, j) => { if (j !== idx) mm.mood = clamp(mm.mood - 5); });
    S.cands.splice(i, 1);
    stage.walk = [];
    if (typeof T3 !== 'undefined') T3.celebrate = {t:3, m:S.members[idx]};
    log('🤝 ' + c.name + ' (' + RAR[c.rar].n.toLowerCase() + ', ' + c.rol.toLowerCase() + ') entró a la banda. ' + old.name + ' se fue.');
    commit();
  };
}
function refreshCands() {
  if (busy) return;
  if (S.money < 40) return toast('Publicar un aviso nuevo sale $40.');
  S.money -= 40; S.cands = genCands(); S.castLeft = 4;
  log('📌 Publicaron un aviso en la radio del barrio: llegaron candidatos nuevos');
  commit();
}
function buyInst(rol) {
  if (busy) return;
  const x = INST[rol], lv = S.gear[x.key], nx = lv + 1;
  if (nx > 4) return;
  if (S.fans < GEAR_T.fans[nx]) return toast('Ese equipo solo te lo venden si la banda tiene ' + fmt(GEAR_T.fans[nx]) + ' fans.');
  if (S.money < GEAR_T.cost[nx]) return toast(x.n[nx] + ' sale $' + fmt(GEAR_T.cost[nx]) + '. No alcanza la plata.');
  S.money -= GEAR_T.cost[nx]; S.gear[x.key] = nx; stat('buys'); sfx('buy'); T3.bought = 2;
  const m = S.members.find(mm => mm.rol === rol); m.mood = clamp(m.mood + 10);
  log('🛒 Compraron: ' + x.n[nx] + ' para ' + m.name + ' (+' + GEAR_T.bonus[nx] + ' instrumento)');
  commit();
  openModal(`<h2 class="px">${x.i} ¡Equipo nuevo!</h2><p>${esc(m.name)} estrena ${esc(x.n[nx].toLowerCase())} y está chocho (+10 de ánimo).</p><div class="res"><div><span>Bonus de instrumento</span><b>+${GEAR_T.bonus[nx]}</b></div></div><div class="row"><button class="go" data-close>¡A tocar!</button></div>`);
}
function buyBand(k) {
  if (busy) return;
  const g = BANDGEAR[k], nx = S.gear[k] + 1;
  if (nx >= g.n.length) return;
  if (S.money < g.cost[nx]) return toast(g.n[nx] + ' sale $' + fmt(g.cost[nx]) + '. No alcanza la plata.');
  S.money -= g.cost[nx]; S.gear[k] = nx; stat('buys'); T3.bought = 2;
  log('🛒 Compraron: ' + g.n[nx].split(' (')[0]); sfx('buy');
  commit();
}
function rehearse() {
  if (busy) return;
  if (S.money < 50) return toast('No hay $50 para alquilar la sala.');
  if (S.energy < 20) return toast('La banda está fundida. Descansen primero (el sillón de la casa).');
  if (view !== 'ensayo') go('ensayo');
  const best = [...S.songs].sort((a, b) => b.q - a.q)[0];
  startAct('rehearse', 15, 'Ensayo en la sala', rehearseDone, {song:best});
}
function rehearseDone() {
  stat('rehearsals');
  S.money -= 50; S.energy -= 20;
  sfx('level');
  S.members.forEach(m => gainXP(m, 55));
  moodAll(-6);
  log('🥁 Ensayo intenso en la sala: todos sumaron experiencia');
  advanceWeek(); commit();
  openModal(`<h2 class="px">¡Buen ensayo!</h2><p>La banda salió de la sala transpirada pero más afilada.</p><div class="res">${S.members.map(m => `<div><span>${esc(m.name)} · ${m.rol}</span><b>+55 XP · Nv ${m.lvl}</b></div>`).join('')}</div><div class="row"><button class="go" data-close>Seguir</button></div>`);
}
// ---------- Actividades animadas (componer, ensayar) ----------
function startAct(type, dur, label, done, extra) {
  busy = true; radio.pause(); if (AU.loop && !AU.loop.auto) stopMusic();
  stage.act = {type, t:0, dur, label, done, papers:[], bubbles:[], pops:[], ...(extra || {})};
  render(); scrollTo({top:0, behavior:'smooth'});
}
function endAct() {
  const a = stage.act; if (!a) return;
  stage.act = null; busy = false; stopMusic();
  a.done();
}
function rest() {
  if (busy) return;
  go('casa');
  startAct('rest', 10, 'Semana de descanso', restDone);
}
function restDone() {
  stat('rests');
  S.energy = Math.min(100, S.energy + 60);
  moodAll(20);
  log('😴 Descanso: ' + pick(['el bajista se fue de asado y volvió renovado.','durmieron hasta el mediodía toda la semana.','vieron un recital en YouTube y se inspiraron.','se juntaron a jugar a la Play.']));
  advanceWeek(); commit();
}
function gig(vi, mod) {
  const v = VENUES[vi];
  if (busy) return;
  if (!S.songs.length) return toast('Primero compongan al menos una canción.');
  if (S.energy < gigEnergy()) return toast('Necesitan ' + gigEnergy() + ' de energía para tocar.');
  if (S.fans < v.unlock) return;
  if (!mod && maybeShowEvent(vi)) return;
  mod = mod || {};
  S.energy -= gigEnergy();
  let set = S.setlist.map(id => S.songs.find(x => x.id === id)).filter(Boolean);
  if (!set.length) set = [...S.songs].sort((a, b) => b.q * fresh(b) - a.q * fresh(a)).slice(0, 3);
  const fr = set.reduce((a, x) => a + fresh(x), 0) / set.length;
  const sq = set.reduce((a, x) => a + x.q * fresh(x), 0) / set.length;
  const mood0 = avg('mood');
  let perf = sq * .6 + avg('skill') * 2 + avg('car') * 1.5 + (mood0 - 60) * .25 + R(-10, 10);
  let ev = null;
  const prob = S.members.find(m => TRAITS[m.trait]?.risk);
  if (mod.title) { ev = [mod.title + ': ' + mod.msg, 0]; }
  else if (prob && Math.random() < .25) {
    ev = [prob.name + pick([' se peleó con el sonidista', ' llegó pasado de copas', ' se fue del escenario en el medio de un tema']), -14];
    perf += ev[1];
  } else if (Math.random() < .18) {
    ev = pick([['El baterista llegó tarde y arrancaron sin él', -12], ['Se cortó la luz en el medio del show', -15], ['El público coreó todo el set', 12], ['Una radio transmitió el show en vivo', 10]]);
    perf += ev[1];
  }
  perf += BANDGEAR.sonido.v[S.gear.sonido] + (mod.perf || 0);
  perf = Math.max(5, Math.min(100, Math.round(perf)));
  let broke = null;
  const owned = Object.values(INST).filter(x => S.gear[x.key] >= 1);
  if (owned.length && Math.random() < .05) { const x = pick(owned); broke = x.n[S.gear[x.key]]; S.gear[x.key]--; log('💥 Se rompió la ' + broke.toLowerCase() + ' en pleno show. Volvieron al equipo anterior.'); }
  set.forEach(x => x.plays++);
  moodAll(perf >= 60 ? 6 : -6);
  if (S.gear.van === 2) moodAll(4);
  const att = Math.round(Math.min(v.cap, v.base + S.fans * v.pull * R(.8, 1.2)) * (mod.att || 1));
  const trendHit = set.some(s => s.g.includes(S.trend));
  const fansG = Math.round(att * perf / 100 * .9 * (trendHit ? 1.3 : 1) * (mod.fans || 1));
  S.yearStats = S.yearStats || {fansStart:0, bestPerf:0}; S.yearStats.bestPerf = Math.max(S.yearStats.bestPerf || 0, perf);
  const cash = att * v.ticket - v.cost;
  S.money += cash; S.fans += fansG;
  S.members.forEach(m => gainXP(m, 45 + m.car * 3 + vi * 15));
  log('🎤 Tocaron en ' + v.n + ' para ' + fmt(att) + ' personas · show ' + perf + '/100 · +' + fmt(fansG) + ' fans');
  if (ev && !mod.title) log((ev[1] > 0 ? '🔥 ' : '⚡ ') + ev[0]);
  const won = v.id === 'estadio' && att >= v.cap * .97 && !S.won;
  if (won) { S.won = true; stat('wins'); }
  stat('gigs');
  advanceWeek();
  busy = true; stage.crowd = []; radio.pause(); if (AU.loop && !AU.loop.auto) stopMusic();
  const showDur = SONG_SECS * set.length;
  stage.show = {venue:vi, t:0, dur:showDur, songs:set, crowd:Math.min(70, Math.max(4, Math.round(Math.sqrt(att) * 2.2))), perf};
  render(); scrollTo({top:0, behavior:'smooth'});
  setTimeout(() => {
    stage.show = null; busy = false; stopMusic(); commit();
    sfx('cheer'); if (cash > 0) setTimeout(() => sfx('cash'), 700);
    openModal(`<h2 class="px">${perf >= 70 ? '¡Show histórico!' : perf >= 45 ? 'Buen show' : 'Show flojo'}</h2>
      <p>${esc(v.n)} · setlist: ${set.map(s => '"' + esc(s.title) + '"').join(', ')}</p>
      <div class="res"><div><span>Público</span><b>${fmt(att)} / ${fmt(v.cap)}</b></div>
        <div><span>Rendimiento</span><b>${perf}/100</b></div>
        <div><span>Frescura del repertorio</span><b>${Math.round(fr * 100)}%${fr < .7 ? ' (el público ya los conoce de memoria)' : ''}</b></div>
        <div><span>Ánimo de la banda</span><b>${moodFace(mood0)} ${Math.round(mood0)}</b></div>
        <div><span>Fans nuevos</span><b>+${fmt(fansG)}${trendHit ? ' (tema de moda)' : ''}</b></div>
        <div><span>Plata</span><b>${cash >= 0 ? '+' : '−'}$${fmt(Math.abs(cash))}</b></div>
        ${ev ? `<div><span>Imprevisto</span><b>${esc(ev[0])}</b></div>` : ''}
        ${broke ? `<div><span>Se rompió</span><b>${esc(broke)}</b></div>` : ''}</div>
      ${won ? '<p style="color:var(--sup);font-weight:700">🏆 ¡LLENARON EL ESTADIO! La banda es leyenda. Podés seguir jugando.</p>' : ''}
      <div class="row"><button class="go" data-close>Seguir</button></div>`);
  }, showDur * 1000);
}

