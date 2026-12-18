"""Prueba de la interfaz de umh3615 con Chromium e IA simulada:
AXE=/ruta/axe.min.js python3 tests/smoke_test.py [carpeta_capturas]"""
import asyncio, os, pathlib, sys, zipfile
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from forja_test import Harness
ROOT = pathlib.Path(__file__).resolve().parent.parent; CAP = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None
AXE = pathlib.Path(os.environ.get('AXE', '/tmp/ax/node_modules/axe-core/axe.min.js'))
LABS = ['seguridad', 'diseno', 'estadistica', 'bases', 'biblio', 'integridad', 'proyecto', 'patente']
ok = True
def check(n, c, x=''):
    global ok; ok &= bool(c); print('✓' if c else '✕', n, x if not c else '')
FUGA = ''
EXPL = {
  'seguridad': 'El SARM es del grupo de riesgo 2: puede causar enfermedad pero hay tratamiento, así que basta un nivel de contención 2; si hay aerosoles, trabajo en cabina de seguridad con guantes y bata.',
  'diseno': 'La unidad experimental es cada ratón; los campos son réplica técnica del mismo ratón (pseudorreplicación). El tamaño de muestra depende de la diferencia relevante, la variabilidad y la potencia del 80 %.',
  'estadistica': 'Tres pruebas aumentan los falsos positivos (error de tipo I) por comparaciones múltiples; mejor un ANOVA y luego Bonferroni. Una p no dice el tamaño del efecto: hay que mirar el intervalo y el azar.',
  'bases': 'Una base primaria guarda datos experimentales directos, como la secuencia; una secundaria guarda datos derivados y anotaciones. La estructura la busco en el PDB y la bioactividad en ChEMBL o PubChem.',
  'biblio': 'El índice h cuenta h artículos con al menos h citas: premia la producción sostenida y no un artículo excepcional; no mide la calidad y depende de la base de datos y de la disciplina.',
  'integridad': 'Medir muchos desenlaces y elegir el que sale da falsos positivos por azar; un prerregistro con el plan de análisis antes de ver los datos y publicar todos los resultados evita el sesgo de publicación.',
  'proyecto': 'Los indirectos son el 25 % de los directos sin la subcontratación; el panel exige un umbral mínimo en cada criterio (excelencia, impacto y ejecución), así que una nota baja deja fuera la propuesta aunque cumpla las reglas de la convocatoria.',
  'patente': 'En Europa la novedad es absoluta y no hay periodo de gracia: si se divulga el póster en un congreso antes, se pierde. Hay que solicitar antes de presentar y mantener la confidencialidad.'}
async def reply(prov, system, user, info): return ('t', 'Piensa en la unidad experimental. ' + FUGA + ' ¿De dónde partirías?')
async def axe(p, donde):
    await p.wait_for_timeout(400)
    if not AXE.exists(): return print('  (sin axe-core: accesibilidad no comprobada)')
    if not await p.evaluate("typeof axe!=='undefined'"): await p.evaluate(AXE.read_text())
    v = await p.evaluate("axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}).then(r=>r.violations.map(v=>v.id+': '+v.nodes.slice(0,3).map(n=>n.target.join(' ')+' '+(n.any[0]?.message||'')).join(' | ')))")
    check('accesibilidad AA: ' + donde, not v, '\n     ' + '\n     '.join(v))
async def rango(p, sel, v): await p.evaluate("([s,v])=>{const i=document.querySelector(s);i.value=v;i.dispatchEvent(new Event('input'))}", [sel, v])
async def main():
    global FUGA
    async with Harness(ROOT/'index.html', reply) as h:
        p = h.page; cap = lambda n: h.shot(str(CAP/(n + '.png'))) if CAP else asyncio.sleep(0)
        if CAP: CAP.mkdir(parents=True, exist_ok=True)
        check('CSP bloquea otros orígenes', await h.csp_bloquea()); check('español por defecto', await p.evaluate('LANG') == 'es'); f = await h.faltan_traducciones(); check('no faltan traducciones', f == [], str(f))
        check('figuran los 19 autores, 17 con ORCID', await p.locator('.fa-autor').count() == 19 and await p.locator('.fa-autor .fa-orcid').count() == 17); await cap('inicio'); await axe(p, 'inicio')
        await h.ctx.set_offline(True)                                   # todo lo que sigue, sin red
        for i, l in enumerate(LABS):
            await p.evaluate(f"go(hubDe('{l}'))"); check(f'{l}: simulador bloqueado hasta predecir', await p.locator(f'#sim-{l} .fa-velo').count() == 1)
            await p.locator(f'#reto-{l} [data-r]').first.click(); await p.click(f'#reto-{l} [data-conf="2"]'); await p.click(f'#reto-{l} [data-act=predice]')
            S = f'#sim-{l} '; tx = lambda: p.inner_text(S)
            if l == 'seguridad':
                await p.select_option('#segAg', 'mrsa'); check('seguridad: SARM, grupo 2 y contención 2', 'SARM' in await tx() and await p.inner_text(S + '.fa-read') in ('GRUPO DE RIESGO\n2\nCONTENCIÓN MÍNIMA\n2', 'Grupo de riesgo\n2\nContención mínima\n2'), await p.inner_text(S + '.fa-read'))
                await p.select_option('#segR1', 'etoh'); await p.select_option('#segR2', 'h2o2'); check('seguridad: etanol y peróxido no van juntos', 'incendio' in await tx())
            elif l == 'diseno':
                check('diseño: 28 ratones por grupo', '28' in await p.inner_text('#dOut')); await p.click(S + '[data-k=pot][data-v="90"]'); check('diseño: 38 con potencia del 90 %', '38' in await p.inner_text('#dOut'), await p.inner_text('#dOut'))
                await rango(p, S + '[data-k=rat]', 4); await rango(p, S + '[data-k=campos]', 10); check('diseño: 40 medidas pero n = 4', '40' in await p.inner_text('#dPs') and '\n4' in await p.inner_text('#dPs'), await p.inner_text('#dPs'))
            elif l == 'estadistica':
                await rango(p, S + '[data-k=ef]', 30); await rango(p, S + '[data-k=sd]', 4); await rango(p, S + '[data-k=n]', 10); check('estadística: efecto grande, ANOVA p < 0,001', '< 0,001' in await p.inner_text('#eOut'))
                for _ in range(4): await p.click('#eOtra')
                check('estadística: cuenta las repeticiones', '5/5' in await p.inner_text('#eOut'), await p.inner_text('#eOut'))
            elif l == 'bases':
                await p.fill('#bId', 'CHEMBL25'); check('bases: CHEMBL25 es de ChEMBL', 'ChEMBL' in await p.inner_text('#bOut')); await p.fill('#bId', '50-78-3'); check('bases: CAS con dígito de control mal', 'incorrecto' in await p.inner_text('#bOut'))
                await p.click(S + '[data-bid="1TUP"]'); check('bases: 1TUP es del PDB', 'Protein Data Bank' in await p.inner_text('#bOut'))
            elif l == 'biblio':
                h0 = await p.inner_text('#hOut .fa-read'); await p.click(S + '[data-k=mil][data-v="1"]'); check('bibliometría: mil citas más no cambian el índice h', (await p.inner_text('#hOut .fa-read')).split('\n')[1] == h0.split('\n')[1], h0)
            elif l == 'integridad':
                await rango(p, S + '[data-k=m]', 10); await p.wait_for_timeout(700); v = float((await p.inner_text('#iOut .fa-barras b >> nth=0')).replace(' %', '').replace(',', '.')); check(f'integridad: diez desenlaces dan muchos falsos positivos ({v} %)', 30 < v < 50)
                d = await p.evaluate("western(hashStr(S.pid+'|wb|'+lab('integridad').sim.wb)).dup"); await p.click(S + f'[data-wb="{d[0]}"]'); await p.click(S + f'[data-wb="{d[1]}"]'); check('integridad: encuentra los carriles duplicados', 'Encontrados' in await tx())
            elif l == 'proyecto':
                await rango(p, S + '[data-k=subcontratacion]', 80000); check('proyecto: avisa de la subcontratación', 'subcontratación supera' in await p.inner_text('#pOut')); await rango(p, S + '[data-k=ej]', 2); check('proyecto: un 2 en ejecución no supera el umbral', 'No supera' in await p.inner_text('#pPan'))
            elif l == 'patente':
                check('patente: póster antes de solicitar, novedad perdida', 'perdida' in await p.inner_text('#ptOut')); await rango(p, S + '[data-k=poster]', -1); check('patente: sin póster, novedad intacta', 'intacta' in await p.inner_text('#ptOut'))
            await cap(f'lab{i+1}_{l}'); await axe(p, l + ' (simulador)')
            await p.click(f'#reto-{l} [data-act=comprobado]'); await p.fill(f'#expl-{l}', EXPL[l]); await p.click(f'#reto-{l} [data-act=guardaExpl]')
            n = await p.locator(f'#exc-{l} .fa-chip.ok').count(); check(f'{l}: detecta los conceptos de una buena explicación', n >= 3, str(n)); await p.click(f'#reto-{l} [data-act=aPractica]')
            for k in range(6):
                tipo, sol = await p.evaluate(f"[lab('{l}').cur.reto.tipo, lab('{l}').cur.reto.ok]")
                if tipo == 'num': await p.fill(f'#num-{l}', str(sol).replace('.', ','))
                else: await p.click(f'#reto-{l} [data-r="{str(sol).lower()}"]')
                await p.click(f'#reto-{l} [data-act=responde]')
                if not await p.locator(f'#reto-{l} .fa-fb.ok').count(): check(f'{l}: reto {k} aceptado', False, await p.inner_text(f'#reto-{l}'))
                if k < 5: await p.click(f'#reto-{l} [data-act=siguiente]')
            await axe(p, l + ' (práctica)')
        check('48 retos acertados y laboratorios completados', await p.evaluate('hechas().length') == 8)
        # comunica, sin red
        await p.evaluate('go(HCOM)'); await p.click('#cuEj'); o = await p.inner_text('#cuOut'); check('comunica: mide palabras y legibilidad del ejemplo', '/ 300' in o and 'fácil' in o, o); await cap('comunica_cuna'); await axe(p, 'comunica: cuña')
        await p.fill('#cuTxt', 'El péptido antimicrobiano del hidrogel reduce la citotoxicidad in vitro.'); check('comunica: detecta tecnicismos', 'citotoxicidad' in await p.inner_text('#cuOut'))
        await p.click('[data-cv=entrevista]'); await p.fill('#enTxt', 'Durante el máster tenía que repetir un ensayo que fallaba. Decidí revisar el protocolo con mi tutora y al final conseguí que saliera.'); check('comunica: las cuatro partes STAR', await p.locator('#enOut .fa-chip.ok').count() == 4); await axe(p, 'comunica: entrevista')
        await p.click('[data-cv=guias]'); await axe(p, 'comunica: guías')
        # mi proyecto
        await p.evaluate('go(HPROT)'); await p.fill('#py-tit', 'HidroPep'); await p.fill('#py-resumen', 'Proponemos un gel para curar heridas crónicas infectadas que hoy no cierran con los tratamientos habituales.'); await p.click('#pyPres')
        check('proyecto: trae el presupuesto del laboratorio 7', 'Indirectos' in await p.input_value('#py-presupuesto')); check('proyecto: cuenta los apartados', '2 de 9' in await p.inner_text('#pyEst'))
        await h.descarga('#pyWord', '/tmp/umh3615_proyecto.docx'); x = zipfile.ZipFile('/tmp/umh3615_proyecto.docx').read('word/document.xml').decode(); check('proyecto en Word con los nueve apartados', 'HidroPep' in x and 'Aspectos éticos' in x and 'Presupuesto justificado' in x); await axe(p, 'mi proyecto')
        for n, i in (('ruta', 1), ('progreso', 2), ('profesorado', 'HPROF')): await p.evaluate(f'go({i})'); await cap(n); await axe(p, n)
        await h.ctx.set_offline(False)
        # tutor: la IA intenta revelar la respuesta
        await p.evaluate("localStorage.setItem('ia_openai_key','sk-test');localStorage.setItem(APP+'_prov','openai');const L0=lab('diseno');L0.cur={reto:nuevoReto('diseno','control',77),motivo:'nueva',shown:Date.now(),pistas:0,resp:null,res:null};go(hubDe('diseno'))")
        FUGA = 'La respuesta es ' + await p.evaluate("okTxt(lab('diseno').cur.reto)") + '.'
        await p.fill('#tin-diseno', 'No sé, mi correo es ana@umh.es'); await p.click('#tutor-diseno [data-tut=envia]'); await p.wait_for_selector('#mEnvio.on'); await p.check('#envioOk'); await p.click('#envioSi'); await h.esp("S.tutor.diseno&&S.tutor.diseno.msgs.length")
        tx = await p.inner_text('#tmsgs-diseno'); check('el código quita la frase que revela la respuesta', 'La respuesta es' not in tx and 'unidad experimental' in tx, tx); check('el correo sale enmascarado', 'ana@umh.es' not in h.seen[-1]['user']); check('el tutor recibe la solución en el prompt', 'SOLUCIÓN RESUELTA' in h.seen[-1]['system'] or 'SOLUCIÓN RESUELTA' in h.seen[-1]['user'])
        # idiomas: todas las pantallas y vistas
        for l in ('en', 'pt', 'es'):
            await h.idioma(l); mal = []
            for i in range(await p.evaluate('HPROF') + 1):
                await p.evaluate(f'go({i})')
                for v in (('cuna', 'entrevista', 'guias') if i == 11 else ('',)):
                    if v: await p.click(f'[data-cv={v}]')
                    tx = await p.evaluate("document.querySelector('.screen.on').innerText")
                    if 'undefined' in tx or '[object' in tx or 'NaN' in tx: mal.append((i, v))
                    malas = {'en': (' los ', ' una ', 'Siguiente', 'Laboratorio', ' herida', 'Ratones', 'Presupuesto'), 'pt': (' los ', ' una ', 'Siguiente', 'ción ', ' herida ', 'Ratones', 'Presupuesto')}.get(l, ())
                    w = [x for x in malas if x in tx]
                    if w: mal.append((i, v, w))
            check(f'todas las pantallas en {l}', not mal, str(mal)); f = await h.faltan_traducciones(); check(f'sin huecos de traducción ({l})', f == [], str(f))
        await h.idioma('en'); await p.evaluate("go(hubDe('patente'))"); await cap('en_patente'); await h.idioma('es')
        await p.set_viewport_size({'width': 375, 'height': 800}); mal = []
        for i in range(await p.evaluate('HPROF') + 1):
            await p.evaluate(f'go({i})'); await p.wait_for_timeout(80); w = await p.evaluate('document.documentElement.scrollWidth')
            if w > 376: mal.append((i, w))
            await cap(f'movil_{i}')
        check('sin desborde en móvil (375 px)', not mal, str(mal))
        await p.evaluate("S.labs={};guarda();go(0)"); await p.click('#btnEjemplo'); await p.wait_for_timeout(500); check('ejemplo de demostración', await p.evaluate('MODO_DEMO')); await cap('movil_demo')
        check('sin errores de página', not h.errors, str(h.errors[:5]))
        cdp = await h.ctx.new_cdp_session(p); await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4}); await p.reload(); t = await p.evaluate("performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd"); check(f'gama baja (CPU ×4): lista en {t/1000:.1f} s', t < 3000)
    print('TODO CORRECTO' if ok else 'HAY FALLOS'); sys.exit(0 if ok else 1)
asyncio.run(main())
