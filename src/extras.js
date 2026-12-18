/* ══ umh3615 · «Comunica» (temas 3.1, 3.3, 3.4, 3.6, 3.9 y 4.2) y «Mi proyecto» (tema 3.5).
   Son producciones abiertas: el código mide (palabras, legibilidad, tecnicismos, partes de la respuesta), la IA solo comenta y nadie pone nota. ══ */
const FRANJAS = ['muy difícil', 'difícil', 'algo difícil', 'fácil', 'muy fácil'];
const jergaEn = (texto, l) => { const n = ' ' + String(texto || '').toLowerCase() + ' '; return [...new Set(LABS.comunica.jerga[l].split('|').filter(j => j && n.includes(j)))]; };
/* partes de una respuesta STAR detectadas por expresiones en los tres idiomas (independiente del idioma de la interfaz) */
function starPartes(texto) { const n = ' ' + norm(texto) + ' '; return Object.keys(LABS.comunica.starSin).filter(k => ['es', 'en', 'pt'].some(l => LABS.comunica.starSin[k][l].split('|').some(x => n.includes(norm(x))))); }

function pintaComunica() {
  const C = LABS.comunica, X = S.com || (S.com = {vista: 'cuna', cuna: '', q: 0, resp: {}, ia: {}}), box = $('comBox');
  const vistas = [['cuna', t('Cuña de radio')], ['entrevista', t('Entrevista de trabajo')], ['guias', t('Presentaciones, pósteres y tesis')]];
  let html = `<div class="seg" role="group" aria-label="${esc(t('Qué quieres practicar'))}">${vistas.map(([k, x]) => `<button type="button" data-cv="${k}" aria-pressed="${X.vista === k}">${esc(x)}</button>`).join('')}</div>`;
  if (X.vista === 'cuna') {
    html += `<p>${esc(L(C.cunaIntro))}</p><label class="sr-only" for="cuTxt">${esc(t('Tu cuña de radio'))}</label><textarea class="fa-ta" id="cuTxt" rows="9">${esc(X.cuna || '')}</textarea>
      <div class="actions"><button class="btn btn-ghost btn-sm" type="button" id="cuEj">${esc(t('Cargar un ejemplo'))}</button>${getKey() ? `<button class="btn btn-ghost btn-sm" type="button" id="cuIA">${ico('sparkles')}${esc(t('Comentario del tutor de IA'))}</button>` : ''}</div>
      <div id="cuOut" aria-live="polite"></div><div id="cuIAout">${X.ia.cuna ? `<div class="fa-msg a">${md(X.ia.cuna)}</div>` : ''}</div>
      <h4>${esc(t('Consejos'))}</h4><ul>${C.consejos.map(c => `<li>${esc(L(c))}</li>`).join('')}</ul>`;
  } else if (X.vista === 'entrevista') {
    const q = C.preguntas[X.q % C.preguntas.length], r = X.resp[X.q] || '';
    html += `<p>${esc(L(C.entrevistaIntro))}</p><div class="fa-pista"><b>${esc(t('Pregunta {0} de {1}', X.q % C.preguntas.length + 1, C.preguntas.length))}.</b> ${esc(L(q))}</div>
      <label class="sr-only" for="enTxt">${esc(t('Tu respuesta'))}</label><textarea class="fa-ta" id="enTxt" rows="7">${esc(r)}</textarea>
      <div class="actions"><button class="btn btn-ghost btn-sm" type="button" id="enSig">${esc(t('Otra pregunta'))}${ico('right')}</button>${getKey() ? `<button class="btn btn-ghost btn-sm" type="button" id="enIA">${ico('sparkles')}${esc(t('Comentario del tutor de IA'))}</button>` : ''}</div>
      <div id="enOut" aria-live="polite"></div><div id="enIAout">${X.ia['e' + X.q] ? `<div class="fa-msg a">${md(X.ia['e' + X.q])}</div>` : ''}</div>`;
  } else {
    html += C.guias.map(g => `<h4>${esc(L(g.t))}</h4><ul>${g.x.map(x => `<li>${esc(L(x))}</li>`).join('')}</ul>`).join('') + `<p class="help">${esc(L(LABS.meta.aviso))}</p>`;
  }
  box.innerHTML = html;
  box.querySelectorAll('[data-cv]').forEach(b => b.onclick = () => { X.vista = b.dataset.cv; guarda(); pintaComunica(); box.querySelector(`[data-cv="${X.vista}"]`).focus(); });
  if (X.vista === 'cuna') {
    const mide = () => {
      const g = legibilidad(X.cuna, LANG), j = jergaEn(X.cuna, LANG), f = franjaLeg(g.indice);
      $('cuOut').innerHTML = !g.palabras ? '' : lectura([[t('Palabras'), `${g.palabras} / 300`], [t('Palabras por frase'), dec(g.ppf, 1)], [t(LANG === 'es' ? 'Fernández-Huerta' : 'Flesch'), `${dec(g.indice, 0)} · ${t(FRANJAS[f])}`], [t('Tecnicismos'), j.length]]) +
        (j.length ? `<p class="help">${esc(t('Tecnicismos que conviene quitar o explicar:'))} ${j.map(x => `<span class="fa-chip">${esc(x)}</span>`).join(' ')}</p>` : '') +
        `<p class="help">${esc(t('Índice de 0 (muy difícil) a 100 (muy fácil), con sílabas contadas de forma aproximada. Para la radio, apunta a «fácil» y a menos de 20 palabras por frase.'))}</p>`;
    };
    $('cuTxt').oninput = e => { X.cuna = e.target.value; guarda(); mide(); };
    $('cuEj').onclick = () => { X.cuna = L(C.ejemplo); $('cuTxt').value = X.cuna; guarda(); mide(); };
    if ($('cuIA')) $('cuIA').onclick = () => iaComunica('cuna', X.cuna, `Eres un editor de divulgación científica de la radio de la UMH. Un estudiante del Máster en Biotecnología y Bioingeniería ha escrito una cuña de radio de unas 300 palabras sobre su línea de investigación para un público no especializado. Da un comentario formativo breve (máximo 150 palabras): qué se entiende bien, qué frases o términos perdería un oyente que conduce, y una pregunta para mejorarla. No la reescribas ni pongas nota.`, 'cuIAout');
    mide();
  }
  if (X.vista === 'entrevista') {
    const mide = () => { const r = X.resp[X.q] || '', P = starPartes(r);
      $('enOut').innerHTML = wc(r) < 5 ? '' : `<div class="fa-concept">${Object.keys(C.star).map(k => `<span class="fa-chip ${P.includes(k) ? 'ok' : ''}">${P.includes(k) ? '✓' : '○'} ${esc(L(C.star[k]))}</span>`).join('')}</div><p class="help">${esc(t('Partes detectadas por palabras clave: es una guía para revisar, no una nota.'))}</p>`; };
    $('enTxt').oninput = e => { X.resp[X.q] = e.target.value; guarda(); mide(); };
    $('enSig').onclick = () => { X.q = (X.q + 1) % C.preguntas.length; guarda(); pintaComunica(); $('enTxt').focus(); };
    if ($('enIA')) $('enIA').onclick = () => iaComunica('e' + X.q, X.resp[X.q] || '', `Eres una persona de selección que entrevista a un egresado del Máster en Biotecnología y Bioingeniería para un puesto de investigación. La pregunta fue: «${L(C.preguntas[X.q])}». Comenta su respuesta en un máximo de 130 palabras según la estructura situación, tarea, acción y resultado: qué parte está clara, cuál falta o es vaga, y termina con UNA pregunta de seguimiento como haría en una entrevista real. No reescribas la respuesta ni pongas nota.`, 'enIAout');
    mide();
  }
}
async function iaComunica(clave, texto, consigna, salida) {
  if (wc(texto) < 20) return toast(t('Escribe al menos unas 20 palabras.'));
  if (!pideClave() || busy) return;
  const {t: limpio, n} = scrub(texto), p = consigna + '\n\nTEXTO DEL ESTUDIANTE:\n' + limpio + '\n' + INSTR_IDIOMA();
  if (!(await pideEnvio(p, n))) return;
  busy = true; $(salida).innerHTML = '<span class="spin"></span> ' + esc(t('El tutor está leyendo tu texto…'));
  try { const raw = await llm([{role: 'user', content: p}], {max: 600}); S.com.ia[clave] = raw.trim(); registro({v: 'comunica', pl: clave, n: wc(texto)}); await guardaYa(); $(salida).innerHTML = `<div class="fa-msg a">${md(S.com.ia[clave])}</div>`; }
  catch (e) { $(salida).textContent = e.message; toast(e.message, 8000); } finally { busy = false; }
}

/* ── Mi proyecto ── */
const SECC = () => Object.keys(LABS.miProyecto.secciones);
const proyN = () => SECC().filter(k => wc((S.proy || {})[k]) >= 8).length;
function presupuestoTxt() {
  const Sm = lab('proyecto').sim; if (!Sm || Sm.personal === undefined) return '';
  const P = presupuesto(Sm), B = LABS.proyecto;
  return Object.keys(B.partidas).filter(k => Sm[k]).map(k => `- ${L(B.partidas[k])}: ${eur(Sm[k])}`).join('\n') + `\n- ${L(B.sim.ind)}: ${eur(P.indirectos)}\n- ${L(B.sim.tot)}: ${eur(P.total)}`;
}
function pintaProyecto() {
  const X = S.proy || (S.proy = {}), M = LABS.miProyecto, box = $('pyBox');
  box.innerHTML = `<p>${esc(t('Escribe el borrador de una propuesta de investigación, como para una convocatoria. Se guarda solo en este navegador.'))}</p><div class="field"><label for="py-tit">${esc(t('Título provisional'))}</label><input type="text" id="py-tit" value="${esc(X.tit || '')}"></div>
    ${SECC().map((k, i) => `<div class="field fa-prot"><label for="py-${k}">${i + 1}. ${esc(L(M.secciones[k]))}</label><p class="help" id="pyg-${k}">${esc(L(M.guion[k]))}</p><textarea class="fa-ta" id="py-${k}" rows="${k === 'resumen' ? 5 : 4}" aria-describedby="pyg-${k}">${esc(X[k] || '')}</textarea>${k === 'presupuesto' ? `<div class="actions"><button class="btn btn-ghost btn-sm" type="button" id="pyPres">${esc(t('Traer el presupuesto del laboratorio 7'))}</button></div>` : ''}${k === 'resumen' ? `<p class="help" id="pyRes"></p>` : ''}</div>`).join('')}
    <p id="pyEst" role="status"></p><div class="actions"><button class="btn btn-primary" type="button" id="pyWord">${ico('download')}${esc(t('Descargar en Word'))}</button></div><p class="help">${esc(t('La app no evalúa el contenido. Revísalo con tu director o directora y con las bases de la convocatoria a la que lo presentes.'))}</p>`;
  const est = () => { $('pyEst').textContent = t('Apartados con contenido: {0} de {1}.', proyN(), SECC().length); const n = wc(X.resumen); $('pyRes').textContent = n ? t('{0} palabras', n) : ''; }; est();
  box.querySelectorAll('textarea,input').forEach(i => i.oninput = () => { X[i.id.slice(3)] = i.value; guarda(); est(); });
  $('pyPres').onclick = () => { const p = presupuestoTxt(); if (!p) return toast(t('Primero abre el simulador del laboratorio 7.')); X.presupuesto = ((X.presupuesto || '').trim() + '\n' + p).trim(); $('py-presupuesto').value = X.presupuesto; guarda(); est(); };
  $('pyWord').onclick = async () => { const md0 = SECC().map((k, i) => `## ${i + 1}. ${L(M.secciones[k])}\n\n${(X[k] || '').trim() || '*' + t('Pendiente') + '*'}`).join('\n\n');
    dl('umh3615_proyecto.docx', await wordDeMarkdown(md0, {titulo: (X.tit || '').trim() || t('Mi proyecto'), kicker: t('Borrador de propuesta'), pie: 'umh3615 · UMH 3615'}), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'); registro({v: 'proyecto', n: proyN()}); };
}
