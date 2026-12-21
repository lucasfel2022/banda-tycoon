// Banda Tycoon · logo.js
// El logo se dibuja con código en un canvas: púa de guitarra atrás, "BANDA" con letras en relieve
// doradas, "TYCOON" en neón que titila y fileteado porteño a los costados.
// La parte quieta se dibuja una sola vez; en cada cuadro solo se redibuja el neón.

const LOGO = {W:1200, H:640, base:null, ready:false};

function logoFonts() {
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  return Promise.all([document.fonts.load('400 200px Bungee'), document.fonts.load('400 120px Monoton')])
    .catch(() => {}).then(() => { LOGO.base = null; });
}
// voluta de fileteado: espiral con hojas y una flor
function filete(x, cx, cy, s, flip) {
  x.save(); x.translate(cx, cy); x.scale(flip * s, s);
  x.lineCap = 'round';
  const espiral = (col, w, r0) => {
    x.strokeStyle = col; x.lineWidth = w; x.beginPath();
    for (let a = 0; a < 13; a += .08) { const r = r0 - a * 3.6; x.lineTo(Math.cos(a) * r - 10, Math.sin(a) * r); }
    x.stroke();
  };
  espiral('#0e5f5a', 13, 50); espiral('#3fd2c8', 7, 50);
  // tallo hacia el centro
  x.strokeStyle = '#3fd2c8'; x.lineWidth = 6; x.beginPath(); x.moveTo(40, 0); x.bezierCurveTo(90, -40, 130, 30, 175, -5); x.stroke();
  const hoja = (hx, hy, rot, col) => { x.save(); x.translate(hx, hy); x.rotate(rot); x.fillStyle = col; x.beginPath(); x.ellipse(0, 0, 26, 10, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(-4, -3, 14, 3, 0, 0, 7); x.fill(); x.restore(); };
  hoja(85, -38, -.7, '#3fd28a'); hoja(120, 28, .6, '#3fd28a'); hoja(60, 30, .9, '#e0303c');
  // flor
  x.save(); x.translate(150, -32);
  for (let i = 0; i < 5; i++) { x.rotate(Math.PI * 2 / 5); x.fillStyle = '#e0303c'; x.beginPath(); x.ellipse(0, -13, 8, 13, 0, 0, 7); x.fill(); }
  x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(0, 0, 7, 0, 7); x.fill(); x.restore();
  // puntitos
  x.fillStyle = '#ffd23f'; [[20, -60], [-40, 55], [170, 20]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill(); });
  x.restore();
}
function pua(x, cx, cy, s) {
  x.save(); x.translate(cx, cy); x.rotate(-.08); x.scale(s, s);
  const path = () => { x.beginPath(); x.moveTo(0, 250); x.bezierCurveTo(-60, 180, -260, -40, -230, -170); x.bezierCurveTo(-200, -270, 200, -270, 230, -170); x.bezierCurveTo(260, -40, 60, 180, 0, 250); x.closePath(); };
  path(); const g = x.createLinearGradient(0, -260, 0, 250); g.addColorStop(0, '#ff4a5c'); g.addColorStop(.6, '#b0122a'); g.addColorStop(1, '#5a0a18');
  x.fillStyle = g; x.fill();
  x.lineWidth = 14; x.strokeStyle = '#ffd23f'; x.stroke();
  x.lineWidth = 4; x.strokeStyle = '#14101c'; path(); x.save(); x.scale(.93, .93); x.restore();
  // brillo
  x.globalAlpha = .18; x.fillStyle = '#fff'; x.beginPath(); x.ellipse(-90, -150, 90, 30, -.35, 0, 7); x.fill();
  x.restore();
}
function logoBase() {
  const c = document.createElement('canvas'); c.width = LOGO.W; c.height = LOGO.H;
  const x = c.getContext('2d'), cx = LOGO.W / 2;
  pua(x, cx, 300, 1.1);
  filete(x, 300, 555, .85, 1); filete(x, LOGO.W - 300, 555, .85, -1);
  // BANDA con relieve: muchas capas corridas abajo a la derecha y la cara dorada adelante
  const f = '400 210px Bungee, Impact, "Arial Black", sans-serif';
  x.font = f; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.lineJoin = 'round';
  for (let i = 16; i > 0; i--) { x.fillStyle = i > 12 ? '#14101c' : (i % 2 ? '#6a1020' : '#7d1426'); x.fillText('BANDA', cx + i * .9, 300 + i * 1.3); }
  x.lineWidth = 16; x.strokeStyle = '#14101c'; x.strokeText('BANDA', cx, 300);
  const g = x.createLinearGradient(0, 140, 0, 300); g.addColorStop(0, '#fff6b8'); g.addColorStop(.45, '#ffd23f'); g.addColorStop(1, '#e2702a');
  x.fillStyle = g; x.fillText('BANDA', cx, 300);
  x.save(); x.beginPath(); x.rect(0, 150, LOGO.W, 40); x.clip(); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillText('BANDA', cx, 300); x.restore();
  // estrellitas
  [[cx - 400, 110, 16], [cx + 420, 95, 12], [cx + 330, 470, 10], [cx - 360, 480, 13]].forEach(([a, b, r]) => star(x, a, b, r, '#ffd23f'));
  LOGO.base = c;
}
function star(x, cx, cy, r, col) {
  x.fillStyle = col; x.beginPath();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? r * .35 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  x.fill();
}
// neón de TYCOON: cada letra titila por su cuenta de vez en cuando
function neon(x, t) {
  const cx = LOGO.W / 2, y = 440, word = 'TYCOON';
  x.font = '400 128px Monoton, "Arial Black", Impact, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  const ws = [...word].map(ch => x.measureText(ch).width), tot = ws.reduce((a, b) => a + b, 0) + 10 * (word.length - 1);
  // chapa oscura detrás del neón
  x.fillStyle = 'rgba(14,10,24,.82)'; x.strokeStyle = '#3fd2c8'; x.lineWidth = 3;
  const px = cx - tot / 2 - 40, pw = tot + 80;
  x.beginPath(); x.roundRect ? x.roundRect(px, y - 125, pw, 160, 26) : x.rect(px, y - 125, pw, 160); x.fill(); x.stroke();
  let lx = cx - tot / 2;
  [...word].forEach((ch, i) => {
    const flick = Math.sin(t * 23 + i * 7) > .985 || (i === 3 && (t % 6) > 5.6 && Math.sin(t * 40) > 0);
    const on = flick ? .25 : 1;
    x.save(); x.globalAlpha = on;
    x.shadowColor = i % 2 ? '#ff4fd8' : '#3fe0ff'; x.shadowBlur = 34;
    x.fillStyle = i % 2 ? '#ff8ae6' : '#8af0ff'; x.fillText(ch, lx, y);
    x.shadowBlur = 12; x.fillStyle = '#fff'; x.fillText(ch, lx, y);
    x.restore();
    lx += ws[i] + 10;
  });
}
function drawLogo(cv, t) {
  if (!LOGO.base) logoBase();
  const x = cv.getContext('2d');
  if (cv.width !== LOGO.W) { cv.width = LOGO.W; cv.height = LOGO.H; }
  x.clearRect(0, 0, LOGO.W, LOGO.H);
  x.drawImage(LOGO.base, 0, 0);
  neon(x, t || 0);
}
logoFonts().then(() => { const cv = document.getElementById('logo'); if (cv) drawLogo(cv, 0); });
