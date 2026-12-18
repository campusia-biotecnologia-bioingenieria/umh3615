"""Contraste del núcleo de umh3615 con SciPy:  python3 tests/contraste.py"""
import json, subprocess, pathlib, numpy as np
from scipy import stats
R = pathlib.Path(__file__).resolve().parent.parent
js = """const N=require('%s/src/nucleo.js');const o=[];
for(let s=1;s<=40;s++){const v=N.viabilidad(s,{n:3+s%%10,sd:5+s%%17,efPep:s%%25});const a=N.anova1([v.ctrl,v.gel,v.pep]);const t=N.tStudent(v.ctrl,v.pep);o.push({v,a,t});}
const M=[];for(let s=1;s<=30;s++){const E=Array.from({length:3+s%%4},(_,i)=>({e:((s*7+i*13)%%23)+2,se:1+((s*3+i*5)%%40)/10}));M.push({E,m:N.metaanalisis(E)});}
const P=[0.8,0.9,0.95].flatMap(p=>[[5,10],[15,20],[8,30]].map(([d,sd])=>({p,d,sd,n:N.nDosMedias({delta:d,sd,pot:p})})));
console.log(JSON.stringify({o,M,P}));""" % R
d = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)
mal = 0
for x in d['o']:
    v = x['v']; F, p = stats.f_oneway(v['ctrl'], v['gel'], v['pep']); t = stats.ttest_ind(v['ctrl'], v['pep'])
    if abs(F - x['a']['F']) > 1e-8 * max(1, F) or abs(p - x['a']['p']) > 1e-8 or abs(t.statistic - x['t']['t']) > 1e-8 or abs(t.pvalue - x['t']['p']) > 1e-8: mal += 1
print('✓' if not mal else '✕', 'ANOVA y t de Student frente a SciPy en 40 conjuntos de datos', mal or '')
mal = 0
for x in d['M']:
    e = np.array([s['e'] for s in x['E']], float); v = np.array([s['se'] for s in x['E']], float) ** 2; w = 1 / v; f = (w * e).sum() / w.sum(); Q = (w * (e - f) ** 2).sum(); df = len(e) - 1
    tau2 = max(0, (Q - df) / (w.sum() - (w ** 2).sum() / w.sum())); wr = 1 / (v + tau2); a = (wr * e).sum() / wr.sum(); I2 = max(0, (Q - df) / Q) if Q > 0 else 0
    m = x['m']
    if max(abs(f - m['fijo']), abs(a - m['aleat']), abs(Q - m['Q']), abs(tau2 - m['tau2']), abs(I2 - m['I2']), abs(stats.chi2.sf(Q, df) - m['pQ'])) > 1e-9: mal += 1
print('✓' if not mal else '✕', 'metaanálisis (fijo, DerSimonian-Laird, Q, I², p de Q) en 30 casos', mal or '')
mal = 0
for x in d['P']:
    z = stats.norm.ppf(0.975) + stats.norm.ppf(x['p']); n = int(np.ceil(2 * z * z * x['sd'] ** 2 / x['d'] ** 2 - 1e-9))
    if n != x['n']: mal += 1
print('✓' if not mal else '✕', 'tamaño de muestra para dos medias en 9 combinaciones', mal or '')
