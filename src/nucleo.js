/* ══ Núcleo de umh3615: lógica pura, sin DOM. Se prueba en Node (tests/retos_test.cjs) y contra SciPy (tests/contraste.py).
   Todo lo que la app afirma con números sale de aquí, no de la IA. El proyecto HidroPep y sus datos son FICTICIOS. ══ */

/* PRNG reproducible (mulberry32): misma semilla → mismos datos, mismos retos */
function prng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const redondea = (x, d = 2) => { const f = 10 ** d; return Math.round(x * f) / f; };

/* ── 1. Distribuciones: normal, t de Student y ji cuadrado (sin librerías; precisión ≈ 1e-12) ── */
const _LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
function lgamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
  x -= 1; let a = _LG[0]; const t = x + 7.5; for (let i = 1; i < 9; i++) a += _LG[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}
function gammp(a, x) {                                   // gamma incompleta regularizada inferior P(a, x)
  if (x <= 0) return 0;
  const g = Math.exp(-x + a * Math.log(x) - lgamma(a));
  if (x < a + 1) { let ap = a, sum = 1 / a, del = sum; for (let n = 0; n < 1000; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-16) break; } return sum * g; }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
  for (let i = 1; i < 1000; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-16) break; }
  return 1 - g * h;
}
const erf = x => x < 0 ? -gammp(0.5, x * x) : gammp(0.5, x * x);
const normCdf = z => 0.5 * (1 + erf(z / Math.SQRT2));
function normInv(p) {                                    // bisección sobre normCdf
  if (!(p > 0 && p < 1)) return p <= 0 ? -Infinity : Infinity;
  let lo = -12, hi = 12; for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (normCdf(m) < p) lo = m; else hi = m; } return (lo + hi) / 2;
}
function betacf(a, b, x) {
  const FP = 1e-300; let c = 1, d = 1 - (a + b) * x / (a + 1); if (Math.abs(d) < FP) d = FP; d = 1 / d; let h = d;
  for (let m = 1; m <= 500; m++) {
    const m2 = 2 * m; let aa = m * (b - m) * x / ((a - 1 + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; h *= d * c;
    aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + 1 + m2));
    d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-16) break;
  }
  return h;
}
function betai(x, a, b) {                                // beta incompleta regularizada I_x(a, b)
  if (x <= 0) return 0; if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
}
const tCdf = (t, df) => { const p = 0.5 * betai(df / (df + t * t), df / 2, 0.5); return t > 0 ? 1 - p : p; };
const pT2 = (t, df) => betai(df / (df + t * t), df / 2, 0.5);        // p-valor bilateral
function tInv(p, df) { let lo = -1e5, hi = 1e5; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; if (tCdf(m, df) < p) lo = m; else hi = m; } return (lo + hi) / 2; }
const tCrit = (df, nivel = 0.95) => tInv(1 - (1 - nivel) / 2, df);
const chi2Cdf = (x, df) => gammp(df / 2, x / 2);

/* ── 2. Estadística descriptiva (cuantiles como el tipo 7 de R, que es el valor por defecto de quantile()) ── */
const suma = a => a.reduce((x, y) => x + y, 0);
const media = a => a.length ? suma(a) / a.length : NaN;
const varianza = a => { const m = media(a); return a.length > 1 ? suma(a.map(x => (x - m) ** 2)) / (a.length - 1) : NaN; };
const dt = a => Math.sqrt(varianza(a));
function cuantil(a, p) { const b = a.slice().sort((x, y) => x - y), h = (b.length - 1) * p, i = Math.floor(h); return b[i] + (h - i) * ((i + 1 < b.length ? b[i + 1] : b[i]) - b[i]); }
const mediana = a => cuantil(a, 0.5);
function normal(r) { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); }

/* ══ DOMINIO DE LA ASIGNATURA ══ */
const Z95 = 1.959963984540054;
const pF = (f, d1, d2) => f <= 0 ? 1 : betai(d2 / (d2 + d1 * f), d2 / 2, d1 / 2);      // p-valor de la F (cola superior)

/* ── 3. Seguridad y bioseguridad ──
   Grupos de riesgo de agentes biológicos (RD 664/1997 y Directiva 2000/54/CE): el nivel de contención mínimo coincide con el grupo.
   Reactivos por clases de peligro; las incompatibilidades son reglas generales de almacenamiento, no una ficha de seguridad. */
const AGENTES = [
  {k: 'ecoli', g: 1}, {k: 'bsub', g: 1}, {k: 'scer', g: 1},
  {k: 'saur', g: 2}, {k: 'mrsa', g: 2}, {k: 'paer', g: 2}, {k: 'calb', g: 2}, {k: 'styp', g: 2},
  {k: 'mtub', g: 3}, {k: 'banth', g: 3}, {k: 'hiv', g: 3},
  {k: 'ebola', g: 4}, {k: 'variola', g: 4}
];
const nivelContencion = g => clamp(Math.round(g), 1, 4);
const REACTIVOS = [
  {k: 'hcl', c: ['acido']}, {k: 'hno3', c: ['acido', 'oxidante']}, {k: 'naoh', c: ['base']}, {k: 'etoh', c: ['inflamable']}, {k: 'acetona', c: ['inflamable']},
  {k: 'h2o2', c: ['oxidante']}, {k: 'lejia', c: ['oxidante', 'base', 'liberaGas']}, {k: 'azida', c: ['toxico', 'liberaGas']}, {k: 'nacl', c: []}
];
/* devuelve null si se pueden almacenar juntos o el motivo de la incompatibilidad */
function incompatibles(a, b) {
  const A = REACTIVOS.find(x => x.k === a), B = REACTIVOS.find(x => x.k === b); if (!A || !B || a === b) return null;
  const h = (X, c) => X.c.includes(c), par = (c1, c2) => (h(A, c1) && h(B, c2)) || (h(A, c2) && h(B, c1));
  if (par('acido', 'liberaGas')) return 'gas';
  if (par('oxidante', 'inflamable')) return 'fuego';
  if (par('acido', 'base')) return 'neutraliza';
  return null;
}
const PICTOS = ['GHS01', 'GHS02', 'GHS03', 'GHS04', 'GHS05', 'GHS06', 'GHS07', 'GHS08', 'GHS09'];

/* ── 4. Diseño experimental: tamaño de muestra para comparar dos medias (normal, bilateral, grupos iguales) ── */
function nDosMedias({delta, sd, alfa = 0.05, pot = 0.8}) {
  const za = normInv(1 - alfa / 2), zb = normInv(pot);
  return Math.ceil(2 * (za + zb) ** 2 * sd * sd / (delta * delta) - 1e-9);
}
/* potencia alcanzada con n por grupo */
const potencia = ({delta, sd, n, alfa = 0.05}) => normCdf(Math.abs(delta) / (sd * Math.sqrt(2 / n)) - normInv(1 - alfa / 2));
/* la unidad experimental es la que se asigna al tratamiento: las medidas repetidas dentro de ella no suman n */
const nEfectivo = ({animales, medidasPorAnimal}) => ({n: animales, medidas: animales * medidasPorAnimal});

/* ── 5. Análisis estadístico: viabilidad celular (% del control) en tres grupos ── */
const GRUPOS = ['ctrl', 'gel', 'pep'];
function viabilidad(seed, {n = 6, sd = 12, efGel = 0, efPep = 15, base = 100}) {
  const r = prng(seed), m = {ctrl: base, gel: base + efGel, pep: base + efPep};
  return Object.fromEntries(GRUPOS.map(g => [g, Array.from({length: n}, () => redondea(m[g] + sd * normal(r), 1))]));
}
/* t de Student para dos muestras independientes con varianza combinada */
function tStudent(x, y) {
  const n1 = x.length, n2 = y.length, df = n1 + n2 - 2, sp2 = ((n1 - 1) * varianza(x) + (n2 - 1) * varianza(y)) / df;
  const t = (media(x) - media(y)) / Math.sqrt(sp2 * (1 / n1 + 1 / n2));
  return {t, df, p: pT2(t, df), dif: media(x) - media(y)};
}
const tDeResumen = ({m1, m2, s1, s2, n1, n2}) => { const df = n1 + n2 - 2, sp2 = ((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2) / df; const t = (m1 - m2) / Math.sqrt(sp2 * (1 / n1 + 1 / n2)); return {t, df, p: pT2(t, df)}; };
/* ANOVA de un factor */
function anova1(grupos) {
  const G = grupos.filter(g => g.length), todos = G.flat(), mg = media(todos), k = G.length, N = todos.length;
  const ssb = suma(G.map(g => g.length * (media(g) - mg) ** 2)), ssw = suma(G.map(g => suma(g.map(x => (x - media(g)) ** 2))));
  const d1 = k - 1, d2 = N - k, F = (ssb / d1) / (ssw / d2);
  return {F, d1, d2, p: pF(F, d1, d2), eta2: ssb / (ssb + ssw)};
}
const fwer = (k, alfa = 0.05) => 1 - (1 - alfa) ** k;                     // probabilidad de al menos un falso positivo con k pruebas independientes
const bonferroni = (alfa, k) => alfa / k;

/* ── 6. Bases de datos: reconocimiento de identificadores por su formato ── */
const ID_RE = [
  ['go', /^GO:\d{7}$/], ['chembl', /^CHEMBL\d+$/i], ['pubchem', /^CID[:\s]?\d+$/i], ['dbsnp', /^rs\d+$/], ['ensembl', /^ENS[A-Z]*[GTP]\d{11}(\.\d+)?$/],
  ['refseq', /^[NX][MRP]_\d+(\.\d+)?$/], ['doi', /^10\.\d{4,9}\/\S+$/], ['pmid', /^PMID:?\s?\d{1,8}$/i], ['cas', /^\d{2,7}-\d{2}-\d$/],
  ['uniprot', /^([OPQ][0-9][A-Z0-9]{3}[0-9]|[A-NR-Z][0-9]([A-Z][A-Z0-9]{2}[0-9]){1,2})(-\d+)?$/], ['pdb', /^[1-9][A-Za-z0-9]{3}$/]
];
function detectaBase(id) { const s = String(id || '').trim(); const h = ID_RE.find(([, re]) => re.test(s)); return h ? h[0] : null; }
/* dígito de control del número CAS: suma de los dígitos (de derecha a izquierda, sin el de control) por su posición, módulo 10 */
function casValido(cas) {
  const m = /^(\d{2,7})-(\d{2})-(\d)$/.exec(String(cas).trim()); if (!m) return false;
  const d = (m[1] + m[2]).split('').reverse().map(Number); return suma(d.map((x, i) => x * (i + 1))) % 10 === +m[3];
}
const casDigito = cuerpo => { const d = cuerpo.replace('-', '').split('').reverse().map(Number); return suma(d.map((x, i) => x * (i + 1))) % 10; };

/* ── 7. Bibliometría ── */
function indiceH(citas) { const c = citas.slice().sort((a, b) => b - a); let h = 0; while (h < c.length && c[h] >= h + 1) h++; return h; }
/* factor de impacto del año N: citas recibidas en N por lo publicado en N−1 y N−2, dividido por los ítems citables de N−1 y N−2 */
const factorImpacto = ({citas1, citas2, items1, items2}) => (citas1 + citas2) / (items1 + items2);
/* cuartil por posición en la categoría (1 = la mejor): Q1 si posición/total ≤ 0,25, etc. */
const cuartil = (pos, total) => Math.min(4, Math.max(1, Math.ceil(pos / total * 4 - 1e-12)));

/* ── 8. Integridad y lectura crítica ── */
/* p-hacking: sin efecto real, se miden m desenlaces (correlación 0) y se mira cada «paso» de n; vale cualquier p < alfa */
function phacking(seed, {m = 1, miradas = 1, n = 20, sims = 1000, alfa = 0.05}) {
  const r = prng(seed); let fp = 0;
  for (let s = 0; s < sims; s++) {
    let hit = false;
    for (let j = 0; j < m && !hit; j++) {
      const x = [], y = [];
      for (let k = 1; k <= miradas && !hit; k++) {
        while (x.length < n * k) { x.push(normal(r)); y.push(normal(r)); }
        if (tStudent(x, y).p < alfa) hit = true;
      }
    }
    if (hit) fp++;
  }
  return fp / sims;
}
/* metaanálisis por inversa de la varianza: efecto fijo y aleatorio (DerSimonian-Laird) */
function metaanalisis(estudios) {           // [{e, se}]
  const w = estudios.map(s => 1 / (s.se * s.se)), W = suma(w), fijo = suma(estudios.map((s, i) => w[i] * s.e)) / W;
  const Q = suma(estudios.map((s, i) => w[i] * (s.e - fijo) ** 2)), df = estudios.length - 1, C = W - suma(w.map(x => x * x)) / W;
  const tau2 = Math.max(0, (Q - df) / C), wr = estudios.map(s => 1 / (s.se * s.se + tau2)), Wr = suma(wr);
  const aleat = suma(estudios.map((s, i) => wr[i] * s.e)) / Wr;
  return {fijo, seF: 1 / Math.sqrt(W), aleat, seA: 1 / Math.sqrt(Wr), Q, df, tau2, I2: Q > df ? (Q - df) / Q : 0, pQ: 1 - chi2Cdf(Q, df)};
}
/* western blot sintético: 6 carriles; dos son la misma imagen (duplicación) */
function western(seed) {
  const r = prng(seed), carril = () => Array.from({length: 4}, () => ({y: redondea(0.15 + r() * 0.7, 2), w: redondea(0.35 + r() * 0.6, 2), h: redondea(0.04 + r() * 0.05, 3)}));
  const L = Array.from({length: 6}, carril), a = Math.floor(r() * 6); let b = Math.floor(r() * 5); if (b >= a) b++;
  L[b] = L[a].map(x => ({...x}));
  return {carriles: L, dup: [Math.min(a, b), Math.max(a, b)]};
}

/* ── 9. Proyecto y financiación: convocatoria SIMULADA ──
   Los costes indirectos son el 25 % de los directos subvencionables sin la subcontratación (tarifa plana de Horizonte Europa).
   Los topes (total, subcontratación y equipos) son reglas de la convocatoria simulada, no de una convocatoria real. */
const CONV = {indirectos: 0.25, maxTotal: 250000, maxSub: 0.2, maxEquipos: 0.3, umbral: 3, umbralTotal: 10};
function presupuesto({personal = 0, fungible = 0, equipos = 0, viajes = 0, subcontratacion = 0, otros = 0}) {
  const directos = personal + fungible + equipos + viajes + subcontratacion + otros, indirectos = CONV.indirectos * (directos - subcontratacion), total = directos + indirectos;
  const fallos = [];
  if (total > CONV.maxTotal) fallos.push('total');
  if (directos && subcontratacion / directos > CONV.maxSub) fallos.push('sub');
  if (directos && equipos / directos > CONV.maxEquipos) fallos.push('equipos');
  return {directos, indirectos, total, fallos};
}
/* evaluación del panel: tres criterios de 0 a 5 (excelencia, impacto, ejecución); cada uno ≥ 3 y la suma ≥ 10 */
function evaluaPanel([ex, im, ej]) { const s = ex + im + ej; return {suma: s, pasa: ex >= CONV.umbral && im >= CONV.umbral && ej >= CONV.umbral && s >= CONV.umbralTotal}; }

/* ── 10. Patente: novedad y plazos desde la fecha de prioridad (meses) ──
   Europa: novedad absoluta, sin periodo de gracia general. Plazo de prioridad del Convenio de París: 12 meses. Publicación: 18 meses.
   Fase nacional del PCT: 30 meses (31 en la Oficina Europea de Patentes). Vigencia: 20 años desde la presentación. */
function novedad({divulga, solicita}) { return divulga === null || divulga === undefined || divulga >= solicita; }
const PLAZOS = {prioridad: 12, publicacion: 18, pct: 30, epo: 31, vigencia: 240};
function plazos(prioridad) { return Object.fromEntries(Object.entries(PLAZOS).map(([k, v]) => [k, prioridad + v])); }
/* etapas de una spin-off universitaria, en su orden habitual */
const ETAPAS = ['resultado', 'comunica', 'protege', 'valida', 'plan', 'constituye', 'financia'];


/* ── 11. Comunica: legibilidad aproximada ──
   Español: Fernández-Huerta (206,84 − 0,60·sílabas por 100 palabras − 1,02·frases por 100 palabras).
   Inglés: Flesch (206,835 − 1,015·palabras/frase − 84,6·sílabas/palabra). Portugués: adaptación de Martins et al. (248,835 − 1,015·palabras/frase − 84,6·sílabas/palabra).
   Las sílabas se cuentan con una heurística de grupos vocálicos: el índice es orientativo. */
function silabas(p, lang = 'es') {
  const w = String(p).toLowerCase().normalize('NFC').replace(/[^a-záéíóúüàâãêõôçñ]/g, '');
  if (!w) return 0;
  if (lang === 'en') { const v = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '').match(/[aeiouy]{1,2}/g); return Math.max(1, v ? v.length : 1); }
  const fuerte = 'aeoáéóíúàâãêõô', g = w.match(/[aeiouáéíóúüàâãêõô]+/g) || [];
  let n = 0; for (const x of g) { n++; for (let i = 1; i < x.length; i++) if (fuerte.includes(x[i]) && fuerte.includes(x[i - 1])) n++; }
  return Math.max(1, n);
}
function legibilidad(texto, lang = 'es') {
  const t = String(texto || ''), pal = t.match(/[\p{L}\p{N}]+/gu) || [], fr = Math.max(1, (t.match(/[.!?…]+(\s|$)/g) || []).length), sil = suma(pal.map(x => silabas(x, lang))), P = pal.length;
  if (!P) return {palabras: 0, frases: 0, silabas: 0, ppf: 0, indice: null};
  const ppf = P / fr, spp = sil / P, indice = lang === 'en' ? 206.835 - 1.015 * ppf - 84.6 * spp : lang === 'pt' ? 248.835 - 1.015 * ppf - 84.6 * spp : 206.84 - 0.60 * spp * 100 - 1.02 * fr / P * 100;
  return {palabras: P, frases: fr, silabas: sil, ppf, indice: clamp(indice, 0, 100)};
}
/* franja orientativa: 0 muy difícil … 4 muy fácil */
const franjaLeg = x => x === null ? null : x < 30 ? 0 : x < 50 ? 1 : x < 60 ? 2 : x < 80 ? 3 : 4;

/* ── 14. Puntuación de los retos ──
   V/F: +1 acierto, −1 error, 0 sin responder. Opción múltiple con n opciones: +1, −1/(n−1), 0 (como los exámenes de opción múltiple con penalización).
   Emparejar: +1 / 0. «num» (respuesta numérica con tolerancia): +1 / 0. «pos»: +1 / 0. */
const nOpc = item => Array.isArray(item.opc) ? item.opc.length : item.opc && item.opc.es ? item.opc.es.length : 0;
function numOk(item, resp) {
  const v = typeof resp === 'number' ? resp : parseFloat(String(resp).replace(',', '.'));
  if (!isFinite(v)) return false;
  const tol = item.tolAbs !== undefined ? item.tolAbs : Math.abs(item.ok) * (item.tolRel !== undefined ? item.tolRel : 0.05);
  return Math.abs(v - item.ok) <= tol + 1e-9;
}
function puntuaItem(item, resp) {
  if (resp === null || resp === undefined || resp === '') return 0;
  if (item.tipo === 'vf') return resp === item.ok ? 1 : -1;
  if (item.tipo === 'om') return resp === item.ok ? 1 : -1 / (nOpc(item) - 1);
  if (item.tipo === 'emp') { const tot = item.pares.length, bien = item.pares.filter((p, i) => resp[i] === i).length; return bien === tot ? 1 : 0; }
  if (item.tipo === 'comp' || item.tipo === 'pos') return resp === item.ok ? 1 : 0;
  if (item.tipo === 'num') return numOk(item, resp) ? 1 : 0;
  return 0;
}
const esCorrecta = (item, resp) => puntuaItem(item, resp) === 1;

/* ── 15. Modelo de dominio por tema: BKT simplificado con olvido ──
   p = probabilidad de dominio. Acierto/fallo actualizan con deslizamiento (S) y adivinanza (G) del tipo de ítem; luego aprendizaje (T).
   Olvido: con el paso de los días p decae hacia el valor inicial (semivida de 14 días). */
const BKT = {p0: 0.2, T: 0.15, S: 0.1, semivida: 14};
const adivina = item => item.tipo === 'vf' ? 0.5 : item.tipo === 'om' ? 1 / nOpc(item) : item.tipo === 'pos' ? 1 / 8 : item.tipo === 'num' ? 0.02 : 0.1;
function bkt(p, ok, G) {
  const S = BKT.S, post = ok ? p * (1 - S) / (p * (1 - S) + (1 - p) * G) : p * S / (p * S + (1 - p) * (1 - G));
  return clamp(post + (1 - post) * BKT.T, 0.01, 0.99);
}
function conOlvido(p, dias) { if (!(dias > 0)) return p; const f = 0.5 ** (dias / BKT.semivida); return BKT.p0 + (p - BKT.p0) * f; }
/* dominio actual de cada tema a partir del historial de respuestas [{tema, ok, G, ts}] (ordenado por ts) */
function dominios(hist, temas, ahora = Date.now()) {
  const d = {}; temas.forEach(t => d[t] = {p: BKT.p0, n: 0, ultimo: 0});
  for (const h of hist) { const x = d[h.tema]; if (!x) continue; if (x.ultimo) x.p = conOlvido(x.p, (h.ts - x.ultimo) / 864e5); x.p = bkt(x.p, h.ok, h.G); x.n++; x.ultimo = h.ts; }
  for (const k in d) if (d[k].ultimo) d[k].p = conOlvido(d[k].p, (ahora - d[k].ultimo) / 864e5);
  return d;
}
/* siguiente misión: la del tema con menos dominio entre las no completadas; si todas están hechas, la de dominio más bajo (repaso espaciado).
   Devuelve el motivo para enseñárselo al estudiante. */
function siguienteMision(misiones, dom, hechas) {
  const pend = misiones.filter(m => !hechas.includes(m.id)), base = pend.length ? pend : misiones;
  const conP = base.map(m => ({m, p: Math.min(...m.temas.map(t => dom[t] ? dom[t].p : BKT.p0))})).sort((a, b) => a.p - b.p || misiones.indexOf(a.m) - misiones.indexOf(b.m));
  if (!conP.length) return null;
  return {id: conP[0].m.id, p: conP[0].p, motivo: pend.length ? 'pendiente_menor_dominio' : 'repaso_menor_dominio'};
}
/* reparto Leitner para el entrenador: caja 1..5, intervalos en días */
const LEITNER = [0, 1, 2, 4, 8, 16];
function cajaNueva(caja, ok) { return ok ? Math.min(5, (caja || 1) + 1) : 1; }
function tocaRepasar(c, ahora = Date.now()) { return !c || (ahora - c.ts) / 864e5 >= LEITNER[c.caja]; }

/* ── 16. Tutor: filtro de chivatazos. Se eliminan las frases que contengan la respuesta (término o cifra) ── */
const _n = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function filtraChivatazo(texto, prohibidos = [], numeros = []) {
  const frases = String(texto || '').split(/(?<=[.!?¿¡\n])\s+/);
  let quitadas = 0;
  const ok = frases.filter(f => {
    const nf = _n(f);
    const malT = prohibidos.some(p => p && _n(p).length > 2 && nf.includes(_n(p)));
    const malN = numeros.some(x => { const v = Number(x); if (!isFinite(v) || v === 0) return false; return (f.match(/\d+(?:[.,]\d+)?/g) || []).some(m => Math.abs(parseFloat(m.replace(',', '.')) - v) / Math.abs(v) < 0.02); });
    const malO = /\b(opci[oó]n|option|op[cç][aã]o)\s*[a-e1-5]\b|\b(la|the|a)\s+respuesta\s+(correcta\s+)?es\b|\bthe\s+(correct\s+)?answer\s+is\b|\ba\s+resposta\s+(correta\s+)?[eé]\b/i.test(f);
    if (malT || malN || malO) { quitadas++; return false; } return true;
  });
  return {texto: ok.join(' ').trim(), quitadas};
}

/* ── 17. Ganancia de aprendizaje normalizada (Hake): g = (post − pre) / (máx − pre) ── */
function gananciaNorm(pre, post, max) { if (max - pre <= 0) return null; return redondea((post - pre) / (max - pre), 2); }

if (typeof module !== 'undefined') module.exports = {prng, clamp, redondea, lgamma, normCdf, normInv, tCdf, tInv, chi2Cdf, pT2, pF, suma, media, varianza, dt, cuantil, mediana, normal, Z95, AGENTES, nivelContencion, REACTIVOS, incompatibles, PICTOS, nDosMedias, potencia, nEfectivo, GRUPOS, viabilidad, tStudent, tDeResumen, anova1, fwer, bonferroni, ID_RE, detectaBase, casValido, casDigito, indiceH, factorImpacto, cuartil, phacking, metaanalisis, western, CONV, presupuesto, evaluaPanel, novedad, PLAZOS, plazos, ETAPAS, silabas, legibilidad, franjaLeg, nOpc, numOk, puntuaItem, esCorrecta, BKT, adivina, bkt, conOlvido, dominios, siguienteMision, LEITNER, cajaNueva, tocaRepasar, filtraChivatazo, gananciaNorm};
