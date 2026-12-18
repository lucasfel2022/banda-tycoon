// Banda Tycoon · audio.js
// Sonido: efectos, música chiptune generada por canción y radio de la casa.
// Todos los archivos comparten el mismo ámbito global y se cargan en el orden de index.html.

// ================= SONIDO =================
// Todo el sonido se genera con la Web Audio API: no hay archivos de audio en el juego.
const AU = {ctx:null, master:null, on:true, loop:null, timer:null};
try { AU.on = localStorage.getItem('bandaMute') !== '1'; } catch (e) {}
function au() {
  if (!AU.ctx) {
    try { AU.ctx = new (window.AudioContext || window.webkitAudioContext)(); AU.master = AU.ctx.createGain(); AU.master.gain.value = .55; AU.master.connect(AU.ctx.destination); } catch (e) { return null; }
  }
  if (AU.ctx.state === 'suspended') AU.ctx.resume();
  return AU.ctx;
}
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
function tone(f, t0, d, type, v, slide) {
  const c = AU.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = type || 'square'; o.frequency.setValueAtTime(f, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t0 + d);
  g.gain.setValueAtTime(v || .06, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
  o.connect(g); g.connect(AU.master); o.start(t0); o.stop(t0 + d + .02);
}
let noiseBuf = null;
function noise(t0, d, v, freq, type) {
  const c = AU.ctx;
  if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noiseBuf; f.type = type || 'highpass'; f.frequency.value = freq || 4000;
  g.gain.setValueAtTime(v || .06, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
  s.connect(f); f.connect(g); g.connect(AU.master); s.start(t0, Math.random() * .5); s.stop(t0 + d + .02);
}
const kick = (t, v) => tone(150, t, .2, 'sine', .55 * v, -115);
const snare = (t, v) => { noise(t, .13, .14 * v, 1600); tone(190, t, .07, 'triangle', .08 * v); };
const hat = (t, v, open) => noise(t, open ? .14 : .035, .05 * v, 7500);
const guiro = (t, v, long) => noise(t, long ? .11 : .04, .06 * v, 3200, 'bandpass');

// Efectos
const SFX = {
  click: n => tone(700, n, .04, 'square', .03),
  err: n => tone(220, n, .18, 'square', .05, -90),
  cash: n => { tone(1320, n, .07, 'square', .05); tone(1760, n + .07, .18, 'square', .05); noise(n, .05, .05, 5000); },
  buy: n => { tone(880, n, .08, 'triangle', .07); tone(1175, n + .08, .14, 'triangle', .07); },
  level: n => [523, 659, 784, 1047].forEach((f, i) => tone(f, n + i * .08, .14, 'square', .05)),
  cheer: n => { noise(n, 2.2, .16, 900, 'bandpass'); for (let i = 0; i < 18; i++) noise(n + Math.random() * 1.6, .05, .1, 1200, 'bandpass'); tone(1400, n + .3, .4, 'sine', .02, 300); },
  door: n => { tone(120, n, .12, 'triangle', .08); noise(n, .08, .05, 600, 'lowpass'); }
};
function sfx(k) { if (!AU.on || !au()) return; SFX[k](AU.ctx.currentTime + .01); }

// Música chiptune: cada canción tiene su melodía, generada a partir de su id y sus géneros
const SCALES = {maj:[0, 2, 4, 5, 7, 9, 11], min:[0, 2, 3, 5, 7, 8, 10], phr:[0, 1, 3, 5, 7, 8, 10], harm:[0, 2, 3, 5, 7, 8, 11]};
const EV = [0, 2, 4, 6, 8, 10, 12, 14];
const GSTYLE = {
  cumbia:{bpm:96, sc:'min', lead:'square', bass:[0, 6, 8, 14], fifth:[6, 14], ch:[2, 6, 10, 14], chD:.08,
    dr:(s, t, v) => { if (s === 0 || s === 8) kick(t, v * .8); if (s % 4 === 0 || s % 4 === 2) guiro(t, v, s % 4 === 0); else if (s % 4 === 3) guiro(t, v * .7, false); if (s === 4 || s === 12) noise(t, .05, .07 * v, 2500); }},
  rock:{bpm:128, sc:'min', lead:'sawtooth', bass:EV, fifth:[], ch:[0, 8], chD:.5, pow:true,
    dr:(s, t, v) => { if (s === 0 || s === 8 || s === 10) kick(t, v); if (s === 4 || s === 12) snare(t, v); if (s % 2 === 0) hat(t, v); }},
  punk:{bpm:176, sc:'maj', lead:'sawtooth', bass:EV, fifth:[], ch:[0, 4, 8, 12], chD:.18, pow:true,
    dr:(s, t, v) => { if (s % 4 === 0) kick(t, v); if (s % 4 === 2) snare(t, v); hat(t, v * .5); }},
  metal:{bpm:150, sc:'phr', lead:'sawtooth', bass:EV, fifth:[], ch:[0, 8], chD:.45, pow:true,
    dr:(s, t, v) => { kick(t, v * .55); if (s === 4 || s === 12) snare(t, v); if (s % 4 === 0) hat(t, v, true); }},
  pop:{bpm:112, sc:'maj', lead:'square', bass:[0, 8, 10], fifth:[10], ch:[0, 8], chD:.4,
    dr:(s, t, v) => { if (s === 0 || s === 8 || s === 11) kick(t, v); if (s === 4 || s === 12) snare(t, v); if (s % 2 === 0) hat(t, v); }},
  reggae:{bpm:76, sc:'maj', lead:'triangle', bass:[0, 3, 8, 11], fifth:[3, 11], ch:[4, 12], chD:.09,
    dr:(s, t, v) => { if (s === 8) { kick(t, v); snare(t, v * .7); } if (s % 4 === 2) hat(t, v); }},
  trap:{bpm:140, sc:'min', lead:'square', bass:[0, 10], fifth:[], ch:[0], chD:.9, sub:true,
    dr:(s, t, v) => { if (s === 0 || s === 7 || s === 10) kick(t, v); if (s === 8) snare(t, v); hat(t, v * .6); if (s === 14 || s === 15) hat(t + .03, v * .5); }},
  folklore:{bpm:104, sc:'maj', lead:'triangle', bass:[0, 6, 12], fifth:[6], ch:[0, 3, 6, 9, 12], chD:.12,
    dr:(s, t, v) => { if (s === 0 || s === 3 || s === 6 || s === 10 || s === 12) tone(95, t, .16, 'sine', .4 * v, -40); if (s === 6 || s === 14) noise(t, .04, .06 * v, 2000); }},
  tango:{bpm:116, sc:'harm', lead:'square', bass:[0, 4, 8, 12], fifth:[4, 12], ch:[0, 4, 8, 12], chD:.1,
    dr:(s, t, v) => { if (s % 4 === 0) kick(t, v * (s === 0 ? 1 : .6)); if (s === 14) snare(t, v * .5); }},
  electro:{bpm:124, sc:'min', lead:'square', bass:[2, 6, 10, 14], fifth:[], ch:[0, 8], chD:.3,
    dr:(s, t, v) => { if (s % 4 === 0) kick(t, v); if (s === 4 || s === 12) noise(t, .1, .12 * v, 1200, 'bandpass'); if (s % 4 === 2) hat(t, v, true); }}
};
function seeded(n) { let a = n | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function makeTune(song) {
  const A = GSTYLE[song.g[0]], B = GSTYLE[song.g[1] || song.g[0]];
  let h = song.id * 7919; for (const ch of song.g.join('')) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const rnd = seeded(h), sc = SCALES[B.sc];
  const progs = [[0, 5, 3, 4], [0, 3, 4, 4], [0, 4, 5, 3], [5, 3, 0, 4], [0, 0, 3, 4]];
  const prog = progs[Math.floor(rnd() * progs.length)];
  const motif = () => Array.from({length:8}, (_, i) => rnd() < (i % 2 ? .35 : .12) ? null : Math.floor(rnd() * 8) - 1);
  return {A, B, sc, key: 52 + Math.floor(rnd() * 7), bpm: Math.round((A.bpm + B.bpm) / 2), prog, mel:[motif(), motif()], sour: song.q < 35};
}
function noteOf(T, deg) { const o = Math.floor(deg / 7), d = ((deg % 7) + 7) % 7; return T.key + T.sc[d] + 12 * o; }
function playStep(L, step, t) {
  const T = L.tune, s = step % 16, bar = Math.floor(step / 16) % 4, ly = L.layers, v = L.vol, spb = 60 / (T.bpm * L.speed) / 4;
  const deg = T.prog[bar];
  if (ly.d) T.A.dr(s, t, v);
  if (ly.b && T.A.bass.includes(s)) {
    const n = noteOf(T, deg) - 12 + (T.A.fifth.includes(s) ? 7 : 0);
    if (T.A.sub) tone(hz(n - 12), t, spb * 5, 'sine', .3 * v, -8); else tone(hz(n), t, spb * 1.7, 'triangle', .16 * v);
  }
  if (ly.c && T.A.ch.includes(s)) {
    const notes = T.A.pow ? [deg, deg + 4] : [deg, deg + 2, deg + 4];
    notes.forEach(d => tone(hz(noteOf(T, d)), t, Math.max(.06, T.A.chD * spb * 16 / 4), T.A.pow ? 'sawtooth' : 'square', (T.A.pow ? .03 : .022) * v));
  }
  if (ly.l && s % 2 === 0) {
    const m = T.mel[[0, 0, 1, 0][bar]][s / 2];
    if (m !== null) tone(hz(noteOf(T, deg + m) + 12) * (T.sour && Math.random() < .2 ? 1.03 : 1), t, spb * 1.7, T.B.lead, .05 * v);
  }
}
function playMusic(song, o) {
  stopMusic();
  if (!AU.on || !au() || !song) return;
  AU.loop = {tune:makeTune(song), songId:song.id, step:0, next:AU.ctx.currentTime + .06, layers:o.layers || {d:1, b:1, c:1, l:1}, speed:o.speed || 1, vol:o.vol == null ? 1 : o.vol, auto:!!o.auto, max:o.max || 0};
  AU.timer = setInterval(() => {
    const L = AU.loop; if (!L) return;
    while (L.next < AU.ctx.currentTime + .12) {
      if (L.max && L.step >= L.max) { stopMusic(); render(); return; }
      playStep(L, L.step, L.next); L.next += 60 / (L.tune.bpm * L.speed) / 4; L.step++;
    }
  }, 25);
}
function stopMusic() { clearInterval(AU.timer); AU.timer = null; AU.loop = null; }
// Qué música corresponde a lo que está pasando en pantalla (se llama en cada cuadro)
const SONG_SECS = 3.5;
function musicTick() {
  const a = stage.act, sh = stage.show;
  let want = null;
  if (sh && sh.songs) { const i = Math.min(sh.songs.length - 1, Math.floor(sh.t / SONG_SECS)); want = {song:sh.songs[i], layers:{d:1, b:1, c:1, l:1}}; }
  else if (a && a.song) {
    const ph = Math.min(2, Math.floor(a.t / a.dur * 3));
    if (a.type === 'compose') want = {song:a.song, layers:[{l:1}, {l:1, c:1}, {l:1, c:1, b:1}][ph], vol:.75};
    else if (a.type === 'record') want = {song:a.song, layers:[{d:1}, {d:1, b:1, c:1}, {d:1, b:1, c:1, l:1}][ph]};
    else if (a.type === 'rehearse') want = {song:a.song, layers:{d:1, b:1, c:1, l:1}, speed:.85 + .4 * a.t / a.dur};
  }
  if (!want) { if (AU.loop && AU.loop.auto) stopMusic(); return; }
  if (!AU.on) return;
  if (AU.loop && AU.loop.auto && AU.loop.songId === want.song.id) { AU.loop.layers = want.layers; AU.loop.speed = want.speed || 1; if (want.vol != null) AU.loop.vol = want.vol; }
  else playMusic(want.song, {...want, auto:true});
}
function togglePreview(id) {
  if (busy) return;
  if (AU.loop && !AU.loop.auto && AU.loop.songId === id) stopMusic();
  else { radio.pause(); playMusic(S.songs.find(x => x.id === id), {max:16 * 8}); }
  render();
}
function setMute(on) {
  AU.on = on; try { localStorage.setItem('bandaMute', on ? '0' : '1'); } catch (e) {}
  if (!on) stopMusic();
  radio.muted = !on;
  $('mute').textContent = on ? '🔊' : '🔇';
  $('mute').setAttribute('aria-label', on ? 'Silenciar' : 'Activar sonido');
}
document.addEventListener('click', e => { if (e.target.closest('button, nav a')) sfx('click'); }, true);

// Radio de la casa: temas de la compu del jugador, solo en su navegador (no se guardan en el juego)
const radio = new Audio();
let radioList = [], radioIdx = 0;
radio.onended = () => radioPlay(radioIdx + 1);
radio.onplay = radio.onpause = () => { if (view === 'casa') render(); };
function radioLoad(files) {
  radioList.forEach(x => URL.revokeObjectURL(x.url));
  radioList = [...files].filter(f => f.type.startsWith('audio')).map(f => ({name:f.name.replace(/\.[^.]+$/, '').replace(/_/g, ' '), url:URL.createObjectURL(f)}));
  radioPlay(0);
}
function radioPlay(i) {
  if (!radioList.length) return;
  radioIdx = (i + radioList.length) % radioList.length;
  radio.src = radioList[radioIdx].url; radio.muted = !AU.on;
  if (AU.loop && !AU.loop.auto) stopMusic();
  radio.play().catch(() => {});
  render();
}

