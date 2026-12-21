// Banda Tycoon · main.js
// Arranque: bucle de animación, pantalla de inicio, tutorial y ayuda.
// Todos los archivos comparten el mismo ámbito global y se cargan en el orden de index.html.

let last = performance.now(), T = 0;
function loop(now) {
  requestAnimationFrame(loop); // primero, así un error en un cuadro no frena el juego
  const raw = now - last;
  const dt = Math.min(.05, raw / 1000); last = now; T += dt;
  if (stage.show) stage.show.t += dt;
  if (stage.act) { stage.act.t += dt; if (stage.act.t >= stage.act.dur) endAct(); }
  musicTick();
  statTick(dt);
  eventTick(); awardsTick(); endTick();
  if (stage.notes > 0) stage.notes -= dt;
  if (stage.levelUp > 0) stage.levelUp -= dt;
  if (stage.zzz > 0) stage.zzz -= dt;
  // pantalla de inicio: la escena del pasaje y el neón del logo; el juego no se dibuja atrás
  const titleOn = !$('title').classList.contains('off');
  if (titleOn) {
    if (T - (TT.logoT || 0) > .066) { TT.logoT = T; try { drawLogo($('logo'), T); } catch (e) {} }
    let ok3 = false;
    if (T3.ok && !T3.titleFail) { try { ok3 = initTitle3d(); if (ok3) titleFrame(T); } catch (e) { console.warn('Banda Tycoon: sin escena de inicio', e); disposeTitle3d(); T3.titleFail = true; } }
    $('title').classList.toggle('t3', ok3 && !T3.titleFail);
    return;
  }
  if (TT.R) disposeTitle3d();
  // la casa (y componer/descansar) en 3D; lo demás sigue en 2D por ahora
  const use3d = T3.ok && S;
  $('s3').style.display = use3d ? 'block' : 'none';
  $('stage').style.display = use3d ? 'none' : 'block';
  if (use3d) {
    try { init3d(); if (T3.ok && !T3.lost) { frame3d(T, dt); qualTick(raw); } }
    catch (e) { fallback2d(e); }
  } else {
    try { drawFrame(T); } catch (e) { console.warn('Banda Tycoon: error al dibujar', e); }
  }
}

$('reset').onclick = () => {
  openModal(`<h2 class="px">¿Empezar de nuevo?</h2><p>Se pierde la banda actual.</p><div class="row"><button data-close>Cancelar</button><button class="go" id="rs">Sí, nueva banda</button></div>`);
  $('rs').onclick = () => { S = null; stage.walk = []; try { localStorage.removeItem('bandaTycoon1'); } catch (e) {} location.hash = ''; modalSetup(); };
};

$('mute').onclick = () => setMute(!AU.on);
// ---------- Pantalla de inicio, tutorial y ayuda ----------
document.querySelector('#title .eq').innerHTML = '<i></i>'.repeat(14);
document.querySelectorAll('#title .eq i').forEach((el, i) => el.style.animationDelay = (-(i * 137) % 1000) + 'ms');
function showTitle() {
  closeModal();
  $('title').classList.remove('off');
  $('tbtns').innerHTML = (S ? `<button class="go1" id="tCont">▶ Continuar con ${esc(S.band)}</button><button id="tNew">Nueva banda</button>` : `<button class="go1" id="tNew">▶ Jugar</button>`)
    + `<button id="tHelp">Cómo se juega</button><button id="tSave">💾 Guardar / cargar partida</button><button id="tStats">📊 Estadísticas</button><button id="tAch">🏅 Logros</button><button id="tQual">⚙️ Gráficos: ${qualLabel()}</button>${installBtnHtml()}<button id="tSnd">${AU.on ? '🔊 Sonido activado' : '🔇 Sonido apagado'}</button>`;
  if ($('tCont')) $('tCont').onclick = () => { $('title').classList.add('off'); sfx('level'); route(); };
  $('tNew').onclick = () => {
    const begin = () => { $('title').classList.add('off'); S = null; try { localStorage.removeItem('bandaTycoon1'); } catch (e) {} location.hash = ''; modalSetup(true); };
    if (!S) return begin();
    openModal(`<h2 class="px">¿Empezar de nuevo?</h2><p>Se pierde ${esc(S.band)} y todo su progreso.</p><div class="row"><button data-close>Cancelar</button><button class="go" id="okNew">Sí, nueva banda</button></div>`);
    $('okNew').onclick = begin;
  };
  $('tHelp').onclick = showHelp;
  $('tSave').onclick = showSave;
  $('tStats').onclick = showStats;
  $('tAch').onclick = showAch;
  $('tQual').onclick = () => showQual(showTitle);
  if ($('tInst')) $('tInst').onclick = () => doInstall(showTitle);
  $('tSnd').onclick = () => { setMute(!AU.on); showTitle(); };
  setTimeout(() => ($('tCont') || $('tNew')).focus(), 50);
}
const HELP = [
  ['🎯 El objetivo', 'Llevar a tu banda del bar de la esquina a <b>llenar el estadio</b> (40.000 personas).'],
  ['🎼 Componer', 'Elegí hasta 2 géneros y un tema. Hay mezclas que pegan (cumbia + rock) y otras que no. Cada músico tiene un género favorito.'],
  ['💿 Grabar', 'Los temas grabados entran a los rankings y dan fans y plata cada semana. Ojo con grabar algo fuera de tu estilo: los fans viejos se enojan.'],
  ['🎤 Tocar', 'Elegí lugar y setlist. Los temas se gastan si los repetís mucho. Más fans destraban lugares más grandes.'],
  ['😄 El ánimo', 'Si explotás a la banda o componés lo que no les gusta, se ponen de mal humor, rinden menos y pueden irse. Descansar sube el ánimo.'],
  ['🥊 Los rivales', 'Cuatro bandas compiten por los rankings. Si sacan un hit de tu género, te tapan los temas.'],
  ['🛒 Mejorar', 'Fichá músicos mejores en el tablón de avisos y comprá equipos en la casa de música.']
];
function showHelp() {
  openModal(`<h2 class="px">Cómo se juega</h2><div class="res">${HELP.map(([h, d]) => `<div style="display:block"><b>${h}</b><br><span style="color:var(--mut)">${d}</span></div>`).join('')}</div><div class="row"><button class="go" data-close>Entendido</button></div>`);
}
$('help').onclick = showHelp;
function showCredits() {
  openModal(`<h2 class="px">Créditos</h2><div class="res" style="font-size:14px">
    <div style="display:block"><b>Banda Tycoon</b><br><span style="color:var(--mut)">Hecho en Argentina por Lucas Fel. La música, los personajes y la mayoría de los gráficos los genera el propio juego con código.</span></div>
    <div style="display:block"><b>Modelos 3D del teatro</b><br><span style="color:var(--mut)">${esc(PF_CREDIT)}</span></div>
    <div style="display:block"><b>Tipografías</b><br><span style="color:var(--mut)">Bungee (The Bungee Project Authors) y Monoton (Vernon Adams), licencia SIL Open Font License 1.1.</span></div>
    <div style="display:block"><b>Motor 3D</b><br><span style="color:var(--mut)">three.js, licencia MIT.</span></div>
  </div><div class="row"><button class="go" data-close>Cerrar</button></div>`);
}
$('tCred').onclick = e => { e.preventDefault(); showCredits(); };
$('menuBtn').onclick = showTitle;
$('saveBtn').onclick = showSave;
$('statBtn').onclick = showStats;
$('achBtn').onclick = showAch;
$('qualBtn').onclick = () => showQual();
const TUT = [
  ['casa', '🏠 Esta es la casa de la banda', 'Cada objeto te lleva a una sección: el teclado para componer, la puerta de la sala para ensayar, la salida para tocar, el sillón para descansar. Abajo tenés la misma barra de secciones.'],
  ['componer', '🎹 Primero, componé un tema', 'Elegí uno o dos géneros y de qué habla la letra. Mirá arriba cómo reacciona la banda: a cada uno le gusta un género distinto.'],
  ['canciones', '💿 Después, grabalo', 'Un tema grabado entra a los rankings y te da fans y plata cada semana. Acá podés escucharlos en el tocadiscos.'],
  ['shows', '🎤 Salí a tocar', 'Arrancás en el bar de la esquina. Elegí el setlist: si repetís siempre los mismos temas, el público se aburre.'],
  ['banda', '😄 Cuidá a la banda', 'Cada músico tiene ánimo. Si lo explotás se enoja y hasta se puede ir. Descansá en el sillón cuando haga falta. ¡Y a llenar el estadio!']
];
function tutorial(i) {
  if (i >= TUT.length) { S.tutDone = true; commit(); go('casa'); closeModal(); return; }
  const [v, h, d] = TUT[i];
  go(v);
  openModal(`<p style="margin:0;color:var(--sup);font-size:13px">Tutorial · ${i + 1} de ${TUT.length}</p><h2 class="px">${h}</h2><p>${d}</p><div class="row"><button id="tutSkip">Saltar tutorial</button><button class="go" id="tutNext">${i === TUT.length - 1 ? '¡A jugar!' : 'Siguiente'}</button></div>`);
  $('ov').classList.add('tut');
  $('tutNext').onclick = () => tutorial(i + 1);
  $('tutSkip').onclick = () => tutorial(TUT.length);
}
function start(d) {
  setMute(AU.on);
  S = (d && d.v === 1) ? d : load();
  if (S) migrate();
  route();
  if (d && d.v === 1) $('title').classList.add('off'); else showTitle();
  requestAnimationFrame(loop);
}
window.claude?.hot?.snapshot?.(() => S);
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? null);
