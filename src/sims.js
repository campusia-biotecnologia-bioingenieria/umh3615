/* ══ umh3615 · los ocho simuladores. Dibujos en SVG a mano; los números salen de src/nucleo.js y los textos de LABS[lab].sim (JSON del profesorado) ══ */
const SIM = {};
const CL = {verde: '#0B6E69', azul: '#3A6EA5', morado: '#6B4FA8', ambar: '#8A5A12', rojo: '#A3222B', gris: '#56676B', tinta: '#12262B', claro: '#E1ECEA'};
const dec = (v, d = 2) => isFinite(v) ? v.toLocaleString(locale(), {minimumFractionDigits: d, maximumFractionDigits: d}) : '∞';
const por = (v, d = 1) => dec(v * 100, d) + ' %';
const pval = p => p < 0.001 ? '< ' + dec(0.001, 3) : dec(p, 3);
const eur = v => nf(v) + ' €';
const lectura = pares => `<div class="fa-read">${pares.map(([k, v]) => `<div><small>${esc(k)}</small><b>${v}</b></div>`).join('')}</div>`;
const sl = (id, k, v, min, max, step, lbl, unidad = '') => `<label>${esc(lbl)} <output id="o-${id}-${k}">${fmtN(v)} ${unidad}</output><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${esc(lbl)}"></label>`;
const segB = (k, ops, val, et = '') => `<div class="seg" role="group"${et ? ` aria-label="${esc(et)}"` : ''}>${ops.map(([v, txt]) => `<button type="button" data-k="${k}" data-v="${v}" aria-pressed="${String(val) === String(v)}">${esc(txt)}</button>`).join('')}</div>`;
const svgT = (w, h, tit, dentro) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(tit)}"><title>${esc(tit)}</title>${dentro}</svg>`;
const selT = (id, lbl, ops, val) => `<label class="fa-sel" for="${id}">${esc(lbl)}<select id="${id}">${ops.map(([v, txt]) => `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(txt)}</option>`).join('')}</select></label>`;
/* enlaza controles: los deslizadores repintan solo lo calculado; los botones, todo el simulador */
function enlaza(id, box, recalcula) {
  const Sm = lab(id).sim;
  box.querySelectorAll('input[type=range][data-k]').forEach(i => i.oninput = () => { Sm[i.dataset.k] = +i.value; recalcula(); experimento(id); });
  box.querySelectorAll('button[data-k][data-v]').forEach(b => b.onclick = () => { const {k, v} = b.dataset; Sm[k] = isNaN(+v) ? v : +v; experimento(id); pintaSim(id); const q = $('sim-' + id).querySelector(`[data-k="${k}"][data-v="${v}"]`); if (q) q.focus({preventScroll: true}); });
}
/* un desplegable cambia el estado y repinta, devolviendo el foco */
const alCambiar = (id, sel, k, conv = x => x) => { const s = $(sel); if (s) s.onchange = () => { lab(id).sim[k] = conv(s.value); experimento(id); pintaSim(id); $(sel).focus(); }; };
const salida = (id, k, v, u = '') => { const o = $('o-' + id + '-' + k); if (o) o.textContent = (typeof v === 'string' ? v : fmtN(v)) + (u ? ' ' + u : ''); };
const ini = (Sm, o) => { Object.keys(o).forEach(k => { if (Sm[k] === undefined) Sm[k] = o[k]; }); return Sm; };

/* 1 · seguridad y bioseguridad: grupo de riesgo → nivel de contención; estantería de reactivos */
SIM.seguridad = {pinta(box) {
  const Sm = ini(lab('seguridad').sim, {ag: 'ecoli', r1: 'hcl', r2: 'naoh'}), B = LABS.seguridad, T = B.sim, A = AGENTES.find(x => x.k === Sm.ag) || AGENTES[0], g = A.g, nv = nivelContencion(g), inc = incompatibles(Sm.r1, Sm.r2);
  const niveles = [1, 2, 3, 4].map(i => `<g><rect x="${(i - 1) * 78 + 4}" y="8" width="70" height="${18 + i * 12}" rx="8" fill="${i === nv ? CL.verde : CL.claro}"/><text x="${(i - 1) * 78 + 39}" y="${30 + i * 12 - 4}" text-anchor="middle" font-size="15" font-weight="800" fill="${i === nv ? '#fff' : CL.gris}">${i}</text></g>`).join('');
  box.innerHTML = `<h3>${ico('shield')} ${esc(L(T.agente))}</h3>${selT('segAg', L(T.agente), AGENTES.map(x => [x.k, L(B.agentes[x.k])]), Sm.ag)}
    ${lectura([[L(T.grupo), g], [L(T.nivel), nv]])}<p>${esc(L(B.grupoDef[g]))}</p>
    ${svgT(320, 82, L(B.niveles[nv]), niveles)}<p class="help"><b>${esc(cap(L(B.niveles[nv])))}.</b> ${esc(L(B.nivelDef[nv]))}</p>
    <h3 style="margin-top:16px">${ico('flask')} ${esc(L(T.estanteria))}</h3><div class="fa-ctl">${selT('segR1', L(T.r1), REACTIVOS.map(x => [x.k, L(B.reactivos[x.k])]), Sm.r1)}${selT('segR2', L(T.r2), REACTIVOS.map(x => [x.k, L(B.reactivos[x.k])]), Sm.r2)}</div>
    <div class="fa-fb ${inc ? 'no' : 'ok'}" aria-live="polite"><b>${esc(L(T.juntos))} ${esc(L(inc ? T.no : T.si))}.</b>${esc(cap(L(B.motivos[inc || 'ok'])))}.</div><p class="help">${esc(L(T.nota))}</p>`;
  alCambiar('seguridad', 'segAg', 'ag'); alCambiar('seguridad', 'segR1', 'r1'); alCambiar('seguridad', 'segR2', 'r2');
}};

/* 2 · diseño: tamaño de muestra, curva de potencia y pseudorreplicación */
SIM.diseno = {pinta(box) {
  const Sm = ini(lab('diseno').sim, {delta: 15, sd: 20, pot: 80, rat: 3, campos: 10}), T = LABS.diseno.sim;
  box.innerHTML = `<h3>${ico('flask')} ${esc(L(T.n))}</h3><div class="fa-ctl">${sl('diseno', 'delta', Sm.delta, 5, 30, 1, L(T.delta))}${sl('diseno', 'sd', Sm.sd, 5, 40, 1, L(T.sd))}</div>
    <p class="fa-sub">${esc(L(T.pot))}</p>${segB('pot', [[80, '80 %'], [90, '90 %'], [95, '95 %']], Sm.pot, L(T.pot))}<div id="dOut"></div>
    <h3 style="margin-top:16px">${ico('layers')} ${esc(L(T.pseudo))}</h3><div class="fa-ctl">${sl('diseno', 'rat', Sm.rat, 2, 10, 1, L(T.ratones))}${sl('diseno', 'campos', Sm.campos, 1, 20, 1, L(T.campos))}</div><div id="dPs"></div><p class="help">${esc(L(T.nota))}</p>`;
  const calc = () => {
    const n = nDosMedias({delta: Sm.delta, sd: Sm.sd, pot: Sm.pot / 100}), W = 320, H = 130, xm = Math.max(40, n * 1.6), X = v => 30 + v / xm * (W - 40), Y = p => H - 20 - p * (H - 34);
    const pts = []; for (let k = 2; k <= xm; k += Math.max(1, Math.floor(xm / 60))) pts.push(`${X(k).toFixed(1)},${Y(potencia({delta: Sm.delta, sd: Sm.sd, n: k})).toFixed(1)}`);
    salida('diseno', 'delta', Sm.delta); salida('diseno', 'sd', Sm.sd); salida('diseno', 'rat', Sm.rat); salida('diseno', 'campos', Sm.campos);
    $('dOut').innerHTML = lectura([[L(T.n), nf(n)], [L(T.total), nf(n * 3)], [L(T.alfa), dec(0.05, 2)]]) + svgT(W, H, L(T.pot), `<line x1="30" y1="${Y(0)}" x2="${W - 10}" y2="${Y(0)}" stroke="${CL.gris}"/><line x1="30" y1="${Y(Sm.pot / 100)}" x2="${W - 10}" y2="${Y(Sm.pot / 100)}" stroke="${CL.claro}" stroke-dasharray="4 3"/>
      <polyline points="${pts.join(' ')}" fill="none" stroke="${CL.azul}" stroke-width="2.5"/><circle cx="${X(n)}" cy="${Y(potencia({delta: Sm.delta, sd: Sm.sd, n}))}" r="5" fill="${CL.verde}"/><text x="${X(n) + 7}" y="${Y(Sm.pot / 100) - 6}" font-size="12" fill="${CL.tinta}">n = ${n}</text>
      <text x="30" y="${H - 4}" font-size="11" fill="${CL.gris}">0</text><text x="${W - 12}" y="${H - 4}" font-size="11" text-anchor="end" fill="${CL.gris}">${Math.round(xm)}</text><text x="4" y="${Y(1) + 4}" font-size="11" fill="${CL.gris}">1</text><text x="4" y="${Y(0) + 4}" font-size="11" fill="${CL.gris}">0</text>`);
    const E = nEfectivo({animales: Sm.rat, medidasPorAnimal: Sm.campos}), cw = 300 / Sm.rat;
    $('dPs').innerHTML = svgT(320, 70, L(T.pseudo), Array.from({length: Sm.rat}, (_, i) => `<circle cx="${12 + i * cw + cw / 2}" cy="24" r="12" fill="${CL.verde}" opacity=".85"/>${Array.from({length: Sm.campos}, (_, j) => `<circle cx="${12 + i * cw + 4 + (j % 5) * Math.min(7, (cw - 8) / 5)}" cy="${46 + Math.floor(j / 5) * 6}" r="2" fill="${CL.gris}"/>`).join('')}`).join('')) + lectura([[L(T.medidas), nf(E.medidas)], [L(T.nReal), nf(E.n)]]);
  };
  enlaza('diseno', box, calc); calc();
}};

/* 3 · estadística: tres grupos, ANOVA y t con y sin corrección; contador de repeticiones */
SIM.estadistica = {pinta(box) {
  const Sm = ini(lab('estadistica').sim, {ef: 0, sd: 12, n: 6, sem: 1, reps: [], clave: ''}), T = LABS.estadistica.sim;
  box.innerHTML = `<h3>${ico('chart')} ${esc(L(T.eje))}</h3><div class="fa-ctl">${sl('estadistica', 'ef', Sm.ef, 0, 30, 1, L(T.ef))}${sl('estadistica', 'sd', Sm.sd, 4, 25, 1, L(T.sd))}${sl('estadistica', 'n', Sm.n, 3, 15, 1, L(T.n))}</div>
    <div class="actions"><button class="btn btn-ghost btn-sm" type="button" id="eOtra">${ico('refresh')}${esc(L(T.otra))}</button></div><div id="eOut" aria-live="polite"></div><p class="help">${esc(L(T.nota))}</p>`;
  const calc = () => {
    const k = [Sm.ef, Sm.sd, Sm.n].join('|'); if (Sm.clave !== k) { Sm.clave = k; Sm.reps = []; }
    const V = viabilidad(hashStr(S.pid + '|est|' + Sm.sem), {n: Sm.n, sd: Sm.sd, efPep: Sm.ef}), A = anova1([V.ctrl, V.gel, V.pep]);
    const C = [['ctrl', 'gel'], ['ctrl', 'pep'], ['gel', 'pep']].map(([a, b]) => ({a, b, ...tStudent(V[a], V[b])})), alguna = C.some(c => c.p < 0.05);
    if (!Sm.reps.some(x => x.s === Sm.sem)) Sm.reps.push({s: Sm.sem, t: alguna, a: A.p < 0.05});
    salida('estadistica', 'ef', Sm.ef); salida('estadistica', 'sd', Sm.sd); salida('estadistica', 'n', Sm.n);
    const todos = GRUPOS.flatMap(g => V[g]), lo = Math.min(...todos, 60), hi = Math.max(...todos, 140), Y = v => 150 - (v - lo) / (hi - lo) * 130, G = LABS.estadistica.sim.grupos;
    const dib = GRUPOS.map((g, i) => { const x = 60 + i * 100, m = media(V[g]); return V[g].map((v, j) => `<circle cx="${x - 14 + (j % 7) * 4.6}" cy="${Y(v).toFixed(1)}" r="3.6" fill="${[CL.gris, CL.azul, CL.verde][i]}" opacity=".8"/>`).join('') + `<line x1="${x - 24}" x2="${x + 24}" y1="${Y(m)}" y2="${Y(m)}" stroke="${CL.tinta}" stroke-width="2.5"/><text x="${x}" y="172" text-anchor="middle" font-size="11.5" fill="${CL.tinta}">${esc(L(G[g]))}</text>`; }).join('');
    const nr = Sm.reps.length;
    $('eOut').innerHTML = svgT(320, 180, L(T.eje), `<line x1="20" x2="310" y1="${Y(100)}" y2="${Y(100)}" stroke="${CL.claro}" stroke-dasharray="4 3"/>${dib}`) +
      lectura([['ANOVA F', dec(A.F, 2)], ['p (ANOVA)', pval(A.p)], ['η²', dec(A.eta2, 2)]]) +
      `<div class="fa-tw"><table><thead><tr><th>${esc(L(T.comp))}</th><th>t</th><th>${esc(L(T.pSin))}</th><th>${esc(L(T.pBon))}</th></tr></thead><tbody>${C.map(c => `<tr><th scope="row">${esc(L(G[c.a]))} – ${esc(L(G[c.b]))}</th><td>${dec(c.t, 2)}</td><td>${c.p < 0.05 ? '<b>' + pval(c.p) + '</b>' : pval(c.p)}</td><td>${pval(Math.min(1, 3 * c.p))}</td></tr>`).join('')}</tbody></table></div>` +
      lectura([[L(T.repes), nr], [L(T.algunaT), `${Sm.reps.filter(x => x.t).length}/${nr}`], [L(T.anovaSig), `${Sm.reps.filter(x => x.a).length}/${nr}`]]);
  };
  enlaza('estadistica', box, calc); calc();
  $('eOtra').onclick = () => { Sm.sem++; experimento('estadistica'); calc(); };
}};

/* 4 · bases de datos: reconocer un identificador por su formato */
const URL_BASE = {uniprot: x => 'https://www.uniprot.org/uniprotkb/' + x, pdb: x => 'https://www.rcsb.org/structure/' + x, refseq: x => 'https://www.ncbi.nlm.nih.gov/nuccore/' + x, ensembl: x => 'https://www.ensembl.org/id/' + x,
  go: x => 'https://amigo.geneontology.org/amigo/term/' + x, dbsnp: x => 'https://www.ncbi.nlm.nih.gov/snp/' + x, pubchem: x => 'https://pubchem.ncbi.nlm.nih.gov/compound/' + x.replace(/\D/g, ''),
  chembl: x => 'https://www.ebi.ac.uk/chembl/explore/compound/' + x.toUpperCase(), cas: x => 'https://commonchemistry.cas.org/detail?cas_rn=' + x, doi: x => 'https://doi.org/' + x, pmid: x => 'https://pubmed.ncbi.nlm.nih.gov/' + x.replace(/\D/g, '') + '/'};
SIM.bases = {pinta(box) {
  const Sm = ini(lab('bases').sim, {id: 'P04637'}), B = LABS.bases, T = B.sim;
  box.innerHTML = `<h3>${ico('search')} ${esc(L(T.id))}</h3><div class="field"><label for="bId">${esc(L(T.id))}</label><input type="text" id="bId" autocomplete="off" spellcheck="false" value="${esc(Sm.id)}"></div><div id="bOut" aria-live="polite"></div>
    <p class="fa-sub">${esc(L(T.ejemplos))}</p><div class="fa-row">${B.ids.map(x => `<button class="btn btn-ghost btn-sm" type="button" data-bid="${esc(x.id)}">${esc(x.id)}</button>`).join('')}</div><p class="help">${esc(L(T.nota))}</p>`;
  const calc = () => {
    const id = Sm.id.trim(), k = detectaBase(id), ej = B.ids.find(x => x.id.toLowerCase() === id.toLowerCase()), casOk = k === 'cas' ? casValido(id) : null;
    $('bOut').innerHTML = !id ? '' : !k ? `<div class="fa-fb no"><b>${esc(L(T.nada))}</b></div>` :
      lectura([[L(T.base), esc(L(B.dbs[k]))], [L(T.que), esc(ej ? L(ej.que) : L(T.desconocido))]]) + (casOk === null ? '' : `<div class="fa-fb ${casOk ? 'ok' : 'no'}"><b>${esc(L(casOk ? T.casOk : T.casMal))}</b></div>`) +
      (casOk === false ? '' : `<p><a href="${esc(URL_BASE[k](id))}" target="_blank" rel="noopener">${ico('ext')} ${esc(L(T.abrir))}</a></p>`);
  };
  $('bId').oninput = e => { Sm.id = e.target.value; experimento('bases'); calc(); };
  box.querySelectorAll('[data-bid]').forEach(b => b.onclick = () => { Sm.id = b.dataset.bid; $('bId').value = Sm.id; experimento('bases'); calc(); });
  calc();
}};

/* 5 · bibliometría: índice h con citas editables; factor de impacto */
SIM.biblio = {pinta(box) {
  const Sm = ini(lab('biblio').sim, {c0: 40, c1: 25, c2: 18, c3: 12, c4: 9, c5: 6, c6: 3, c7: 1, mil: 0, k1: 420, k2: 380, i1: 120, i2: 110}), T = LABS.biblio.sim;
  box.innerHTML = `<h3>${ico('book')} ${esc(L(T.h))}</h3><div class="fa-ctl">${Array.from({length: 8}, (_, i) => sl('biblio', 'c' + i, Sm['c' + i], 0, 60, 1, `${L(T.art)} ${i + 1}`, L(T.citas))).join('')}</div>
    ${segB('mil', [[0, '+0'], [1, L(T.mil)]], Sm.mil, L(T.mil))}<div id="hOut" aria-live="polite"></div><p class="help">${esc(L(T.nota))}</p>
    <h3 style="margin-top:16px">${ico('chart')} ${esc(L(T.fi))}</h3><div class="fa-ctl">${sl('biblio', 'k1', Sm.k1, 0, 1000, 10, L(T.c1))}${sl('biblio', 'k2', Sm.k2, 0, 1000, 10, L(T.c2))}${sl('biblio', 'i1', Sm.i1, 10, 300, 5, L(T.i1))}${sl('biblio', 'i2', Sm.i2, 10, 300, 5, L(T.i2))}</div><div id="fiOut"></div>`;
  const calc = () => {
    const c = Array.from({length: 8}, (_, i) => Sm['c' + i] + (i === 0 && Sm.mil ? 1000 : 0)), h = indiceH(c), o = c.slice().sort((a, b) => b - a), mx = 60, bw = 34, Y = v => 150 - Math.min(v, mx) / mx * 130;
    for (let i = 0; i < 8; i++) salida('biblio', 'c' + i, Sm['c' + i], L(T.citas));
    ['k1', 'k2', 'i1', 'i2'].forEach(k => salida('biblio', k, Sm[k]));
    $('hOut').innerHTML = svgT(320, 170, L(T.h), o.map((v, i) => `<rect x="${20 + i * (bw + 4)}" y="${Y(v)}" width="${bw}" height="${150 - Y(v)}" rx="4" fill="${i < h ? CL.verde : CL.claro}"/><text x="${20 + i * (bw + 4) + bw / 2}" y="${Math.max(12, Y(v) - 4)}" text-anchor="middle" font-size="11" fill="${CL.tinta}">${v > mx ? nf(v) : v}</text>`).join('') +
      `<line x1="${20 + bw / 2}" y1="${Y(1)}" x2="${20 + 7 * (bw + 4) + bw / 2}" y2="${Y(8)}" stroke="${CL.rojo}" stroke-width="2" stroke-dasharray="4 3"/>${o.map((_, i) => `<text x="${20 + i * (bw + 4) + bw / 2}" y="164" text-anchor="middle" font-size="10.5" fill="${CL.gris}">${i + 1}</text>`).join('')}`) +
      lectura([[L(T.h), h], [L(T.total), nf(suma(c))]]);
    $('fiOut').innerHTML = lectura([[L(T.fiR), dec(factorImpacto({citas1: Sm.k1, citas2: Sm.k2, items1: Sm.i1, items2: Sm.i2}), 3)]]);
  };
  enlaza('biblio', box, calc); calc();
}};

/* 6 · integridad: fábrica de falsos positivos y western blot con dos carriles duplicados */
SIM.integridad = {pinta(box) {
  const Sm = ini(lab('integridad').sim, {m: 1, miradas: 1, n: 20, wb: 1, sel: [], res: null}), T = LABS.integridad.sim, W = western(hashStr(S.pid + '|wb|' + Sm.wb));
  const carril = (L0, i) => L0.map(b => `<rect x="${14 + i * 50 + (1 - b.w) * 18}" y="${20 + b.y * 120}" width="${36 * b.w}" height="${Math.max(4, b.h * 60)}" rx="3" fill="${CL.tinta}" opacity="${(0.35 + b.w * 0.6).toFixed(2)}"/>`).join('');
  box.innerHTML = `<h3>${ico('scale')} ${esc(L(T.fp))}</h3><div class="fa-ctl">${sl('integridad', 'm', Sm.m, 1, 10, 1, L(T.m))}${sl('integridad', 'miradas', Sm.miradas, 1, 5, 1, L(T.miradas))}${sl('integridad', 'n', Sm.n, 10, 40, 5, L(T.n))}</div><div id="iOut" aria-live="polite"></div><p class="help">${esc(L(T.nota))}</p>
    <h3 style="margin-top:16px">${ico('search')} ${esc(L(T.wb))}</h3>${svgT(320, 160, L(T.wb), `<rect x="4" y="8" width="312" height="148" rx="8" fill="#F1F4F3"/>${W.carriles.map(carril).join('')}${Sm.sel.map(i => `<rect x="${12 + i * 50}" y="12" width="44" height="140" rx="6" fill="none" stroke="${CL.azul}" stroke-width="3"/>`).join('')}`)}
    <div class="fa-row" role="group" aria-label="${esc(L(T.elige))}">${W.carriles.map((_, i) => `<button class="btn btn-ghost btn-sm" type="button" data-wb="${i}" aria-pressed="${Sm.sel.includes(i)}">${esc(L(T.carril))} ${i + 1}</button>`).join('')}<button class="btn btn-ghost btn-sm" type="button" id="wbOtro">${ico('refresh')}${esc(L(T.otro))}</button></div>
    ${Sm.res ? `<div class="fa-fb ${Sm.res === 'ok' ? 'ok' : 'no'}" aria-live="polite"><b>${esc(L(Sm.res === 'ok' ? T.bien : T.mal))}</b></div>` : `<p class="help">${esc(L(T.elige))}</p>`}`;
  let _t = null;
  const calc = () => {
    ['m', 'miradas', 'n'].forEach(k => salida('integridad', k, Sm[k]));
    clearTimeout(_t); _t = setTimeout(() => {
      const fp = phacking(hashStr(S.pid + '|ph|' + Sm.m + '|' + Sm.miradas + '|' + Sm.n), {m: Sm.m, miradas: Sm.miradas, n: Sm.n, sims: 1000});
      $('iOut').innerHTML = `<div class="fa-barras"><div><span>${esc(L(T.fp))}</span><div class="fa-bar" style="--c:${fp > 0.075 ? CL.rojo : CL.verde}"><span style="width:${Math.min(100, fp * 200)}%"></span></div><b>${por(fp, 1)}</b></div><div><span>${esc(L(T.teor))}</span><div class="fa-bar" style="--c:${CL.gris}"><span style="width:10%"></span></div><b>${por(0.05, 0)}</b></div></div>`;
    }, 60);
  };
  enlaza('integridad', box, calc); calc();
  box.querySelectorAll('[data-wb]').forEach(b => b.onclick = () => { const i = +b.dataset.wb; Sm.sel = Sm.sel.includes(i) ? Sm.sel.filter(x => x !== i) : [...Sm.sel, i].slice(-2); Sm.res = Sm.sel.length === 2 ? (Sm.sel.slice().sort().join() === W.dup.join() ? 'ok' : 'no') : null; experimento('integridad'); pintaSim('integridad'); const q = $('sim-integridad').querySelector(`[data-wb="${i}"]`); if (q) q.focus({preventScroll: true}); });
  $('wbOtro').onclick = () => { Sm.wb++; Sm.sel = []; Sm.res = null; experimento('integridad'); pintaSim('integridad'); $('wbOtro').focus(); };
}};

/* 7 · proyecto: presupuesto con las reglas de la convocatoria simulada y panel de evaluación */
SIM.proyecto = {pinta(box) {
  const Sm = ini(lab('proyecto').sim, {personal: 120000, fungible: 40000, equipos: 20000, viajes: 10000, subcontratacion: 10000, otros: 0, ex: 4, im: 3, ej: 3}), B = LABS.proyecto, T = B.sim;
  const lim = {personal: 200000, fungible: 80000, equipos: 100000, viajes: 30000, subcontratacion: 80000, otros: 20000};
  box.innerHTML = `<h3>${ico('calendar')} ${esc(L(T.tot))}</h3><div class="fa-ctl">${Object.keys(lim).map(k => sl('proyecto', k, Sm[k], 0, lim[k], k === 'personal' ? 5000 : 1000, L(B.partidas[k]), '€')).join('')}</div><div id="pOut" aria-live="polite"></div>
    <h3 style="margin-top:16px">${ico('users')} ${esc(L(T.panel))}</h3><div class="fa-ctl">${['ex', 'im', 'ej'].map(k => sl('proyecto', k, Sm[k], 0, 5, 0.5, L(B.criterios[k]))).join('')}</div><div id="pPan" aria-live="polite"></div><p class="help">${esc(L(T.nota))}</p>`;
  const calc = () => {
    Object.keys(lim).forEach(k => salida('proyecto', k, Sm[k], '€')); ['ex', 'im', 'ej'].forEach(k => salida('proyecto', k, Sm[k]));
    const P = presupuesto(Sm), mx = Math.max(CONV.maxTotal, P.total);
    $('pOut').innerHTML = lectura([[L(T.dir), eur(P.directos)], [L(T.ind), eur(P.indirectos)], [L(T.tot), eur(P.total)]]) +
      `<div class="fa-barras"><div><span>${esc(L(T.tot))}</span><div class="fa-bar" style="--c:${P.total > CONV.maxTotal ? CL.rojo : CL.verde}"><span style="width:${P.total / mx * 100}%"></span></div><b>${nf(P.total / 1000)} k€</b></div></div>` +
      (P.fallos.length ? `<div class="fa-fb no"><b>${esc(cap(P.fallos.map(f => L(B.reglas[f])).join('; ')))}.</b></div>` : `<div class="fa-fb ok"><b>${esc(L(T.cumple))}.</b></div>`);
    const E = evaluaPanel([Sm.ex, Sm.im, Sm.ej]);
    $('pPan').innerHTML = lectura([[L(T.suma), dec(E.suma, 1) + ' / 15']]) + `<div class="fa-fb ${E.pasa ? 'ok' : 'no'}"><b>${esc(L(E.pasa ? T.pasa : T.noPasa))}.</b></div>`;
  };
  enlaza('proyecto', box, calc); calc();
}};

/* 8 · patente: novedad según el orden póster/solicitud y plazos desde la prioridad */
SIM.patente = {pinta(box) {
  const Sm = ini(lab('patente').sim, {poster: 4, sol: 8}), T = LABS.patente.sim, PZ = LABS.patente.plazos;
  box.innerHTML = `<h3>${ico('rocket')} ${esc(L(T.linea))}</h3><div class="fa-ctl">${sl('patente', 'poster', Sm.poster, -1, 23, 1, L(T.poster))}${sl('patente', 'sol', Sm.sol, 0, 23, 1, L(T.solicitud))}</div><div id="ptOut" aria-live="polite"></div><p class="help">${esc(L(T.nota))}</p>`;
  const calc = () => {
    salida('patente', 'poster', Sm.poster < 0 ? L(T.sinPoster) : L(mesTxt(Sm.poster))); salida('patente', 'sol', L(mesTxt(Sm.sol)));
    const F = plazos(Sm.sol), sinP = Sm.poster < 0, ok = sinP || Sm.poster > Sm.sol, igual = !sinP && Sm.poster === Sm.sol, X = m => 14 + m / 54 * 292;
    const marca = (m, c, txt, y) => `<line x1="${X(m)}" x2="${X(m)}" y1="30" y2="70" stroke="${c}" stroke-width="3"/><text x="${X(m)}" y="${y}" font-size="11" text-anchor="middle" fill="${c}">${esc(txt)}</text>`;
    $('ptOut').innerHTML = svgT(320, 96, L(T.linea), `<line x1="14" x2="306" y1="50" y2="50" stroke="${CL.gris}" stroke-width="2"/>${[0, 12, 24, 36, 48].map(m => `<text x="${X(m)}" y="90" font-size="10.5" text-anchor="middle" fill="${CL.gris}">${2027 + m / 12}</text>`).join('')}
      ${marca(Sm.sol, CL.verde, '★', 24)}${marca(F.prioridad, CL.azul, '12', 24)}${marca(F.publicacion, CL.morado, '18', 24)}${F.pct <= 54 ? marca(F.pct, CL.ambar, '30', 24) : ''}${sinP ? '' : marca(Sm.poster, ok ? CL.gris : CL.rojo, 'P', 80)}`) +
      `<div class="fa-fb ${igual ? 'no' : ok ? 'ok' : 'no'}"><b>${esc(L(igual ? T.mismo : ok ? T.ok : T.mal))}</b></div>` +
      `<p class="fa-sub">${esc(L(T.plazos))}</p><div class="fa-tw"><table><tbody>${['prioridad', 'publicacion', 'pct', 'vigencia'].map(k => `<tr><th scope="row">${esc(cap(L(PZ[k])))}</th><td>${esc(L(mesTxt(F[k])))}</td></tr>`).join('')}</tbody></table></div>`;
  };
  enlaza('patente', box, calc); calc();
}};
