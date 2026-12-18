// Banda Tycoon · scene2d.js
// Escenas en pixel art 2D (se usan solo si el navegador no puede mostrar 3D).
// Todos los archivos comparten el mismo ámbito global y se cargan en el orden de index.html.

// ================= PIXEL ART =================
const cv = $('stage'), ctx = cv.getContext('2d');
const stage = {show:null, notes:0, levelUp:0, zzz:0, parts:[], crowd:[], hover:null, walk:[]};
function r(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); }
function txt(s, x, y, col, size = 6, align = 'center') { ctx.font = (size > 7 ? 'bold ' : '') + size + 'px monospace'; ctx.textAlign = align; ctx.fillStyle = col; ctx.fillText(s, x, y); }

function person(c, x, y, m, bob, inst, arm) {
  const L = m.look;
  y += bob;
  if (inst !== 'drums') {
    r(c, x - 3, y - 7, 2, 7, '#2a3f6e'); r(c, x + 1, y - 7, 2, 7, '#2a3f6e');
    r(c, x - 4, y - 1, 3, 1, '#1b1b1b'); r(c, x + 1, y - 1, 3, 1, '#1b1b1b');
  }
  r(c, x - 4, y - 15, 8, 8, L.shirt);
  r(c, x - 3, y - 21, 6, 6, L.skin);
  r(c, x - 3, y - 22, 6, 2, L.hair);
  if (L.long) { r(c, x - 4, y - 21, 1, 6, L.hair); r(c, x + 3, y - 21, 1, 6, L.hair); }
  r(c, x - 2, y - 19, 1, 1, '#1b1b1b'); r(c, x + 1, y - 19, 1, 1, '#1b1b1b');
  r(c, x - 5, y - 15, 1, 5, L.skin); r(c, x + 4, y - 15 - (arm ? 3 : 0), 1, 5, L.skin);
  if (inst === 'guitar' || inst === 'bass') {
    const col = inst === 'guitar' ? '#ff3b3b' : '#1f1f1f';
    r(c, x - 3, y - 12, 6, 4, col); r(c, x - 1, y - 11, 2, 2, '#121018');
    const len = inst === 'bass' ? 9 : 7;
    for (let i = 0; i < len; i++) r(c, x + 3 + i, y - 12 - Math.floor(i / 2), 1, 1, '#c9a06b');
    r(c, x - 4, y - 14, 8, 1, '#4a2e1c');
  } else if (inst === 'mic') {
    r(c, x + 6, y - 18, 1, 18, '#8a8f99'); r(c, x + 5, y - 20, 3, 2, '#c3ced6'); r(c, x + 4, y - 1, 5, 1, '#8a8f99');
  }
}
function drumKit(c, x, y, hit) {
  r(c, x - 9, y - 10, 18, 10, '#f3eee6'); r(c, x - 8, y - 9, 16, 8, '#ff3b3b'); r(c, x - 3, y - 6, 6, 2, '#f3eee6');
  r(c, x - 14, y - 14, 6, 3, '#d9d9d9'); r(c, x + 8, y - 14, 6, 3, '#d9d9d9');
  r(c, x - 15 + (hit ? 0 : 1), y - 18 - (hit ? 1 : 0), 8, 1, '#e8c15a'); r(c, x + 9, y - 19 + (hit ? 1 : 0), 8, 1, '#e8c15a');
  r(c, x - 11, y - 17, 1, 17, '#8a8f99'); r(c, x + 12, y - 18, 1, 18, '#8a8f99');
}
function portrait(c, m) {
  const g = c.getContext('2d'); g.clearRect(0, 0, 16, 24);
  person(g, 8, 24, m, 0, m.rol === 'Guitarra' ? 'guitar' : m.rol === 'Bajo' ? 'bass' : '', false);
}

// ---------- La casa de la banda ----------
const SPOTS = [
  {id:'banda', x:84, y:18, w:34, h:30, label:'BANDA'},
  {id:'componer', x:80, y:84, w:48, h:30, label:'COMPONER'},
  {id:'ensayo', x:130, y:34, w:38, h:78, label:'SALA'},
  {id:'diario', x:172, y:78, w:44, h:34, label:'DIARIO'},
  {id:'avisos', x:174, y:18, w:36, h:40, label:'AVISOS'},
  {id:'tienda', x:220, y:64, w:46, h:48, label:'EQUIPOS'},
  {id:'canciones', x:214, y:22, w:52, h:38, label:'DISCOS'},
  {id:'shows', x:268, y:34, w:42, h:78, label:'SHOWS'},
  {id:'descansar', x:12, y:82, w:68, h:32, label:'DESCANSAR'}
];
function drawHouse(t, still) {
  const c = ctx;
  // pared y piso
  r(c, 0, 0, 320, 112, '#3b2f4a');
  for (let x = 0; x < 320; x += 8) r(c, x, 0, 4, 108, '#43354f');
  r(c, 0, 108, 320, 4, '#2a2033');
  r(c, 0, 112, 320, 38, '#5a3d2b');
  for (let y = 118; y < 150; y += 8) { r(c, 0, y, 320, 1, '#4a3122'); for (let x = (y / 8 % 2) * 20; x < 320; x += 40) r(c, x, y - 7, 1, 7, '#4a3122'); }
  r(c, 96, 124, 130, 18, '#8e1b2a'); r(c, 98, 126, 126, 14, '#a3243a'); r(c, 100, 132, 122, 1, '#ffd23f');
  // ventana
  r(c, 18, 16, 54, 46, '#2a2033'); r(c, 21, 19, 48, 40, '#0b1030');
  for (let i = 0; i < 9; i++) r(c, 23 + (i * 17) % 44, 21 + (i * 11) % 34, 1, 1, '#f3eee6');
  r(c, 56, 24, 6, 6, '#f3eee6'); r(c, 58, 24, 4, 4, '#0b1030');
  r(c, 44, 19, 2, 40, '#2a2033'); r(c, 21, 38, 48, 2, '#2a2033');
  r(c, 14, 14, 6, 52, '#c0392b'); r(c, 70, 14, 6, 52, '#c0392b');
  // foto de la banda
  r(c, 86, 20, 30, 26, '#c9a06b'); r(c, 88, 22, 26, 22, '#5fb4ff'); r(c, 88, 38, 26, 6, '#3fbf3f');
  S.members.forEach((m, i) => { const x = 89 + i * 6; r(c, x, 34, 4, 8, m.look.shirt); r(c, x, 29, 4, 4, m.look.skin); r(c, x, 28, 4, 2, m.look.hair); });
  // sillón
  r(c, 16, 86, 60, 12, '#8e1b2a'); r(c, 16, 96, 60, 14, '#a3243a'); r(c, 12, 92, 7, 20, '#8e1b2a'); r(c, 73, 92, 7, 20, '#8e1b2a');
  r(c, 46, 98, 1, 10, '#7a1626'); r(c, 22, 89, 10, 8, '#ffd23f'); r(c, 16, 110, 3, 3, '#2a2033'); r(c, 73, 110, 3, 3, '#2a2033');
  if (stage.zzz > 0) txt('z Z z', 46, 80 - (2.5 - stage.zzz) * 6, '#f3eee6', 7);
  // teclado
  r(c, 90, 104, 2, 10, '#666'); r(c, 116, 104, 2, 10, '#666'); r(c, 88, 106, 32, 1, '#666');
  r(c, 82, 97, 44, 7, '#1b1b1b'); r(c, 84, 99, 40, 3, '#f3eee6');
  for (let x = 86; x < 122; x += 4) r(c, x, 99, 1, 2, '#1b1b1b');
  r(c, 84, 98, 3, 1, '#ff3b3b'); r(c, 89, 98, 3, 1, '#3fd28a');
  r(c, 100, 86, 10, 10, '#f3eee6'); r(c, 101, 87, 8, 1, '#a9a1b8'); r(c, 101, 89, 8, 1, '#a9a1b8'); r(c, 101, 91, 6, 1, '#a9a1b8'); // partitura
  // puerta de la sala
  r(c, 132, 46, 34, 66, '#4a2e1c'); r(c, 130, 44, 38, 2, '#2a2033');
  r(c, 136, 52, 11, 24, '#5a3a22'); r(c, 151, 52, 11, 24, '#5a3a22'); r(c, 136, 80, 11, 26, '#5a3a22'); r(c, 151, 80, 11, 26, '#5a3a22');
  r(c, 160, 80, 2, 3, '#e8c15a');
  r(c, 135, 35, 28, 9, '#121018'); txt('SALA', 149, 42, '#ffd23f');
  // escritorio con el diario
  r(c, 172, 96, 44, 4, '#6b4423'); r(c, 174, 100, 3, 12, '#6b4423'); r(c, 211, 100, 3, 12, '#6b4423');
  r(c, 184, 90, 18, 6, '#f4ecd8'); r(c, 184, 90, 18, 1, '#8e1b2a'); r(c, 193, 90, 1, 6, '#c9a06b');
  r(c, 186, 92, 5, 1, '#5fb4ff'); r(c, 195, 92, 5, 1, '#5fb4ff'); r(c, 186, 94, 4, 1, '#5fb4ff');
  r(c, 204, 92, 7, 1, '#ff3b3b');
  r(c, 177, 80, 1, 16, '#888'); r(c, 173, 78, 10, 4, '#ffd23f');
  c.fillStyle = 'rgba(255,210,63,.10)'; c.beginPath(); c.moveTo(174, 82); c.lineTo(170, 96); c.lineTo(198, 96); c.lineTo(182, 82); c.fill();
  // tablón de avisos (corcho con papelitos, uno por candidato)
  r(c, 174, 20, 36, 30, '#6b4423'); r(c, 176, 22, 32, 26, '#c9a06b');
  for (let i = 0; i < 12; i++) r(c, 177 + (i * 7) % 30, 23 + (i * 5) % 24, 1, 1, '#a07a4a');
  (S.cands || []).slice(0, 5).forEach((cd, i) => {
    const px = 178 + (i % 3) * 10, py = 24 + Math.floor(i / 3) * 12;
    r(c, px, py, 8, 10, '#f4ecd8'); r(c, px + 1, py + 3, 6, 1, '#a9a1b8'); r(c, px + 1, py + 5, 5, 1, '#a9a1b8');
    r(c, px + 3, py - 1, 2, 2, RAR[cd.rar].c);
  });
  // rincón de equipos: guitarra colgada (color = nivel) y ampli (tamaño = equipo de sonido)
  const gl = S.gear ? S.gear.guitarra : 0, gc = GEAR_T.col[gl];
  r(c, 240, 64, 6, 2, '#2a2033'); r(c, 242, 66, 2, 14, '#c9a06b'); r(c, 238, 80, 10, 12, gc); r(c, 236, 84, 14, 7, gc); r(c, 241, 84, 4, 3, '#121018');
  if (gl >= 3) { r(c, 236, 80, 1, 1, '#f3eee6'); r(c, 251, 78, 1, 1, '#f3eee6'); }
  const sl = S.gear ? S.gear.sonido : 0, aw = 14 + sl * 3;
  r(c, 256 - aw / 2 + 4, 112 - (12 + sl * 2), aw, 12 + sl * 2, '#1b1b1b'); r(c, 258 - aw / 2 + 4, 114 - (12 + sl * 2), aw - 4, 3, '#555');
  // estante de discos: un disco por cada canción grabada
  r(c, 214, 40, 52, 3, '#6b4423'); r(c, 214, 58, 52, 3, '#6b4423');
  r(c, 216, 43, 2, 6, '#4a2e17'); r(c, 262, 43, 2, 6, '#4a2e17');
  const recs = S.songs.filter(s => s.rec).slice().reverse();
  recs.slice(0, 20).forEach((s, i) => {
    const row = i < 10 ? 0 : 1, col = i % 10;
    r(c, 216 + col * 5, row ? 46 : 28, 4, 12, GEN[s.g[0]].c);
    r(c, 216 + col * 5, row ? 46 : 28, 4, 1, '#f3eee6');
  });
  if (!recs.length) txt('vacío', 240, 37, '#6f6680');
  // puerta de salida a los shows
  r(c, 270, 46, 38, 66, '#2e5a3f'); r(c, 268, 44, 42, 2, '#2a2033');
  r(c, 275, 54, 28, 32, '#ffd23f'); r(c, 277, 56, 24, 28, '#ff3b3b'); txt('LIVE', 289, 68, '#ffd23f', 8); r(c, 279, 74, 20, 1, '#f3eee6'); r(c, 282, 78, 14, 1, '#f3eee6');
  r(c, 302, 88, 2, 3, '#e8c15a');
  r(c, 275, 35, 28, 9, '#121018'); txt('SALIDA', 289, 42, '#3fd28a');
  if (still) return;
  // integrantes paseando por la casa
  if (stage.walk.length !== 4) stage.walk = S.members.map((m, i) => ({x: 50 + i * 70, tx: 50 + i * 70, wait: R(0, 3)}));
  S.members.forEach((m, i) => {
    const w = stage.walk[i];
    if (Math.abs(w.tx - w.x) < 1) { w.wait -= 1 / 60; if (w.wait <= 0) { w.tx = R(20, 300); w.wait = R(2, 6); } }
    else w.x += Math.sign(w.tx - w.x) * .35;
    const moving = Math.abs(w.tx - w.x) >= 1;
    const py = 140 + (i % 2) * 6;
    person(c, w.x, py, m, moving && Math.floor(t * 6 + i) % 2 ? -1 : 0, '', false);
    if (m.mood < 30 && Math.floor(t * 2) % 2) { r(c, w.x - 1, py - 32, 2, 5, '#ff3b3b'); r(c, w.x - 1, py - 26, 2, 2, '#ff3b3b'); }
  });
  // carteles de cada lugar
  for (const s of SPOTS) {
    const on = stage.hover === s.id;
    if (on) { c.strokeStyle = '#ffd23f'; c.lineWidth = 1; c.strokeRect(s.x + .5, s.y + .5, s.w - 1, s.h - 1); }
    const lw = s.label.length * 4 + 6, lx = s.x + s.w / 2 - lw / 2, ly = s.y + s.h - 2;
    if (s.id === 'ensayo' || s.id === 'shows' || s.id === 'canciones' || s.id === 'banda') continue;
    r(c, lx, ly - 7, lw, 9, on ? '#ffd23f' : 'rgba(18,16,24,.8)');
    txt(s.label, s.x + s.w / 2, ly, on ? '#121018' : '#f3eee6');
  }
  for (const s of SPOTS) {
    if (!['canciones', 'banda'].includes(s.id)) continue;
    const on = stage.hover === s.id, lw = s.label.length * 4 + 6, lx = s.x + s.w / 2 - lw / 2, ly = s.y + s.h + 8;
    r(c, lx, ly - 7, lw, 9, on ? '#ffd23f' : 'rgba(18,16,24,.8)');
    txt(s.label, s.x + s.w / 2, ly, on ? '#121018' : '#f3eee6');
  }
}

function background(vi, t) {
  const c = ctx;
  if (vi === null) {
    r(c, 0, 0, 320, 112, '#2a3440');
    for (let y = 4; y < 100; y += 8) for (let x = (y / 8 % 2) * 4; x < 320; x += 8) r(c, x, y, 4, 4, '#323e4c');
    r(c, 12, 30, 40, 24, '#121018'); r(c, 14, 32, 36, 20, '#3a2b20'); r(c, 20, 37, 24, 3, '#ffd23f'); r(c, 20, 43, 16, 2, '#f3eee6');
    txt('SALA DE ENSAYO', 312, 12, '#a9a1b8', 7, 'right');
  } else if (vi === 0) {
    r(c, 0, 0, 320, 112, '#5a2d22');
    for (let y = 0; y < 112; y += 6) { r(c, 0, y, 320, 1, '#4a241b'); for (let x = (y / 6 % 2) * 6; x < 320; x += 12) r(c, x, y, 1, 6, '#4a241b'); }
    r(c, 250, 18, 50, 14, '#121018'); txt('BAR', 275, 28, '#ff3b3b', 8);
  } else if (vi === 1) {
    r(c, 0, 0, 320, 112, '#17121f');
    for (let i = 0; i < 6; i++) { const cx = 30 + i * 52 + Math.sin(t * 2 + i) * 10; c.fillStyle = ['rgba(255,59,59,.18)','rgba(95,180,255,.18)','rgba(255,210,63,.18)'][i % 3]; c.beginPath(); c.moveTo(cx, 0); c.lineTo(cx - 22, 112); c.lineTo(cx + 22, 112); c.fill(); }
  } else if (vi === 2) {
    r(c, 0, 0, 320, 112, '#5e0f1b');
    for (let x = 0; x < 320; x += 10) { r(c, x, 0, 4, 112, '#8e1b2a'); r(c, x + 4, 0, 2, 112, '#a3243a'); }
    r(c, 0, 0, 320, 10, '#d4a63a'); for (let x = 0; x < 320; x += 16) r(c, x, 10, 8, 4, '#d4a63a');
  } else {
    r(c, 0, 0, 320, 112, '#0b1030');
    for (let i = 0; i < 40; i++) r(c, (i * 73) % 320, (i * 37) % 70, 1, 1, '#f3eee6');
    for (const x of [20, 300]) { r(c, x, 10, 2, 100, '#555'); r(c, x - 8, 6, 18, 6, '#f3eee6'); c.fillStyle = 'rgba(255,255,220,.08)'; c.beginPath(); c.moveTo(x, 10); c.lineTo(160, 112); c.lineTo(x < 160 ? 60 : 260, 112); c.fill(); }
    r(c, 60, 14, 200, 40, '#121018'); r(c, 62, 16, 196, 36, '#1d2a55');
    txt(S.band.toUpperCase().slice(0, 28), 160, 38, '#ffd23f', 10);
  }
  r(c, 0, 100, 320, 12, '#2b2233'); r(c, 0, 100, 320, 1, '#4a3d5a');
  r(c, 232, 92, 60, 8, '#3d3248');
  r(c, 44, 82, 14, 18, '#1b1b1b'); r(c, 46, 84, 10, 10, '#333'); r(c, 222, 84, 12, 16, '#1b1b1b'); r(c, 224, 86, 8, 8, '#333');
}

function drawStageScene(t, vi) {
  const c = ctx, sh = stage.show;
  background(vi, t);
  const reh = stage.act && stage.act.type === 'rehearse';
  const playing = !!sh || stage.notes > 0 || reh;
  const speed = reh ? 4 + 7 * (stage.act.t / stage.act.dur) : 6;
  const beat = playing ? Math.floor(t * speed) % 2 : 0;
  const M = S.members;
  person(c, 262, 98, M[3], playing ? -beat : 0, 'drums', playing && beat);
  drumKit(c, 262, 100, playing && beat);
  person(c, 90, 100, M[1], playing ? -beat : 0, 'guitar', false);
  person(c, 200, 100, M[2], playing ? -(1 - beat) : 0, 'bass', false);
  person(c, 148, 100, M[0], playing ? -beat : 0, 'mic', playing && Math.floor(t * 2) % 2);
  r(c, 0, 112, 320, 38, '#121018');
  if (sh) {
    if (stage.crowd.length !== sh.crowd) {
      stage.crowd = Array.from({length: sh.crowd}, (_, i) => ({x: RI(4, 316), y: 118 + (i % 4) * 8 + RI(0, 4), h: pick(HAIR), s: pick(SHIRT), p: Math.random() * 6}));
      stage.crowd.sort((a, b) => a.y - b.y);
    }
    for (const p of stage.crowd) {
      const jump = sh.perf > 45 && Math.sin(t * 9 + p.p) > .3 ? -2 : 0;
      r(c, p.x - 3, p.y + jump + 4, 6, 10, p.s);
      r(c, p.x - 2, p.y + jump - 1, 4, 5, '#d9a06b'); r(c, p.x - 2, p.y + jump - 2, 4, 2, p.h);
      if (sh.perf > 60 && Math.sin(t * 5 + p.p) > 0) { r(c, p.x - 4, p.y + jump - 4, 1, 5, '#d9a06b'); r(c, p.x + 3, p.y + jump - 4, 1, 5, '#d9a06b'); }
    }
    r(c, 6, 4, 150, 12, 'rgba(0,0,0,.6)');
    txt('EN VIVO · ' + VENUES[sh.venue].n.toUpperCase().slice(0, 24), 10, 13, '#ffd23f', 8, 'left');
    if (sh.songs) { const i = Math.min(sh.songs.length - 1, Math.floor(sh.t / SONG_SECS)), nm = '♪ ' + (i + 1) + '/' + sh.songs.length + ' "' + sh.songs[i].title + '"';
      r(c, 160, 4, 154, 12, 'rgba(0,0,0,.6)'); txt(nm.slice(0, 34), 310, 13, '#f3eee6', 7, 'right'); }
  } else if (view === 'shows') {
    txt('Elegí un lugar abajo para salir a tocar', 160, 134, '#6f6680', 8);
  } else {
    if (reh) drawRehearseFx(t); else txt('La sala está lista para ensayar', 160, 134, '#6f6680', 8);
  }
}

const PHASES = {
  compose:['Buscando la melodía…', 'Escribiendo la letra…', 'Puliendo el estribillo…'],
  rehearse:['Afinando los instrumentos…', 'Repasando el setlist…', '¡Sacando los temas de memoria!'],
  record:['Grabando la batería…', 'Grabando guitarras y bajo…', 'Grabando la voz…'],
  rest:['Durmiendo la siesta…', 'Maratón de Play…', 'Recargando energía…']
};
function drawProgress(a) {
  const p = Math.min(1, a.t / a.dur), ph = PHASES[a.type][Math.min(2, Math.floor(p * 3))];
  r(ctx, 8, 4, 304, 22, 'rgba(18,16,24,.85)');
  txt(a.label.toUpperCase().slice(0, 44), 14, 13, '#ffd23f', 7, 'left');
  txt(ph, 306, 13, '#f3eee6', 7, 'right');
  r(ctx, 14, 17, 292, 5, '#3d3248'); r(ctx, 14, 17, Math.round(292 * p), 5, '#ffd23f');
}
function bulb(x, y) {
  r(ctx, x - 2, y - 4, 5, 5, '#ffd23f'); r(ctx, x - 1, y + 1, 3, 2, '#a9a1b8');
  r(ctx, x - 5, y - 2, 2, 1, '#ffd23f'); r(ctx, x + 4, y - 2, 2, 1, '#ffd23f'); r(ctx, x, y - 8, 1, 2, '#ffd23f');
}
function drawComposing(t, a) {
  const c = ctx, M = S.members, p = a.t / a.dur;
  drawHouse(t, true);
  const fast = Math.floor(t * 8) % 2, slow = Math.floor(t * 3) % 2;
  // voz en el teclado (brazo tocando)
  person(c, 104, 122, M[0], 0, '', fast);
  // guitarra en el sillón, rasgueando
  person(c, 46, 112, M[1], slow ? -1 : 0, 'guitar', false);
  r(c, 44 + (fast ? 1 : 0), 101, 1, 3, M[1].look.skin);
  // bajista escribiendo en el cuaderno (la lapicera va y viene)
  person(c, 194, 122, M[2], 0, '', false);
  r(c, 186 + Math.round((Math.sin(t * 4) + 1) * 6), 91, 2, 1, '#2b1d1a');
  r(c, 186, 93, Math.round(14 * ((a.t % 6) / 6)), 1, '#5fb4ff');
  // baterista marcando el ritmo con los palillos
  person(c, 244, 132, M[3], fast ? -1 : 0, '', fast);
  r(c, 237, 113 - (fast ? 2 : 0), 1, 5, '#e8c15a'); r(c, 250, 111 + (fast ? 2 : 0), 1, 5, '#e8c15a');
  // globitos de ideas
  if (Math.random() < .012) { const i = RI(0, 3), xs = [104, 46, 194, 244], ys = [96, 86, 96, 106]; a.bubbles.push({x: xs[i], y: ys[i], life: 2.2, kind: Math.random() < .45 ? 'bulb' : 'note'}); }
  for (let i = a.bubbles.length - 1; i >= 0; i--) {
    const b = a.bubbles[i]; b.life -= 1 / 60;
    if (b.life <= 0) { a.bubbles.splice(i, 1); continue; }
    const by = b.y - 16 - (2.2 - b.life) * 3;
    r(c, b.x - 7, by - 8, 15, 12, '#f3eee6'); r(c, b.x - 8, by - 6, 17, 8, '#f3eee6');
    r(c, b.x - 2, by + 5, 2, 2, '#f3eee6'); r(c, b.x - 4, by + 8, 1, 1, '#f3eee6');
    if (b.kind === 'bulb') bulb(b.x, by - 1);
    else { r(c, b.x - 3, by - 1, 3, 2, '#121018'); r(c, b.x, by - 6, 1, 6, '#121018'); r(c, b.x, by - 6, 3, 1, '#121018'); }
  }
  // bollos de papel: ideas descartadas que vuelan al piso
  if (Math.random() < .01 && a.papers.length < 14) a.papers.push({x: 194, y: 96, vx: R(-40, 40), vy: -R(30, 55), ground: R(128, 146), done: false});
  for (const b of a.papers) {
    if (!b.done) { b.vy += 140 / 60; b.x += b.vx / 60; b.y += b.vy / 60; if (b.y >= b.ground && b.vy > 0) { b.y = b.ground; b.done = true; } }
    r(c, b.x - 1, b.y - 1, 3, 3, '#f4ecd8'); r(c, b.x, b.y, 1, 1, '#a9a1b8');
  }
  // notitas saliendo del teclado y la guitarra
  if (Math.random() < .15) stage.parts.push({x: pick([104, 46]) + R(-6, 6), y: 92, vy: -R(10, 20), life: 1.4, col: pick(['#ffd23f', '#ff7cc0', '#5fb4ff'])});
  drawProgress(a);
}
function headphones(x, y) { r(ctx, x - 4, y - 23, 8, 1, '#1b1b1b'); r(ctx, x - 5, y - 21, 2, 4, '#1b1b1b'); r(ctx, x + 3, y - 21, 2, 4, '#1b1b1b'); }
function drawRecording(t, a) {
  const c = ctx, M = S.members, p = a.t / a.dur, ph = Math.min(2, Math.floor(p * 3));
  const col = GEN[a.song.g[0]].c, fast = Math.floor(t * 7) % 2;
  // estudio: paneles acústicos
  r(c, 0, 0, 320, 150, '#1f2a33');
  for (let y = 30; y < 110; y += 12) for (let x = 4; x < 156; x += 12) r(c, x, y, 10, 10, '#26333e');
  r(c, 0, 110, 320, 40, '#2b2233');
  // monitores y consola
  r(c, 22, 62, 12, 18, '#1b1b1b'); r(c, 25, 66, 6, 6, '#444'); r(c, 25, 74, 6, 4, '#444');
  r(c, 128, 62, 12, 18, '#1b1b1b'); r(c, 131, 66, 6, 6, '#444'); r(c, 131, 74, 6, 4, '#444');
  person(c, 80, 104, {look:{hair:'#1b1b1b', shirt:'#3b5a9a', skin:'#d9a06b', long:false}}, 0, '', fast && ph === 2);
  headphones(80, 104);
  r(c, 16, 92, 128, 20, '#121018'); r(c, 18, 94, 124, 16, '#2a2a2a');
  for (let i = 0; i < 16; i++) {
    r(c, 22 + i * 7, 96, 1, 11, '#555');
    r(c, 21 + i * 7, 97 + Math.round((Math.sin(t * 1.5 + i) + 1) * 4), 3, 2, i % 4 === 0 ? '#ff3b3b' : '#ffd23f');
  }
  for (let i = 0; i < 2; i++) { const lv = Math.round((Math.sin(t * 9 + i * 2) + 1) * 5 + 2); r(c, 60 + i * 6, 88 - lv, 4, lv, lv > 10 ? '#ff3b3b' : lv > 7 ? '#ffd23f' : '#3fd28a'); }
  // vidrio a la cabina
  r(c, 158, 22, 156, 80, '#555'); r(c, 161, 25, 150, 74, '#2a3440');
  for (let y = 28; y < 96; y += 8) for (let x = 163 + ((y / 8) % 2) * 4; x < 308; x += 8) r(c, x, y, 4, 4, '#323e4c');
  // la banda graba por pistas
  if (ph === 0) { person(c, 236, 92, M[3], fast ? -1 : 0, 'drums', fast); drumKit(c, 236, 94, fast); headphones(236, 92); }
  else if (ph === 1) { person(c, 205, 96, M[1], fast ? -1 : 0, 'guitar', false); headphones(205, 96); person(c, 268, 96, M[2], fast ? 0 : -1, 'bass', false); headphones(268, 96); }
  else { person(c, 236, 96, M[0], 0, 'mic', fast); headphones(236, 96); r(c, 246, 74, 6, 8, '#121018'); r(c, 247, 75, 4, 6, '#3a3a3a'); }
  c.fillStyle = 'rgba(255,255,255,.06)'; c.beginPath(); c.moveTo(170, 25); c.lineTo(200, 25); c.lineTo(175, 99); c.lineTo(161, 99); c.fill();
  // luz REC
  r(c, 168, 30, 28, 10, '#121018'); if (Math.floor(t * 2) % 2) { r(c, 171, 33, 4, 4, '#ff3b3b'); txt('REC', 186, 38, '#ff3b3b', 7); } else txt('REC', 186, 38, '#5a2d22', 7);
  // onda de sonido
  r(c, 8, 116, 304, 28, '#121018');
  const end = 10 + Math.round(300 * p);
  for (let x = 10; x < end; x += 2) { const h = Math.max(1, Math.round(Math.abs(Math.sin(x * .31) + Math.sin(x * .07 + 1) * .8) * 6)); r(c, x, 130 - h, 1, h * 2, col); }
  r(c, end, 118, 1, 24, '#f3eee6');
  drawProgress(a);
}
function sleepFace(x, y, m) { r(ctx, x - 2, y - 19, 4, 1, m.look.skin); r(ctx, x - 2, y - 18, 2, 1, '#1b1b1b'); r(ctx, x + 1, y - 18, 2, 1, '#1b1b1b'); }
function drawResting(t, a) {
  const c = ctx, M = S.members;
  drawHouse(t, true);
  c.fillStyle = 'rgba(10,10,45,.35)'; c.fillRect(0, 0, 320, 150);
  // tele y consola en el piso
  r(c, 236, 104, 30, 20, '#1b1b1b'); const tv = ['#5fb4ff', '#3fd28a', '#ff7cc0', '#ffd23f'][Math.floor(t * 3) % 4];
  r(c, 238, 106, 26, 14, tv); r(c, 240, 112, 6, 4, '#121018'); r(c, 252, 108, 5, 5, '#ff3b3b'); r(c, 246, 124, 10, 2, '#1b1b1b');
  c.fillStyle = 'rgba(95,180,255,.10)'; c.beginPath(); c.moveTo(236, 124); c.lineTo(220, 150); c.lineTo(282, 150); c.lineTo(266, 124); c.fill();
  // dos en el sillón
  person(c, 32, 108, M[0], 0, '', false); sleepFace(32, 108, M[0]);
  person(c, 62, 108, M[1], Math.floor(t) % 2 ? 0 : 1, '', false); sleepFace(62, 108 + (Math.floor(t) % 2 ? 0 : 1), M[1]);
  // uno tirado en la alfombra
  const L = M[2].look, lx = 130, ly = 132;
  r(c, lx - 10, ly + 1, 10, 3, '#2a3f6e'); r(c, lx, ly - 1, 12, 6, L.shirt); r(c, lx + 12, ly - 2, 6, 6, L.skin); r(c, lx + 18, ly - 2, 2, 6, L.hair);
  r(c, lx + 14, ly + 1, 2, 1, '#1b1b1b');
  // uno jugando a la Play
  person(c, 251, 146, M[3], Math.floor(t * 4) % 2 ? -1 : 0, '', Math.floor(t * 6) % 2);
  r(c, 247, 132, 8, 3, '#1b1b1b');
  // Zzz flotando
  if (Math.random() < .04) { const z = pick([[32, 84], [62, 84], [146, 124]]); a.pops.push({x: z[0], y: z[1], life: 2}); }
  for (let i = a.pops.length - 1; i >= 0; i--) {
    const o = a.pops[i]; o.life -= 1 / 60; o.y -= .3; o.x += Math.sin(o.life * 4) * .3;
    if (o.life <= 0) { a.pops.splice(i, 1); continue; }
    txt(o.life > 1.3 ? 'z' : o.life > .6 ? 'Z' : 'Z', o.x, o.y, '#f3eee6', o.life > 1.3 ? 6 : 8);
  }
  // barra de energía cargándose
  const e = Math.min(100, S.energy + 60 * (a.t / a.dur));
  r(c, 8, 28, 96, 18, 'rgba(18,16,24,.85)'); r(c, 12, 39, 88, 4, '#3d3248'); r(c, 12, 39, Math.round(88 * e / 100), 4, '#3fd28a');
  txt('ENERGÍA ' + Math.round(e), 12, 36, '#3fd28a', 7, 'left');
  drawProgress(a);
}
function drawRehearseFx(t) {
  const a = stage.act, p = a.t / a.dur;
  const xs = [148, 90, 200, 262], ys = [100, 100, 100, 98];
  // gotas de transpiración (más cuanto más avanzan)
  if (p > .3 && Math.random() < .05 + p * .1) { const i = RI(0, 3); a.pops.push({x: xs[i] + R(-4, 4), y: ys[i] - 22, life: .8, kind: 'drop'}); }
  // +XP que salta
  if (Math.random() < .02) { const i = RI(0, 3); a.pops.push({x: xs[i], y: ys[i] - 26, life: 1.2, kind: 'xp'}); }
  for (let i = a.pops.length - 1; i >= 0; i--) {
    const o = a.pops[i]; o.life -= 1 / 60;
    if (o.life <= 0) { a.pops.splice(i, 1); continue; }
    if (o.kind === 'drop') { o.y += .6; r(ctx, o.x, o.y, 1, 2, '#5fb4ff'); }
    else { o.y -= .4; txt('+XP', o.x + 1, o.y + 1, '#121018', 7); txt('+XP', o.x, o.y, '#8f7dff', 7); }
  }
  txt(['Un, dos, tres, cuatro…', 'Otra vez desde el estribillo', '¡Más fuerte!'][Math.min(2, Math.floor(p * 3))], 160, 136, '#a9a1b8', 8);
  drawProgress(a);
}

function drawFx(t, playing) {
  const c = ctx;
  if (playing && Math.random() < .25) stage.parts.push({x: R(70, 280), y: 80, vy: -R(12, 24), life: 1.6, col: pick(['#ffd23f', '#ff7cc0', '#5fb4ff', '#f3eee6'])});
  for (let i = stage.parts.length - 1; i >= 0; i--) {
    const p = stage.parts[i]; p.life -= 1 / 60; p.y += p.vy / 60; p.x += Math.sin(t * 3 + i) * .2;
    if (p.life <= 0) { stage.parts.splice(i, 1); continue; }
    r(c, p.x, p.y, 2, 2, p.col); r(c, p.x + 2, p.y - 5, 1, 6, p.col); r(c, p.x + 2, p.y - 5, 2, 1, p.col);
  }
  if (stage.levelUp > 0) { txt('¡SUBIÓ DE NIVEL!', 161, 61, '#121018', 12); txt('¡SUBIÓ DE NIVEL!', 160, 60, '#ffd23f', 12); }
}

function drawFrame(t) {
  ctx.imageSmoothingEnabled = false;
  if (!S) { r(ctx, 0, 0, 320, 150, '#121018'); return; }
  if (stage.act && stage.act.type === 'compose') { drawComposing(t, stage.act); drawFx(t, false); return; }
  if (stage.act && stage.act.type === 'rehearse') { drawStageScene(t, null); drawFx(t, true); return; }
  if (stage.act && stage.act.type === 'record') { drawRecording(t, stage.act); return; }
  if (stage.act && stage.act.type === 'rest') { drawResting(t, stage.act); return; }
  if (stage.show) { drawStageScene(t, stage.show.venue); drawFx(t, true); return; }
  if (view === 'ensayo') { drawStageScene(t, null); drawFx(t, stage.notes > 0); return; }
  if (view === 'shows') { const best = VENUES.reduce((a, v, i) => S.fans >= v.unlock ? i : a, 0); drawStageScene(t, best); drawFx(t, false); return; }
  drawHouse(t); drawFx(t, false);
}

// clicks y hover sobre la casa
function spotAt(e) {
  const b = cv.getBoundingClientRect();
  const x = (e.clientX - b.left) / b.width * 320, y = (e.clientY - b.top) / b.height * 150;
  return SPOTS.find(s => x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h);
}
cv.addEventListener('mousemove', e => { if (view !== 'casa' || stage.show) return; const s = spotAt(e); stage.hover = s ? s.id : null; cv.style.cursor = s ? 'pointer' : 'default'; });
cv.addEventListener('mouseleave', () => { stage.hover = null; });
cv.addEventListener('click', e => {
  if (view !== 'casa' || stage.show || !S) return;
  const s = spotAt(e); if (!s) return;
  if (s.id === 'descansar') rest(); else { if (s.id === 'ensayo' || s.id === 'shows') sfx('door'); go(s.id); }
});

