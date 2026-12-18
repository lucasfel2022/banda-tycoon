// Banda Tycoon · ui.js
// Interfaz: ventanas, navegación entre secciones y paneles de cada solapa.
// Todos los archivos comparten el mismo ámbito global y se cargan en el orden de index.html.

// ================= MODALES =================
function openModal(html) { $('ov').classList.remove('tut'); $('box').innerHTML = html; $('ov').classList.add('on'); const b = $('box').querySelector('.go,input,button'); if (b) b.focus(); }
function closeModal() { $('ov').classList.remove('on'); }
$('ov').addEventListener('click', e => { if ((e.target.id === 'ov' && S && !$('ov').dataset.lock) || e.target.closest('[data-close]')) closeModal(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && S && !$('ov').dataset.lock) closeModal(); });
function toast(t) { sfx('err'); openModal(`<h2 class="px">Ojo</h2><p>${esc(t)}</p><div class="row"><button class="go" data-close>Dale</button></div>`); }
function modalSetup(fromTitle) {
  openModal(`<h2 class="px">Armá tu banda</h2>
    <p>Sos el mánager. Elegí el nombre y te asignamos cuatro músicos con sus habilidades.</p>
    <div class="lbl">Nombre de la banda</div>
    <input type="text" id="bn" maxlength="28" value="Los Pibes del Pasaje">
    <div class="row" style="margin-top:14px"><button class="go" id="startBtn">Arrancar</button></div>`);
  const go = () => { const n = $('bn').value.trim() || 'Los Pibes del Pasaje'; S = newState(n); migrate(); stat('bands'); log('🎸 Se formó ' + n + '. ¡A romperla!'); closeModal(); commit(); for (const k in V3) delete V3[k]; setTimeout(() => tutorial(0), 300); };
  $('startBtn').onclick = go;
  $('bn').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
}

// ================= NAVEGACIÓN =================
function go(id) { if (location.hash.slice(1) !== id) location.hash = id === 'casa' ? '' : id; else route(); }
function route() {
  const h = location.hash.slice(1);
  view = VIEWS.some(v => v.id === h) ? h : 'casa';
  render();
}
addEventListener('hashchange', route);

// ================= RENDER DE SECCIONES =================
function memberCards() {
  return `<div class="mems">${S.members.map((m, i) => `<div class="mem">
    <canvas width="16" height="24" data-port="${i}"></canvas>
    <div><div class="top"><b>${esc(m.name)} · ${m.rol}</b><span class="lv">Nv ${m.lvl}</span></div>
      <div style="margin:2px 0 4px"><span class="chip" style="background:${RAR[m.rar].c}">${RAR[m.rar].n}</span><span style="font-size:13px;color:var(--mut)">${TRAITS[m.trait].n} · le gusta el ${GEN[m.fav].n.toLowerCase()}</span></div>
      <div class="sk"><span>Ánimo ${moodFace(m.mood)}</span><div class="bar"><i style="width:${m.mood}%;background:${moodCol(m.mood)}"></i></div><b>${Math.round(m.mood)}</b></div>
      ${[['Instrumento', m.skill + gearOf(m)], ['Composición', m.comp], ['Carisma', m.car]].map(([n, v]) => `<div class="sk"><span>${n}</span><div class="bar"><i style="width:${Math.min(100, v * 5)}%"></i></div><b>${v}</b></div>`).join('')}
      <div style="font-size:12px;color:var(--mut)">${INST[m.rol].i} ${INST[m.rol].n[S.gear[INST[m.rol].key]]}${gearOf(m) ? ' (+' + gearOf(m) + ')' : ''}</div>
      <div class="sk xp"><span>Experiencia</span><div class="bar"><i style="width:${m.xp / need(m) * 100}%"></i></div><span>${m.xp}/${need(m)}</span></div>
    </div></div>`).join('')}</div>`;
}
function songList(max) {
  if (!S.songs.length) return '<div class="empty">Todavía no hay canciones. Andá al teclado de la casa para componer la primera.</div>';
  return S.songs.slice(0, max).map(s => {
    const rk = rankOf(s);
    return `<div class="song"><div><div class="t">${esc(s.title)}</div>
      <div class="m">${s.g.map(k => `<span class="chip" style="background:${GEN[k].c}">${GEN[k].n}</span>`).join('')}${esc(s.fn)} · ${THEMES[s.th]} · frescura ${Math.round(fresh(s) * 100)}% · ${s.rec ? (rk ? (rk > 100 ? 'fuera del top 100' : '<span class="rank">#' + rk + ' en rankings</span>') : 'Clásico') : 'Maqueta'}</div></div>
      <div style="display:flex;gap:8px;align-items:center"><button data-play="${s.id}" aria-label="Escuchar" ${busy ? 'disabled' : ''} style="min-height:40px;min-width:44px;padding:4px 10px">${AU.loop && !AU.loop.auto && AU.loop.songId === s.id ? '⏹' : '▶'}</button><span class="q">${s.q}</span>${s.rec ? '' : `<button data-rec="${s.id}" ${busy ? 'disabled' : ''} style="min-height:40px">Grabar $${fmt(recCost(s))}</button>`}</div></div>`;
  }).join('');
}

const SECTIONS = {
  casa: () => `<section class="panel"><h2 class="px">Última novedad</h2><p style="margin:0;color:var(--ink)">${S.log[0] ? esc(logText(S.log[0])) : ''}</p></section>
    <section class="panel"><h2 class="px">📻 Radio de la casa</h2>
      <p>Poné temas de tu compu mientras jugás. Suenan solo en tu navegador: no se suben ni se guardan en el juego, y se pausan cuando la banda toca.</p>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
        <label style="display:inline-flex;align-items:center;min-height:44px;padding:8px 14px;border-radius:8px;background:var(--acc);color:#fff;font-weight:700;cursor:pointer">🎵 Elegir temas<input type="file" id="radioFile" accept="audio/*" multiple style="position:absolute;opacity:0;width:1px;height:1px"></label>
        ${radioList.length ? `<button id="rPrev" aria-label="Anterior">⏮</button><button id="rPlay" aria-label="${radio.paused ? 'Reproducir' : 'Pausar'}">${radio.paused ? '▶' : '⏸'}</button><button id="rNext" aria-label="Siguiente">⏭</button>
        <span style="color:var(--mut)">${radio.paused ? 'En pausa' : 'Sonando'}: <b style="color:var(--ink)">${esc(radioList[radioIdx].name)}</b> (${radioIdx + 1}/${radioList.length})</span>` : ''}
      </div></section>`,
  banda: () => `<section class="panel"><h2 class="px">La banda</h2><p>Cada integrante sube de nivel con experiencia. Cuidá su ánimo: baja si los explotás o si componés géneros que no les gustan, y sube descansando y con buenos shows. Si llega a cero, se va de la banda.</p>${memberCards()}</section>`,
  tienda: () => `<section class="panel"><h2 class="px">Casa de música</h2>
      <p>Comprar no lleva tiempo. Los instrumentos suman al stat de instrumento de quien lo usa, aunque cambies de músico. Ojo: en los shows, a veces se rompe uno.</p>
      <div class="mems">${Object.entries(INST).map(([rol, x]) => {
        const lv = S.gear[x.key], nx = lv + 1, m = S.members.find(mm => mm.rol === rol), max = nx > 4;
        const lock = !max && S.fans < GEAR_T.fans[nx];
        return `<div class="mem" style="grid-template-columns:minmax(0,1fr)"><div>
          <div class="top"><b>${x.i} ${rol} · ${esc(m.name)}</b><span class="chip" style="background:${GEAR_T.col[lv]}">Nivel ${lv}</span></div>
          <div style="font-size:14px;margin:4px 0">Ahora: <b>${x.n[lv]}</b>${lv ? ' (+' + GEAR_T.bonus[lv] + ')' : ''}</div>
          ${max ? '<div class="empty">Ya tiene lo mejor que existe.</div>' : `<div style="font-size:14px;color:var(--mut)">Siguiente: <b style="color:var(--ink)">${x.n[nx]}</b> · +${GEAR_T.bonus[nx]} instrumento</div>
          <button data-bi="${rol}" ${busy ? 'disabled' : ''} style="width:100%;margin-top:8px;${lock ? '' : 'background:var(--acc);color:#fff;font-weight:700'}">${lock ? '🔒 Necesitás ' + fmt(GEAR_T.fans[nx]) + ' fans' : 'Comprar por $' + fmt(GEAR_T.cost[nx])}</button>`}
        </div></div>`;
      }).join('')}</div></section>
    <section class="panel"><h2 class="px">Para toda la banda</h2><p>Mejoras que cambian cómo funciona la banda.</p>
      <div class="mems">${Object.entries(BANDGEAR).map(([k, g]) => {
        const lv = S.gear[k], nx = lv + 1, max = nx >= g.n.length;
        return `<div class="mem" style="grid-template-columns:minmax(0,1fr)"><div>
          <div class="top"><b>${g.i} ${g.t}</b><span class="chip" style="background:${GEAR_T.col[lv * 2]}">Nivel ${lv}</span></div>
          <div style="font-size:14px;margin:4px 0">Ahora: <b>${esc(g.n[lv])}</b> · ${g.d(g.v[lv])}</div>
          ${max ? '<div class="empty">Al máximo.</div>' : `<div style="font-size:14px;color:var(--mut)">Siguiente: <b style="color:var(--ink)">${esc(g.n[nx])}</b> · ${g.d(g.v[nx])}</div>
          <button data-bb="${k}" ${busy ? 'disabled' : ''} style="width:100%;margin-top:8px;background:var(--acc);color:#fff;font-weight:700">Comprar por $${fmt(g.cost[nx])}</button>`}
        </div></div>`;
      }).join('')}</div></section>`,
  avisos: () => `<section class="panel"><h2 class="px">Tablón de avisos</h2>
      <p>Músicos buscando banda. Fichar a uno reemplaza al integrante del mismo instrumento. Los avisos se renuevan cada 4 semanas (faltan ${S.castLeft}).</p>
      <div class="mems">${S.cands.map((c, i) => {
        const rr = RAR[c.rar], old = S.members[ROLES.indexOf(c.rol)], lock = S.fans < rr.fans;
        const diff = (a, b) => a > b ? `<span style="color:var(--ok)">▲${a - b}</span>` : a < b ? `<span style="color:var(--acc)">▼${b - a}</span>` : '';
        return `<div class="mem" style="border:2px solid ${rr.c}55">
          <canvas width="16" height="24" data-cand="${i}"></canvas>
          <div><div class="top"><b>${esc(c.name)} · ${c.rol}</b><span class="chip" style="background:${rr.c}">${rr.n}</span></div>
            <div style="font-size:13px;color:var(--mut);margin-bottom:4px">${TRAITS[c.trait].n}: ${TRAITS[c.trait].d} · le gusta el ${GEN[c.fav].n.toLowerCase()}</div>
            ${[['Instrumento', 'skill'], ['Composición', 'comp'], ['Carisma', 'car']].map(([n, k]) => `<div class="sk"><span>${n} ${diff(c[k], old[k])}</span><div class="bar"><i style="width:${Math.min(100, c[k] * 5)}%"></i></div><b>${c[k]}</b></div>`).join('')}
            <button data-hire="${i}" ${busy ? 'disabled' : ''} style="width:100%;margin-top:6px;${lock ? '' : 'background:var(--acc);color:#fff;font-weight:700'}">${lock ? '🔒 Necesitás ' + fmt(rr.fans) + ' fans' : 'Fichar por $' + fmt(c.cost)}</button>
          </div></div>`;
      }).join('') || '<div class="empty">No quedan candidatos. Esperá los avisos nuevos o publicá uno.</div>'}</div>
      <button id="doRef" style="margin-top:12px" ${busy ? 'disabled' : ''}>📻 Publicar aviso en la radio ($40)</button></section>`,
  componer: () => {
    const [fn, fb] = cSel.length ? fusion(cSel) : ['—', 0];
    const tb = cTh && cSel.some(x => GEN[x].t.includes(cTh));
    return `<section class="panel"><h2 class="px">Componer canción</h2>
      <p>Elegí uno o dos géneros (máximo 2) y de qué habla la letra. Componer lleva 1 semana y 20 de energía.</p>
      <div class="lbl">Géneros</div>
      <div class="opts">${Object.entries(GEN).map(([k, g]) => `<button data-g="${k}" class="${cSel.includes(k) ? 'sel' : ''}"><span class="chip" style="background:${g.c}">${k === S.trend ? '📈' : '♪'}</span>${g.n}</button>`).join('')}</div>
      <div class="lbl">Tema de la letra</div>
      <div class="opts">${Object.entries(THEMES).map(([k, n]) => `<button data-th="${k}" class="${cTh === k ? 'sel' : ''}">${n}</button>`).join('')}</div>
      ${(() => {
        const likes = S.members.filter(m => cSel.includes(m.fav)).map(m => esc(m.name));
        const idn = identity(), off = idn && idn.pct >= 50 && cSel.length && !cSel.includes(idn.g);
        return `<div class="lbl">Gustos de la banda</div><p style="margin:2px 0 10px;color:var(--mut);font-size:14px">${S.members.map(m => esc(m.name) + ': ' + GEN[m.fav].n.toLowerCase()).join(' · ')}</p>`
          + (cSel.length ? `<div class="prev" style="margin-bottom:8px">${likes.length ? '😄 Les copa a: <b>' + likes.join(', ') + '</b> (+ánimo).' : '😒 A nadie le copa este género: baja el ánimo de todos.'}${off ? ' · ⚠️ Tus fans son de <b>' + GEN[idn.g].n.toLowerCase() + '</b>: si lo grabás, algunos se van a enojar.' : ''}</div>` : '');
      })()}
      <div class="prev">Estilo: <b>${esc(fn)}</b>${cSel.length === 2 ? (fb > 0 ? ' · mezcla que pega (+' + fb + ')' : fb < 0 ? ' · mezcla rara (' + fb + ')' : ' · mezcla experimental') : ''}${cTh ? (tb ? ' · la letra encaja con el género (+10)' : ' · la letra no es típica del género') : ''}${cSel.includes(S.trend) ? ' · ¡género de moda!' : ''}</div>
      ${S.label ? `<div class="prev" style="border:2px solid var(--sup)">📝 Contrato con la discográfica hasta la semana ${S.label.until}: piden temas de <b>${GEN[S.label.g].n.toLowerCase()}</b>. ${cSel.length && !cSel.includes(S.label.g) ? 'Este tema va a salir peor (−10).' : ''}</div>` : ''}
      <button class="big" id="doC" ${cSel.length && cTh && !busy ? '' : 'disabled'}>🎼 Componer</button></section>`;
  },
  canciones: () => {
    const bands = [{name:S.band, g:identity()?.g, fans:S.fans, you:true}, ...S.rivals].sort((a, b) => b.fans - a.fans);
    const hits = [...S.rhits].sort((a, b) => b.q * b.hype - a.q * a.hype).slice(0, 5);
    return `<section class="panel"><h2 class="px">Canciones</h2><p>Las maquetas se pueden tocar en vivo. Grabadas entran a los rankings y aparecen en el estante de la casa. La frescura baja cada vez que tocás un tema y se recupera con las semanas.</p>${songList(40)}</section>
    <div class="cols2">
      <section class="panel"><h2 class="px">Ranking de bandas</h2><p>Por cantidad de fans. Superalas a todas.</p>
        ${bands.map((b, i) => `<div class="song"><div><div class="t" style="${b.you ? 'color:var(--sup)' : ''}">#${i + 1} ${esc(b.name)}${b.you ? ' (vos)' : ''}</div><div class="m">${b.g ? `<span class="chip" style="background:${GEN[b.g].c}">${GEN[b.g].n}</span>` : 'estilo sin definir'}</div></div><span class="q">${fmt(b.fans)}</span></div>`).join('')}
      </section>
      <section class="panel"><h2 class="px">Lo que suena de los rivales</h2><p>Si un hit rival es de tu mismo género y pega más fuerte, tapa tus temas en los rankings.</p>
        ${hits.length ? hits.map(h => `<div class="song"><div><div class="t">${esc(h.title)}</div><div class="m"><span class="chip" style="background:${GEN[h.g].c}">${GEN[h.g].n}</span>${esc(h.band)}</div></div><span class="q">${h.q}</span></div>`).join('') : '<div class="empty">Ningún rival tiene un hit sonando ahora.</div>'}
      </section>
    </div>`;
  },
  ensayo: () => `<section class="panel"><h2 class="px">Sala de ensayo</h2>
      <p>Alquilar la sala sale $50 y cansa (−20 de energía), pero cada integrante suma 55 de experiencia.</p>
      <button class="big" id="doR" ${busy ? 'disabled' : ''}>🥁 Ensayar una semana</button>
      <div style="margin-top:14px">${memberCards()}</div></section>`,
  shows: () => `<section class="panel"><h2 class="px">¿Dónde tocan?</h2>
      <p>Tocan el setlist que elijas abajo. Cuesta 1 semana y ${gigEnergy()} de energía (${esc(BANDGEAR.van.n[S.gear.van].split(' (')[0].toLowerCase())}). Más fans destraban lugares más grandes.</p>
      ${VENUES.map((v, i) => {
        const ok = S.fans >= v.unlock;
        return `<button class="venue" data-v="${i}" ${ok && !busy ? '' : 'disabled'}><span><b>${v.n}</b><br><small>Capacidad ${fmt(v.cap)} · entrada $${v.ticket}${v.cost ? ' · alquiler $' + fmt(v.cost) : ''}</small></span><small>${ok ? 'Tocar acá' : '🔒 ' + fmt(v.unlock) + ' fans'}</small></button>`;
      }).join('')}
      <div class="lbl" style="margin-top:14px">Setlist (elegí hasta 3)</div>
      <p style="margin:2px 0 6px;color:var(--mut);font-size:14px">Si no elegís ninguno, tocan los 3 que estén más frescos. Repetir siempre los mismos aburre al público.</p>
      <div class="opts">${S.songs.length ? S.songs.slice(0, 20).map(x => `<button data-set="${x.id}" class="${S.setlist.includes(x.id) ? 'sel' : ''}" ${busy ? 'disabled' : ''}>${esc(x.title)} · ${x.q} · <span style="color:${fresh(x) < .7 ? 'var(--acc)' : 'var(--ok)'}">${Math.round(fresh(x) * 100)}% fresca</span></button>`).join('') : '<span class="empty">Todavía no hay canciones.</span>'}</div>
      </section>`,
  diario: () => `<section class="panel"><h2 class="px">Diario de la banda</h2><p>Todo lo que les pasó, semana a semana.</p>
      <div class="paper"><ul>${S.log.map(l => typeof l === 'string' ? `<li>${esc(l)}</li>` : `<li><span class="wk">Semana ${l.w}:</span> ${esc(l.t)}</li>`).join('')}</ul></div></section>`
};
const HINTS = {
  casa: 'Tocá un lugar de la casa: la foto, el tablón de avisos, la guitarra colgada, el teclado, la puerta de la sala, el cuaderno, los discos, la salida o el sillón.',
  ensayo: 'La sala de ensayo', shows: '',
  banda: 'Tu banda posando para la foto. Si alguno está de mal humor, se nota.',
  avisos: 'El casting: abajo podés fichar a quien te guste.',
  tienda: 'Bienvenido a la casa de música.',
  componer: 'La banda reacciona según los géneros que elegís.',
  canciones: 'Tocá ▶ en un tema y suena en el tocadiscos.',
  diario: 'La última novedad se escribe sola en el cuaderno.'
};

function render() {
  if (!S) return;
  $('bandName').textContent = S.band;
  $('week').textContent = S.week > CAREER_WEEKS ? S.week + ' (libre)' : S.week + '/' + CAREER_WEEKS + ' · año ' + Math.min(CAREER_WEEKS / 52, Math.floor((S.week - 1) / 52) + 1);
  $('trend').textContent = GEN[S.trend].n;
  const idn = identity(); $('ident').textContent = idn ? GEN[idn.g].n + ' ' + idn.pct + '%' : 'sin definir';
  $('fans').textContent = fmt(S.fans);
  $('money').textContent = (S.money < 0 ? '−$' : '$') + fmt(Math.abs(S.money));
  $('energyV').textContent = Math.round(S.energy);
  $('energyB').style.width = S.energy + '%';
  $('energyB').style.background = S.energy < 30 ? 'var(--acc)' : 'var(--ok)';
  $('blvl').textContent = (S.members.reduce((a, m) => a + m.lvl, 0) / 4).toFixed(1);
  $('nav').innerHTML = VIEWS.map(v => `<a href="#${v.id === 'casa' ? '' : v.id}" class="${view === v.id ? 'on' : ''}" data-nav="${v.id}">${v.i} ${v.n}</a>`).join('');
  const showCanvas = T3.ok || ['casa', 'ensayo', 'shows'].includes(view) || !!stage.show || !!stage.act;
  $('stageBox').style.display = showCanvas ? '' : 'none';
  $('stage').classList.toggle('hub', view === 'casa' && !stage.show && !stage.act);
  if (stage.act) {
    $('hint').innerHTML = ({compose:'🎼 La banda está componiendo…', rehearse:'🥁 La banda está ensayando…', record:'🎙️ La banda está grabando en el estudio…', rest:'😴 La banda está descansando…'})[stage.act.type] + ' <button id="skipAct" style="min-height:34px;padding:4px 12px;margin-left:8px">⏩ Saltar</button>';
    $('skipAct').onclick = () => { if (stage.act) stage.act.t = stage.act.dur; };
  } else $('hint').textContent = stage.show ? '¡Están tocando en vivo!' : (HINTS[view] || '');
  $('view').innerHTML = SECTIONS[view]();
  // eventos de cada sección
  document.querySelectorAll('[data-port]').forEach(c => portrait(c, S.members[+c.dataset.port]));
  document.querySelectorAll('[data-cand]').forEach(c => portrait(c, S.cands[+c.dataset.cand]));
  $('view').querySelectorAll('[data-hire]').forEach(b => b.onclick = () => hire(+b.dataset.hire));
  if ($('doRef')) $('doRef').onclick = refreshCands;
  $('view').querySelectorAll('[data-play]').forEach(b => b.onclick = () => togglePreview(+b.dataset.play));
  if ($('radioFile')) $('radioFile').onchange = e => { if (e.target.files.length) radioLoad(e.target.files); };
  if ($('rPlay')) { $('rPlay').onclick = () => { if (radio.paused) { if (AU.loop && !AU.loop.auto) stopMusic(); radio.play().catch(() => {}); } else radio.pause(); }; $('rPrev').onclick = () => radioPlay(radioIdx - 1); $('rNext').onclick = () => radioPlay(radioIdx + 1); }
  $('view').querySelectorAll('[data-bi]').forEach(b => b.onclick = () => buyInst(b.dataset.bi));
  $('view').querySelectorAll('[data-bb]').forEach(b => b.onclick = () => buyBand(b.dataset.bb));
  $('view').querySelectorAll('[data-rec]').forEach(b => b.onclick = () => record(+b.dataset.rec));
  $('view').querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
    const k = b.dataset.g;
    if (cSel.includes(k)) cSel = cSel.filter(x => x !== k); else { cSel.push(k); if (cSel.length > 2) cSel.shift(); }
    render();
  });
  $('view').querySelectorAll('[data-th]').forEach(b => b.onclick = () => { cTh = b.dataset.th; render(); });
  if ($('doC')) $('doC').onclick = () => compose([...cSel], cTh);
  if ($('doR')) $('doR').onclick = rehearse;
  $('view').querySelectorAll('[data-v]').forEach(b => b.onclick = () => gig(+b.dataset.v));
  $('view').querySelectorAll('[data-set]').forEach(b => b.onclick = () => {
    const id = +b.dataset.set;
    if (S.setlist.includes(id)) S.setlist = S.setlist.filter(x => x !== id); else { S.setlist.push(id); if (S.setlist.length > 3) S.setlist.shift(); }
    commit();
  });
}
function commit() { save(); render(); }

