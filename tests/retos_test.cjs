/* Pruebas de los retos, del contenido y del panel:  node tests/retos_test.cjs */
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = ['curriculum.js', 'labs.js', 'nucleo.js', 'retos.js'].map(f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8').replace(/^if \(typeof module.*$/m, '')).join('\n;\n');
const ctx = vm.createContext({Math, Number, String, JSON, Object, Array, Set, Date, isFinite, Infinity, NaN, parseFloat, Error, console});
vm.runInContext(src + '\n;globalThis.X = {LABS, MISIONES, TEMAS, TEMAS_COMUNICA, RA, CURSO, REFS, PLANTILLAS, TEMA_PL, nuevoReto, corrige, validaLabs, agrega, prePost, ESQUEMA, nDosMedias, potencia, fwer, indiceH, cuartil, factorImpacto, casValido, detectaBase, incompatibles, REACTIVOS, AGENTES, presupuesto, evaluaPanel, novedad, plazos, metaanalisis, phacking, western, anova1, tStudent, viabilidad, eligePlantilla};', ctx);
const X = ctx.X; let fallos = 0; const ok = (c, m) => { if (!c) fallos++; console.log(c ? '✓' : '✕', m); };
const rt = (x, l) => x === null || x === undefined ? '' : typeof x === 'number' ? String(x) : typeof x === 'string' ? x : Array.isArray(x) ? x.map(y => rt(y, l)).join(' · ') : x.j ? x.j.map(y => rt(y, l)).join('; ') : x.t ? fill(x.t[l], x.a, l) : x[l] !== undefined ? x[l] : JSON.stringify(x);
const fill = (s, a, l) => String(s).replace(/\{(\d+)\}/g, (m, i) => a && a[+i] !== undefined ? rt(a[+i], l) : m);
const labs = Object.keys(X.PLANTILLAS), temas = new Set(X.TEMAS.map(t => t.id)), P = [], N = 300; let total = 0;
ok(labs.length === 8 && labs.every(l => X.MISIONES.some(m => m.id === l)), 'ocho laboratorios, uno por misión');
for (const lab of labs) {
  ok(JSON.stringify(Object.keys(X.LABS[lab].retos).sort()) === JSON.stringify(['pre', ...X.PLANTILLAS[lab]].sort()), lab + ': cada plantilla tiene textos y viceversa');
  for (const pl of ['pre', ...X.PLANTILLAS[lab]]) for (let s = 1; s <= N; s++) {
    total++; const r = X.nuevoReto(lab, pl, s * 7919), T = X.LABS[lab].retos[pl], q = m => P.push(`${lab}.${pl}#${s} ${m}`);
    if (JSON.stringify(r) !== JSON.stringify(X.nuevoReto(lab, pl, s * 7919))) q('no determinista');
    if ([...r.a, ...r.solA, ...r.pistaA].some(v => v === null || v === undefined || (typeof v === 'number' && !isFinite(v)))) q('dato vacío');
    if (!temas.has(r.tema) || !X.MISIONES.find(m => m.id === lab).temas.includes(r.tema)) q('tema ' + r.tema);
    for (const l of ['es', 'en', 'pt']) for (const tx of [fill(T.enun[l], r.a, l), fill(T.sol[l], r.solA, l), ...T.pistas.map(p => fill(p[l], r.pistaA, l)), ...(r.opc || []).map(o => rt(o, l))]) if (!tx || /\{\d\}|undefined|NaN|\[object/.test(tx)) q(l + ' hueco: ' + tx);
    if (r.tipo === 'om') { if (new Set(r.opc.map(o => rt(o, 'es'))).size !== r.opc.length) q('opciones repetidas'); if (r.opc.length < 3) q('pocas opciones'); if (!X.corrige(r, r.ok).ok) q('correcta no pasa'); r.opc.forEach((_o, i) => { if (i !== r.ok && X.corrige(r, i).ok) q('mala pasa'); }); }
    else if (r.tipo === 'vf') { if (!X.corrige(r, r.ok).ok || X.corrige(r, !r.ok).ok) q('vf'); }
    else if (!isFinite(r.ok) || !X.corrige(r, String(r.ok).replace('.', ',')).ok || X.corrige(r, r.ok * 1.2 + 3).ok) q('num ' + r.ok);
  }
}
ok(!P.length, `${total} retos generados: deterministas, sin huecos en 3 idiomas, la correcta pasa y las demás no`); P.slice(0, 12).forEach(x => console.log('   ', x));
const pos = [0, 0, 0, 0]; for (let s = 1; s < 800; s++) pos[X.nuevoReto('diseno', 'control', s * 31).ok]++; ok(Math.min(...pos) > 140, 'la correcta se reparte entre las cuatro posiciones: ' + pos);
for (const lab of labs) { const vf = []; for (let s = 1; s < 400; s++) for (const pl of X.PLANTILLAS[lab]) { const r = X.nuevoReto(lab, pl, s * 13); if (r.tipo === 'vf') vf.push(r.ok); } if (vf.length) ok(vf.filter(Boolean).length / vf.length > 0.25 && vf.filter(Boolean).length / vf.length < 0.75, lab + ': verdadero y falso equilibrados (' + Math.round(vf.filter(Boolean).length / vf.length * 100) + ' % verdaderos)'); }
/* predicciones frente al cálculo */
ok(X.nDosMedias({delta: 15, sd: 20}) === 28 && Math.abs(X.potencia({delta: 15, sd: 20, n: 28}) - 0.8) < 0.01, 'diseño: 28 ratones por grupo dan una potencia del 80 %');
ok(Math.abs(X.fwer(3) - 0.1426) < 0.0005 && Math.abs(X.fwer(10) - 0.4013) < 0.0005, 'estadística e integridad: 14 % con tres pruebas y 40 % con diez');
ok(X.indiceH([500, 500]) === 2 && X.indiceH(Array(20).fill(25)) === 20 && X.indiceH([10, 8, 5, 4, 3]) === 4 && X.indiceH([]) === 0, 'índice h');
ok(X.cuartil(25, 100) === 1 && X.cuartil(26, 100) === 2 && X.cuartil(75, 100) === 3 && X.cuartil(100, 100) === 4 && X.cuartil(1, 40) === 1, 'cuartiles en sus límites');
ok(['50-78-2', '64-17-5', '7647-14-5', '7732-18-5'].every(X.casValido) && !X.casValido('50-78-3'), 'dígito de control de los números CAS');
ok(X.LABS.bases.ids.every(x => X.detectaBase(x.id) === x.k), 'todos los identificadores de ejemplo se reconocen en su base');
ok(X.incompatibles('hcl', 'lejia') === 'gas' && X.incompatibles('azida', 'hno3') === 'gas' && X.incompatibles('etoh', 'h2o2') === 'fuego' && X.incompatibles('hcl', 'naoh') === 'neutraliza' && X.incompatibles('etoh', 'acetona') === null, 'incompatibilidades de almacenamiento');
ok(X.AGENTES.find(a => a.k === 'mrsa').g === 2 && X.AGENTES.every(a => X.LABS.seguridad.agentes[a.k]) && X.REACTIVOS.every(a => X.LABS.seguridad.reactivos[a.k]), 'agentes y reactivos con texto; SARM en el grupo 2');
const B = X.presupuesto({personal: 120000, fungible: 40000, equipos: 20000, viajes: 0, subcontratacion: 20000}); ok(B.directos === 200000 && B.indirectos === 45000, 'proyecto: la predicción da 45 000 € de indirectos');
ok(!X.evaluaPanel([5, 5, 2]).pasa && X.evaluaPanel([3, 4, 3]).pasa && !X.evaluaPanel([3, 3, 3]).pasa, 'panel: umbral de 3 por criterio y 10 en total');
ok(!X.novedad({divulga: 4, solicita: 8}) && X.novedad({divulga: 9, solicita: 8}) && X.novedad({divulga: null, solicita: 8}), 'patente: el póster anterior a la solicitud destruye la novedad');
ok(JSON.stringify(X.plazos(0)) === JSON.stringify({prioridad: 12, publicacion: 18, pct: 30, epo: 31, vigencia: 240}), 'plazos desde la prioridad');
const M = X.metaanalisis([{e: 10, se: 2}, {e: 10, se: 3}]); ok(Math.abs(M.fijo - 10) < 1e-9 && M.I2 === 0 && M.tau2 === 0, 'metaanálisis: estudios iguales dan I² = 0');
const ph1 = X.phacking(5, {m: 1, sims: 4000}), ph5 = X.phacking(5, {m: 5, sims: 4000}); ok(Math.abs(ph1 - 0.05) < 0.015 && Math.abs(ph5 - X.fwer(5)) < 0.03, `p-hacking: ${ph1} con un desenlace y ${ph5} con cinco (teórico ${X.fwer(5).toFixed(3)})`);
let wbMal = 0; for (let s = 1; s < 300; s++) { const W = X.western(s); const [a, b] = W.dup; if (JSON.stringify(W.carriles[a]) !== JSON.stringify(W.carriles[b]) || W.carriles.filter((c, i) => JSON.stringify(c) === JSON.stringify(W.carriles[a])).length !== 2) wbMal++; } ok(!wbMal, 'western blot: exactamente dos carriles idénticos');
let fpA = 0; for (let s = 1; s <= 600; s++) { const v = X.viabilidad(s, {efPep: 0}); if (X.anova1([v.ctrl, v.gel, v.pep]).p < 0.05) fpA++; } ok(Math.abs(fpA / 600 - 0.05) < 0.025, 'ANOVA sin efecto: ' + (fpA / 6).toFixed(1) + ' % de falsos positivos');
/* panel */
ok(X.validaLabs(JSON.parse(JSON.stringify(X.LABS))).length === 0, 'labs.json original válido'); const roto = JSON.parse(JSON.stringify(X.LABS)); roto.diseno.retos.replica.enun.en = 'x'; ok(X.validaLabs(roto).length > 0, 'labs.json sin huecos se rechaza');
const reg = {esquema: X.ESQUEMA, pid: 'a', eventos: [{v: 'respuesta', lab: 'diseno', pl: 'pre', ok: true}], resumen: {pre: 50, post: 80, g: 0.6, dominio: {'2.1': 0.5}}}; const A = X.agrega([reg, reg, {x: 1}]); ok(A.n === 2 && A.descartados === 1 && A.post === 80, 'agregación de registros');
ok(X.RA.length === 10 && X.RA.every(r => r.literal) && X.TEMAS.length === 17 && X.TEMAS.every(t => X.MISIONES.some(m => m.temas.includes(t.id)) || X.TEMAS_COMUNICA.includes(t.id)), '10 objetivos literales y los 17 temas de la guía, con laboratorio o en «Comunica»');
console.log(fallos ? fallos + ' FALLOS' : 'Todo correcto'); process.exit(fallos ? 1 : 0);
