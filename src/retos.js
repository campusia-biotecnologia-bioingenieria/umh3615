/* ══ Retos de los 8 laboratorios de umh3615: se GENERAN y se CORRIGEN por código (lógica pura, sin DOM; se prueba en Node: tests/retos_test.cjs).
   Un reto guarda DATOS, no frases: el enunciado es una referencia a LABS[lab].retos[plantilla] y sus huecos ({0}, {1}…) son números,
   textos {es,en,pt} o plantillas anidadas {t, a}. La interfaz lo traduce al pintar, en el idioma del momento.
   Misma semilla → mismo reto (el profesorado puede reproducir cualquier variante). ══ */

/* semilla a partir de un texto (FNV-1a de 32 bits) */
function hashStr(s) { let h = 0x811c9dc5; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
const elige = (r, a) => a[Math.floor(r() * a.length)];
function mezcla(a, r) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
/* opción múltiple: la correcta y los distractores, mezclados; devuelve {opc, ok} */
function om(r, buena, malas) { const o = mezcla([buena, ...malas], r); return {opc: o, ok: o.indexOf(buena)}; }
const entre = (r, a, b, paso = 1) => a + Math.floor(r() * (Math.floor((b - a) / paso) + 1)) * paso;

/* formato de números dentro de los retos: cadenas ya con la coma o el punto de cada idioma, para que la interfaz no redondee */
const fx = (x, d = 1) => { const s = Number(x).toFixed(d); return {es: s.replace('.', ','), en: s, pt: s.replace('.', ',')}; };
const nfr = (x, d = 1) => Math.abs(x - Math.round(x)) < 1e-9 ? Math.round(x) : fx(x, d);
const num2 = x => { const s = String(+Number(x).toPrecision(6)); return {es: s.replace('.', ','), en: s, pt: s.replace('.', ',')}; };

/* plantillas de post-test de cada laboratorio (la «pre» es el reto de predicción, siempre el primero) */
const PLANTILLAS = {seguridad: ['grupo', 'picto', 'incompat', 'afirma'], diseno: ['control', 'replica', 'tamano', 'afirma'], estadistica: ['prueba', 'fwer', 'bonf', 'tcalc', 'afirma'],
  bases: ['id', 'donde', 'primaria', 'cas', 'afirma'], biblio: ['h', 'fi', 'cuartil', 'errorRef', 'afirma'], integridad: ['conducta', 'meta', 'heter', 'afirma'],
  proyecto: ['indirectos', 'regla', 'panel', 'criterio', 'afirma'], patente: ['novedad', 'plazo', 'requisito', 'etapa', 'afirma']};
/* tema del programa que trabaja cada plantilla (algunos generadores lo afinan con g.tema) */
const _T = (lab, tema) => Object.fromEntries(['pre', ...PLANTILLAS[lab]].map(p => [p, tema]));
const TEMA_PL = {seguridad: _T('seguridad', '1.1'), diseno: _T('diseno', '2.1'), estadistica: _T('estadistica', '2.4'), bases: {..._T('bases', '2.2'), cas: '2.3', afirma: '2.3'},
  biblio: _T('biblio', '3.2'), integridad: _T('integridad', '4.1'), proyecto: {..._T('proyecto', '3.5'), pre: '3.8', indirectos: '3.8', regla: '3.8'},
  patente: {..._T('patente', '3.7'), etapa: '5.1', afirma: '5.1'}};
const QUIM = ['pubchem', 'chembl', 'cas'];

const tpl = (t, ...a) => ({t, a});                        // plantilla anidada: se rellena al pintar
const VF = v => v ? LABS.meta.vf.v : LABS.meta.vf.f;
/* reto de clasificación a partir de un banco [{k, txt, …}] y un diccionario de categorías; n = número de opciones */
function deBanco(r, banco, cats, n = 4, por = null) {
  const x = elige(r, banco), otras = mezcla(Object.keys(cats).filter(k => k !== x.k), r).slice(0, n - 1);
  return {tipo: 'om', ...om(r, cats[x.k], otras.map(k => cats[k])), a: [x.txt], solA: [x.txt, cats[x.k], por ? x[por] : ''], clave: [cats[x.k]], data: {i: banco.indexOf(x), k: x.k}};
}
const deAfirma = (r, lista) => { const x = elige(r, lista); return {tipo: 'vf', ok: x.v, a: [x.txt], solA: [x.txt, VF(x.v), x.por], clave: [], data: {i: lista.indexOf(x)}}; };
const deLista = (r, ops) => om(r, ops[0], ops.slice(1));     // la primera opción es la correcta
/* textos compuestos en los tres idiomas */
const une = (a, b, sep = {es: ' y ', en: ' and ', pt: ' e '}) => ({es: a.es + sep.es + b.es, en: a.en + sep.en + b.en, pt: a.pt + sep.pt + b.pt});
const lit = s => ({es: s, en: s, pt: s});
const mesTxt = m => { const M = LABS.patente.meses, F = LABS.patente.fechaFmt, y = String(2027 + Math.floor(m / 12)); return {es: F.es.replace('{0}', M.es[m % 12]).replace('{1}', y), en: F.en.replace('{0}', M.en[m % 12]).replace('{1}', y), pt: F.pt.replace('{0}', M.pt[m % 12]).replace('{1}', y)}; };
const pctTxt = x => nfr(redondea(x * 100, 1));
/* estudios ficticios para los retos de metaanálisis */
function estudiosMeta(r, k = 3) { return Array.from({length: k}, () => ({e: entre(r, 4, 22), se: entre(r, 15, 60) / 10})); }
const tablaMeta = E => ({cab: [_('Estudio', 'Study', 'Estudo'), _('Diferencia (puntos)', 'Difference (points)', 'Diferença (pontos)'), _('Error estándar', 'Standard error', 'Erro padrão')],
  filas: E.map((x, i) => [String(i + 1), x.e, fx(x.se, 1)])});
/* referencia en estilo Vancouver, con o sin un error inyectado */
function refVancouver(R, err) {
  const autor = err === 'autor' ? R.autorMal : R.autor, pag = err === 'paginas' ? R.pagMal : R.pag, doi = err === 'doi' ? R.doi.replace(/^10\./, '') : R.doi;
  return `${autor}. ${R.tit}. ${R.rev}. ${err === 'anio' ? '' : R.anio + ';'}${R.vol}:${pag}. doi:${doi}`;
}
/* presupuesto que incumple exactamente la regla k (o ninguna, k = 'ok') */
function presupuestoCon(r, k) {
  for (let n = 0; n < 2000; n++) {
    const P = {personal: entre(r, 50, 150) * 1000, fungible: entre(r, 10, 50) * 1000, equipos: entre(r, 0, k === 'equipos' ? 90 : 40) * 1000, viajes: entre(r, 2, 15) * 1000, subcontratacion: entre(r, 0, k === 'sub' ? 70 : 25) * 1000};
    if (k === 'total') P.personal += entre(r, 20, 60) * 1000;
    const B = presupuesto(P), f = B.fallos;
    if (k === 'ok' ? !f.length : f.length === 1 && f[0] === k) return {P, B};
  }
  throw new Error('sin presupuesto para ' + k);
}

/* generadores: cada uno recibe el PRNG de su semilla y devuelve el reto como datos. Las cifras salen de src/nucleo.js.
   «clave» y «numeros» son lo que el tutor no puede decir. */
const GEN = {
  seguridad: {
    pre: r => { const N = LABS.seguridad.niveles; return {tipo: 'om', ...om(r, N[2], [N[1], N[3], N[4]]), clave: [N[2]]}; },
    grupo: r => { const x = elige(r, AGENTES), G = LABS.seguridad.grupos, g = x.g; return {tipo: 'om', ...om(r, G[g], [1, 2, 3, 4].filter(y => y !== g).map(y => G[y])), a: [LABS.seguridad.agentes[x.k]], solA: [LABS.seguridad.agentes[x.k], G[g], LABS.seguridad.grupoDef[g]], clave: [G[g]], data: {k: x.k}}; },
    picto: r => { const P = LABS.seguridad.pictos, k = elige(r, PICTOS); return {tipo: 'om', ...om(r, P[k], mezcla(PICTOS.filter(x => x !== k), r).slice(0, 3).map(x => P[x])), a: [k, LABS.seguridad.pictoDibujo[k]], solA: [k, P[k]], clave: [P[k]], data: {k}}; },
    incompat: r => {
      const R = LABS.seguridad.reactivos, ks = REACTIVOS.map(x => x.k), pares = [];
      ks.forEach((a, i) => ks.slice(i + 1).forEach(b => pares.push([a, b, incompatibles(a, b)])));
      const malo = elige(r, pares.filter(p => p[2])), buenos = mezcla(pares.filter(p => !p[2]), r).slice(0, 3), txt = p => une(R[p[0]], R[p[1]]);
      return {tipo: 'om', ...om(r, txt(malo), buenos.map(txt)), solA: [txt(malo), LABS.seguridad.motivos[malo[2]]], clave: [txt(malo)], data: {par: malo}};
    },
    afirma: r => deAfirma(r, LABS.seguridad.afirma)
  },
  diseno: {
    pre: r => { const n = nDosMedias({delta: 15, sd: 20}); return {tipo: 'om', ...om(r, n, [5, 12, n * 4]), solA: [n], clave: [], numeros: [n]}; },
    control: r => deBanco(r, LABS.diseno.casosControl, LABS.diseno.controles, 4, 'por'),
    replica: r => { const a = entre(r, 3, 8), c = entre(r, 5, 12); return {tipo: 'num', ok: a, tolAbs: 0, a: [a, c], solA: [a, c, a * c], numeros: [], data: {a, c}}; },
    tamano: r => { const d = entre(r, 8, 25), sd = entre(r, 10, 30), pot = elige(r, [80, 90]), n = nDosMedias({delta: d, sd, pot: pot / 100}), zb = fx(normInv(pot / 100), 2);
      return {tipo: 'num', ok: n, tolAbs: 1, a: [d, sd, pot], pistaA: [zb], solA: [n, zb, sd, d], numeros: [n], data: {d, sd, pot}}; },
    afirma: r => deAfirma(r, LABS.diseno.afirma)
  },
  estadistica: {
    pre: r => { const O = LABS.estadistica.preOp; return {tipo: 'om', ...deLista(r, O), clave: [O[0]]}; },
    prueba: r => deBanco(r, LABS.estadistica.casosPrueba, LABS.estadistica.pruebas, 4, 'por'),
    fwer: r => { const k = entre(r, 2, 12), v = redondea(fwer(k) * 100, 1); return {tipo: 'num', ok: v, tolAbs: 0.6, unidad: '%', a: [k], solA: [nfr(v), k], numeros: [v], data: {k}}; },
    bonf: r => { const k = entre(r, 2, 10), v = bonferroni(0.05, k); return {tipo: 'num', ok: v, tolRel: 0.02, a: [k], solA: [num2(redondea(v, 5)), k], numeros: [v], data: {k}}; },
    tcalc: r => {
      const m1 = entre(r, 90, 105), s1 = entre(r, 6, 15), n1 = entre(r, 4, 10), m2 = m1 + entre(r, 6, 25), s2 = entre(r, 6, 15), n2 = entre(r, 4, 10);
      const T = tDeResumen({m1, m2, s1, s2, n1, n2}), sp2 = ((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2) / (n1 + n2 - 2), v = redondea(Math.abs(T.t), 2);
      return {tipo: 'num', ok: v, tolRel: 0.03, a: [m1, s1, n1, m2, s2, n2], solA: [fx(v, 2), fx(sp2, 1), m2 - m1, n1, n2, T.df, num2(redondea(T.p, 4))], numeros: [v], data: {m1, s1, n1, m2, s2, n2}};
    },
    afirma: r => deAfirma(r, LABS.estadistica.afirma)
  },
  bases: {
    pre: r => { const D = LABS.bases.dbs; return {tipo: 'om', ...om(r, D.pdb, [D.pubchem, D.chembl, D.dbsnp]), clave: [D.pdb]}; },
    id: r => { const B = LABS.bases, x = elige(r, B.ids), otras = mezcla(Object.keys(B.dbs).filter(k => k !== x.k), r).slice(0, 3);
      return {tipo: 'om', ...om(r, B.dbs[x.k], otras.map(k => B.dbs[k])), a: [x.id], solA: [x.id, B.dbs[x.k], x.que], clave: [B.dbs[x.k]], tema: QUIM.includes(x.k) ? '2.3' : '2.2', data: {id: x.id}}; },
    donde: r => { const g = deBanco(r, LABS.bases.donde, LABS.bases.dbs, 4); return {...g, tema: QUIM.includes(g.data.k) ? '2.3' : '2.2'}; },
    primaria: r => { const x = elige(r, LABS.bases.primarias); return {tipo: 'vf', ok: x.v, a: [x.txt], solA: [x.txt, VF(x.v), x.por], clave: [], data: {i: LABS.bases.primarias.indexOf(x)}}; },
    cas: r => {
      const largo = entre(r, 2, 6), cuerpo = String(entre(r, 1, 9)) + Array.from({length: largo - 1}, () => entre(r, 0, 9)).join('') + '-' + String(entre(r, 0, 99)).padStart(2, '0');
      const c = casDigito(cuerpo), valido = r() < 0.5, d = valido ? c : (c + entre(r, 1, 9)) % 10, cas = cuerpo + '-' + d;
      const sumaP = suma(cuerpo.replace('-', '').split('').reverse().map((x, i) => +x * (i + 1)));
      return {tipo: 'vf', ok: valido, a: [cas], solA: [cas, VF(valido), sumaP, sumaP % 10, d], clave: [], data: {cas}};
    },
    afirma: r => deAfirma(r, LABS.bases.afirma)
  },
  biblio: {
    pre: r => { const O = LABS.biblio.preOp; return {tipo: 'om', ...deLista(r, O), clave: [O[0]]}; },
    h: r => {
      const n = entre(r, 6, 10), c = Array.from({length: n}, () => Math.floor(Math.exp(r() * Math.log(80)))), h = indiceH(c), ord = c.slice().sort((a, b) => b - a);
      return {tipo: 'num', ok: h, tolAbs: 0, a: [n, c.join(', ')], solA: [h, ord.join(', '), h + 1], numeros: [], data: {c}};
    },
    fi: r => { const Y = entre(r, 2024, 2026), c1 = entre(r, 200, 900), c2 = entre(r, 200, 900), i1 = entre(r, 60, 200), i2 = entre(r, 60, 200), v = redondea(factorImpacto({citas1: c1, citas2: c2, items1: i1, items2: i2}), 3);
      return {tipo: 'num', ok: v, tolRel: 0.01, a: [String(Y), c1, String(Y - 1), c2, String(Y - 2), i1, i2], solA: [fx(v, 3), c1, c2, i1, i2], numeros: [v], data: {Y}}; },
    cuartil: r => { const T = entre(r, 40, 300), p = entre(r, 1, T), q = 'Q' + cuartil(p, T), Q = ['Q1', 'Q2', 'Q3', 'Q4'].map(lit);
      return {tipo: 'om', ...om(r, Q[+q[1] - 1], Q.filter((x, i) => i !== +q[1] - 1)), a: [p, T], solA: [q, p, T, num2(redondea(p / T, 3))], clave: [q], data: {p, T}}; },
    errorRef: r => { const B = LABS.biblio, R = elige(r, B.refs), k = elige(r, Object.keys(B.errores)), txt = lit(refVancouver(R, k));
      return {tipo: 'om', ...om(r, B.errores[k], Object.keys(B.errores).filter(x => x !== k).map(x => B.errores[x])), a: [txt], solA: [txt, B.errores[k], lit(refVancouver(R, null))], clave: [B.errores[k]], data: {k, ref: B.refs.indexOf(R)}}; },
    afirma: r => deAfirma(r, LABS.biblio.afirma)
  },
  integridad: {
    pre: r => { const O = LABS.integridad.preOp; return {tipo: 'om', ...deLista(r, O), clave: [O[0]]}; },
    conducta: r => deBanco(r, LABS.integridad.casosConducta, LABS.integridad.conductas, 4, 'por'),
    meta: r => { const E = estudiosMeta(r), M = metaanalisis(E), v = redondea(M.fijo, 1), w = E.map(x => fx(1 / (x.se * x.se), 3));
      return {tipo: 'num', ok: v, tolAbs: 0.2, solA: [fx(v, 1), {j: w}, fx(M.seF, 2)], numeros: [v], data: {tabla: tablaMeta(E)}}; },
    heter: r => { let E, M, n = 0; do { E = estudiosMeta(r, entre(r, 3, 4)); M = metaanalisis(E); n++; } while (n < 400 && Math.abs(M.I2 - 0.5) < 0.08);
      const s = M.I2 > 0.5; return {tipo: 'vf', ok: s, solA: ['', VF(s), fx(M.Q, 2), M.df, pctTxt(M.I2)], clave: [], numeros: [], data: {tabla: tablaMeta(E)}}; },
    afirma: r => deAfirma(r, LABS.integridad.afirma)
  },
  proyecto: {
    pre: r => ({tipo: 'om', ...om(r, 45000, [50000, 36000, 62500]), clave: [], numeros: [45000]}),
    indirectos: r => { const P = {personal: entre(r, 60, 160) * 1000, fungible: entre(r, 10, 50) * 1000, equipos: entre(r, 0, 40) * 1000, viajes: entre(r, 2, 15) * 1000, subcontratacion: entre(r, 0, 30) * 1000}, B = presupuesto(P), base = B.directos - P.subcontratacion;
      return {tipo: 'num', ok: B.indirectos, tolAbs: 1, unidad: '€', a: [P.personal, P.fungible, P.equipos, P.viajes, P.subcontratacion], solA: [B.indirectos, base], numeros: [B.indirectos], data: {P}}; },
    regla: r => { const RG = LABS.proyecto.reglas, k = elige(r, ['total', 'sub', 'equipos', 'ok']), {P, B} = presupuestoCon(r, k);
      return {tipo: 'om', ...om(r, RG[k], Object.keys(RG).filter(x => x !== k).map(x => RG[x])), a: [P.personal, P.fungible, P.equipos, P.viajes, P.subcontratacion],
        solA: [RG[k], RG[k], B.directos, B.indirectos, B.total, pctTxt(P.equipos / B.directos), pctTxt(P.subcontratacion / B.directos)], clave: [RG[k]], data: {P, k}}; },
    panel: r => { const s = [entre(r, 1, 5), entre(r, 1, 5), entre(r, 1, 5)], E = evaluaPanel(s); return {tipo: 'vf', ok: E.pasa, a: s, solA: ['', VF(E.pasa), E.suma], clave: [], data: {s}}; },
    criterio: r => deBanco(r, LABS.proyecto.casosCriterio, LABS.proyecto.criterios, 3, 'por'),
    afirma: r => deAfirma(r, LABS.proyecto.afirma)
  },
  patente: {
    pre: r => { const O = LABS.patente.preOp; return {tipo: 'om', ...deLista(r, O), clave: [O[0]]}; },
    novedad: r => { const s = entre(r, 0, 11); let p = entre(r, 0, 10); if (p >= s) p++; const ok = novedad({divulga: p, solicita: s}), S = LABS.patente.sim;
      return {tipo: 'vf', ok, a: [mesTxt(s), mesTxt(p)], solA: ['', VF(ok), ok ? S.ok : S.mal], clave: [], data: {s, p}}; },
    plazo: r => { const P = entre(r, 0, 11), k = elige(r, ['prioridad', 'publicacion', 'pct', 'vigencia']), F = plazos(P), T = LABS.patente;
      const opc = ['prioridad', 'publicacion', 'pct', 'vigencia'].map(x => mesTxt(F[x])), buena = mesTxt(F[k]);
      return {tipo: 'om', ...om(r, buena, opc.filter(x => x.es !== buena.es)), a: [mesTxt(P), T.plazos[k]], solA: ['', buena, T.plazoPor[k]], clave: [buena], data: {P, k}}; },
    requisito: r => { const T = LABS.patente, x = elige(r, T.noPatentable); return {tipo: 'om', ...om(r, x.txt, mezcla(T.patentable, r).slice(0, 3)), solA: ['', x.txt, x.por], clave: [x.txt], data: {i: T.noPatentable.indexOf(x)}}; },
    etapa: r => { const E = LABS.patente.etapas, i = entre(r, 0, ETAPAS.length - 2), sig = ETAPAS[i + 1], otras = mezcla(ETAPAS.filter((x, j) => j !== i && j !== i + 1), r).slice(0, 3);
      return {tipo: 'om', ...om(r, E[sig], otras.map(k => E[k])), a: [E[ETAPAS[i]]], solA: ['', E[sig], {j: ETAPAS.map(k => E[k])}], clave: [E[sig]], data: {i}}; },
    afirma: r => deAfirma(r, LABS.patente.afirma)
  }
};

/* reto completo a partir de laboratorio, plantilla y semilla */
function nuevoReto(lab, pl, seed) {
  const s = seed >>> 0, g = GEN[lab][pl](prng(s), s);
  return {id: `${lab}.${pl}#${s}`, lab, pl, seed: s, pre: pl === 'pre', tema: g.tema || TEMA_PL[lab][pl], tipo: g.tipo, a: g.a || [], opc: g.opc, ok: g.ok,
    tolAbs: g.tolAbs, tolRel: g.tolRel, unidad: g.unidad || '', pares: g.pares, orden: g.orden, pistaA: g.pistaA || g.a || [], solA: g.solA || g.a || [],
    clave: g.clave || [], numeros: g.numeros || [], data: g.data || {}};
}
/* corrección: el código decide; devuelve si es correcta y la puntuación */
function corrige(reto, resp) { const p = puntuaItem(reto, resp); return {ok: p === 1, p}; }

/* siguiente plantilla dentro de un laboratorio: primero las que tocan repaso (Leitner), luego la caja más baja y la más antigua;
   nunca la misma dos veces seguidas (práctica intercalada). Devuelve también el motivo, para enseñarlo. */
function eligePlantilla(lab, cajas, ultima, ahora = Date.now()) {
  const pls = PLANTILLAS[lab], est = pls.map((pl, i) => { const c = cajas[lab + '.' + pl]; return {pl, i, nueva: !c, toca: tocaRepasar(c, ahora), caja: c ? c.caja : 0, ts: c ? c.ts : 0}; });
  const cand = est.filter(e => e.pl !== ultima || pls.length === 1);
  cand.sort((a, b) => (b.toca - a.toca) || (a.caja - b.caja) || (a.ts - b.ts) || (a.i - b.i));
  const e = cand[0]; return {pl: e.pl, motivo: e.nueva ? 'nueva' : e.toca ? 'toca_repaso' : 'menor_caja'};
}
/* repasos pendientes en todos los laboratorios (plantillas ya vistas a las que les toca según su caja) */
const pendientesRepaso = (cajas, ahora = Date.now()) => Object.keys(cajas).filter(k => tocaRepasar(cajas[k], ahora)).sort((a, b) => cajas[a].caja - cajas[b].caja || cajas[a].ts - cajas[b].ts);

/* pre/post por laboratorio: pre = reto de predicción; post = primeros 3 retos de práctica. Solo cuentan los laboratorios con los dos. */
function prePost(labs) {
  const pares = Object.keys(labs || {}).map(k => labs[k]).filter(l => l && l.pre && l.post && l.post.length).map(l => ({pre: l.pre.ok ? 1 : 0, post: media(l.post.slice(0, 3).map(x => x.ok ? 1 : 0))}));
  if (!pares.length) return {n: 0, pre: null, post: null, g: null};
  const pre = media(pares.map(x => x.pre)), post = media(pares.map(x => x.post));
  return {n: pares.length, pre: redondea(pre * 100, 0), post: redondea(post * 100, 0), g: gananciaNorm(pre * 100, post * 100, 100)};
}

/* ── registro exportado y panel del profesorado ── */
const ESQUEMA = 'umh3615-registro';
const DICCIONARIO = [
  ['esquema', 'texto', 'Siempre «umh3615-registro»'], ['version', 'entero', 'Versión del formato'], ['app', 'texto', 'Identificador de la app (umh3615)'],
  ['pid', 'texto', 'Seudónimo aleatorio creado en el navegador; no identifica a la persona'], ['dia', 'fecha', 'Día de la exportación (AAAA-MM-DD), sin hora'], ['idioma', 'texto', 'Idioma de la interfaz (es, en, pt)'],
  ['eventos[].t', 'entero', 'Segundos desde el primer evento registrado'], ['eventos[].v', 'texto', 'Tipo: respuesta, pista, tutor, explicacion, experimento, comunica'],
  ['eventos[].lab', 'texto', 'Laboratorio (seguridad, diseno, estadistica, bases, biblio, integridad, proyecto, patente)'], ['eventos[].pl', 'texto', 'Plantilla del reto (pre = predicción)'],
  ['eventos[].tema', 'texto', 'Tema de la guía (1.1, 2.1–2.4, 3.2, 3.5, 3.7, 3.8, 4.1, 5.1)'], ['eventos[].ok', 'lógico', 'Respuesta correcta (solo en «respuesta»)'], ['eventos[].pre', 'lógico', 'Es el reto de predicción (pre-test)'],
  ['eventos[].ms', 'entero', 'Milisegundos desde que se mostró el reto hasta la respuesta'], ['eventos[].pistas', 'entero', 'Pistas vistas antes de responder'],
  ['eventos[].conf', 'entero', 'Confianza declarada en la predicción (1 = poca, 3 = mucha)'], ['eventos[].conceptos', 'entero', 'Conceptos clave detectados en la explicación (no se exporta el texto salvo que la persona lo marque)'],
  ['eventos[].texto', 'texto', 'Solo si la persona lo autoriza: texto de su explicación'], ['eventos[].n', 'entero', 'En «comunica»: palabras del texto analizado'], ['resumen.pre', 'número', '% de acierto en las predicciones (laboratorios con pre y post)'],
  ['resumen.post', 'número', '% de acierto en los 3 primeros retos de práctica de esos laboratorios'], ['resumen.g', 'número', 'Ganancia normalizada de Hake: (post − pre) / (100 − pre)'],
  ['resumen.dominio', 'objeto', 'Probabilidad de dominio (BKT con olvido) por tema al exportar']
];
function validaRegistro(j) { return !!(j && j.esquema === ESQUEMA && Array.isArray(j.eventos) && typeof j.pid === 'string'); }
const pearson = (x, y) => { const n = x.length; if (n < 3) return null; const mx = media(x), my = media(y); let sxy = 0, sx = 0, sy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sx += (x[i] - mx) ** 2; sy += (y[i] - my) ** 2; } return sx && sy ? redondea(sxy / Math.sqrt(sx * sy), 2) : null; };
/* agrega los registros de varios estudiantes: dificultad (p) y discriminación (correlación ítem-resto) por plantilla, dominio por tema y propuestas */
function agrega(regs) {
  const ok = regs.filter(validaRegistro), por = {}, est = [];
  ok.forEach(j => { const resp = j.eventos.filter(e => e.v === 'respuesta'), m = {}; resp.forEach(e => { const k = e.lab + '.' + e.pl; (m[k] = m[k] || []).push(e.ok ? 1 : 0); }); est.push({m, todos: resp.map(e => e.ok ? 1 : 0)}); });
  const claves = [...new Set(est.flatMap(e => Object.keys(e.m)))].sort();
  claves.forEach(k => {
    const con = est.filter(e => e.m[k]), it = con.map(e => media(e.m[k])), resto = con.map(e => { const o = Object.keys(e.m).filter(x => x !== k).flatMap(x => e.m[x]); return o.length ? media(o) : null; });
    const v = it.map((x, i) => [x, resto[i]]).filter(x => x[1] !== null);
    por[k] = {n: con.length, intentos: con.reduce((s, e) => s + e.m[k].length, 0), p: con.length ? redondea(media(it), 2) : null, disc: pearson(v.map(x => x[0]), v.map(x => x[1]))};
  });
  const res = ok.map(j => j.resumen || {}), num = a => a.filter(x => typeof x === 'number');
  const dom = {}; ok.forEach(j => Object.entries((j.resumen || {}).dominio || {}).forEach(([t, p]) => (dom[t] = dom[t] || []).push(p)));
  const domM = {}; Object.keys(dom).sort().forEach(t => domM[t] = redondea(media(dom[t]), 2));
  const propuestas = [];
  Object.entries(por).forEach(([k, x]) => {
    if (x.n >= 3 && x.p !== null && x.p < 0.3) propuestas.push({tipo: 'dificil', k, v: x.p});
    if (x.n >= 5 && x.p !== null && x.p > 0.95) propuestas.push({tipo: 'facil', k, v: x.p});
    if (x.n >= 5 && x.disc !== null && x.disc < 0.1) propuestas.push({tipo: 'discrimina', k, v: x.disc});
  });
  Object.entries(domM).forEach(([t, p]) => { if (dom[t].length >= 3 && p < 0.4) propuestas.push({tipo: 'tema', k: t, v: p}); });
  const pre = num(res.map(x => x.pre)), post = num(res.map(x => x.post)), g = num(res.map(x => x.g));
  return {n: ok.length, descartados: regs.length - ok.length, pre: pre.length ? redondea(media(pre), 1) : null, post: post.length ? redondea(media(post), 1) : null,
    g: g.length ? redondea(media(g), 2) : null, nG: g.length, items: por, dominio: domM, propuestas};
}

/* ¿un labs.json cargado por el profesorado tiene la misma forma que el original? (mismas claves y textos en los tres idiomas) */
function validaLabs(nuevo, base = LABS) {
  const errores = [];
  const recorre = (a, b, ruta) => {
    if (errores.length > 20) return;
    if (b && typeof b === 'object' && !Array.isArray(b) && 'es' in b && typeof b.es === 'string') {
      ['es', 'en', 'pt'].forEach(l => { if (!a || typeof a[l] !== 'string' || !a[l].trim()) errores.push(ruta + '.' + l); });
      const hu = s => [...new Set(String(s).match(/\{\d+\}/g) || [])].sort().join();
      if (a && ['es', 'en', 'pt'].some(l => typeof a[l] === 'string' && a[l].trim() && hu(a[l]) !== hu(b.es))) errores.push(ruta + ' {n}'); return;
    }
    if (Array.isArray(b)) { if (!Array.isArray(a) || a.length !== b.length) { errores.push(ruta + '[]'); return; } b.forEach((x, i) => recorre(a[i], x, ruta + '[' + i + ']')); return; }
    if (b && typeof b === 'object') { if (!a || typeof a !== 'object') { errores.push(ruta); return; } Object.keys(b).forEach(k => recorre(a[k], b[k], ruta ? ruta + '.' + k : k)); return; }
    if (typeof a !== typeof b) errores.push(ruta);
  };
  recorre(nuevo, base, ''); return errores;
}

if (typeof module !== 'undefined') module.exports = {hashStr, mezcla, om, PLANTILLAS, TEMA_PL, GEN, nuevoReto, corrige, eligePlantilla, pendientesRepaso, prePost, ESQUEMA, DICCIONARIO, validaRegistro, agrega, validaLabs, pearson};
