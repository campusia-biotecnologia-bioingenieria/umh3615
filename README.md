# umh3615 · Actividad investigadora y su financiación

App de aprendizaje para la asignatura 3615 del Máster Universitario en Biotecnología y Bioingeniería (UMH). Un solo `index.html`, en español, inglés y portugués. No es una web oficial del máster.

**Abrir la app:** https://campusia-biotecnologia-bioingenieria.github.io/umh3615/

## Qué contiene
- **Un hilo común:** HidroPep, un proyecto ficticio (un hidrogel con un péptido antimicrobiano para heridas crónicas) que recorre toda la asignatura.
- **Ocho laboratorios** (predecir, experimentar, explicar y practicar): seguridad y bioseguridad, diseño del experimento, análisis estadístico, bases de datos biológicas y químicas, bibliografía y bibliometría, integridad y lectura crítica, proyecto y financiación, y patente y spin-off. Cubren 11 de los 17 temas de la guía.
- **Comunica:** la cuña de radio de 300 palabras del tema 3.9 (el código mide la longitud, la legibilidad y los tecnicismos), una entrevista de trabajo con estructura STAR y guías para presentaciones, pósteres y tesis (temas 3.1, 3.3, 3.4, 3.6, 3.9 y 4.2).
- **Mi proyecto:** los nueve apartados de una propuesta, con el presupuesto del laboratorio 7, descargable en Word.
- **Ruta adaptativa** (BKT con olvido y cajas de Leitner), **tutor de IA estructurado** según Kestin et al. (2025) con la solución anclada y filtro de fugas, **registro anónimo** exportable con su diccionario de datos y **panel del profesorado** para corregir los textos (`labs.json`) y analizar los registros.

## Autoría
- Fernando Borrás Rocher · Universidad Miguel Hernández de Elche · ORCID [0000-0002-5519-4573](https://orcid.org/0000-0002-5519-4573)
- Laura Marroquí Esclapez · Universidad Miguel Hernández de Elche · ORCID [0000-0003-2931-9317](https://orcid.org/0000-0003-2931-9317)
- Piedad Nieves de Aza Moya · Universidad Miguel Hernández de Elche · ORCID [0000-0001-9316-4407](https://orcid.org/0000-0001-9316-4407)
- Pablo Andrés Velásquez Castillo · Universidad Miguel Hernández de Elche · ORCID [0000-0002-5142-4992](https://orcid.org/0000-0002-5142-4992)
- Isabel Devesa Giner · Universidad Miguel Hernández de Elche · ORCID [0000-0003-0922-453X](https://orcid.org/0000-0003-0922-453X)
- Cristina Soto Sánchez · Universidad Miguel Hernández de Elche · ORCID [0000-0003-4447-5967](https://orcid.org/0000-0003-4447-5967)
- Antonio Ferrer-Montiel · Universidad Miguel Hernández de Elche · ORCID [0000-0002-2973-6607](https://orcid.org/0000-0002-2973-6607)
- Luis Pérez García-Estañ · Universidad Miguel Hernández de Elche · ORCID [0000-0003-4078-8763](https://orcid.org/0000-0003-4078-8763)
- Pedro Zapater Hernández · Universidad Miguel Hernández de Elche · ORCID [0000-0001-7927-858X](https://orcid.org/0000-0001-7927-858X)
- José Luis Micol Molina · Universidad Miguel Hernández de Elche · ORCID [0000-0002-0396-1750](https://orcid.org/0000-0002-0396-1750)
- Cristina Ripoll Orts · Universidad Miguel Hernández de Elche · ORCID [0000-0003-0935-8722](https://orcid.org/0000-0003-0935-8722)
- Ana Belén Ropero Lara · Universidad Miguel Hernández de Elche · ORCID [0000-0002-6503-7598](https://orcid.org/0000-0002-6503-7598)
- Francisco Javier Gómez Pérez · Universidad Miguel Hernández de Elche · ORCID pendiente
- Enrique Roche Collado · Universidad Miguel Hernández de Elche · ORCID pendiente
- Sara Jover Gil · Universidad Miguel Hernández de Elche · ORCID [0000-0002-0055-8843](https://orcid.org/0000-0002-0055-8843)
- Gregorio Joaquín Fernández Ballester · Universidad Miguel Hernández de Elche · ORCID [0000-0002-5412-8611](https://orcid.org/0000-0002-5412-8611)
- María Rosa Ponce Molet · Universidad Miguel Hernández de Elche · ORCID [0000-0003-0770-4230](https://orcid.org/0000-0003-0770-4230)
- Enrique Barrajón Catalán · Universidad Miguel Hernández de Elche · ORCID [0000-0001-8113-0795](https://orcid.org/0000-0001-8113-0795)
- Ángela Sastre Santos · Universidad Miguel Hernández de Elche · ORCID [0000-0002-8835-2486](https://orcid.org/0000-0002-8835-2486)

Todos aceptan publicar su aportación con licencia MIT.

## Límites
- Los diez objetivos son literales de la guía de la UMH (curso 2026-27). El resto de textos docentes son propuestas pendientes de revisión por el profesorado, que puede corregirlas desde su panel sin tocar el código.
- El proyecto HidroPep, sus datos y la convocatoria son ficticios. Las reglas de presupuesto (máximo, subcontratación y equipos) son de la convocatoria simulada; los costes indirectos del 25 % y los umbrales de evaluación siguen a Horizonte Europa. Los plazos de patente son una simplificación docente.
- Los identificadores de bases de datos son registros reales; se reconocen por su formato, no se consultan en línea.
- La legibilidad de «Comunica» usa un recuento aproximado de sílabas: es orientativa.
- El tutor de IA se ha probado con respuestas simuladas, no con una clave real.
- No se ha probado con estudiantes: no hay datos de su efecto en el aprendizaje. Para publicar resultados hacen falta la aprobación del comité de ética de la UMH, el consentimiento informado y, idealmente, un prerregistro en OSF.

## Desarrollo
```bash
python3 build.py                 # monta index.html
node tests/retos_test.cjs        # 13 500 retos, contenidos y panel
python3 tests/contraste.py       # núcleo frente a SciPy
AXE=… python3 tests/smoke_test.py   # interfaz, accesibilidad, idiomas, sin red y móvil
```
Para adaptarla a otra universidad basta con cambiar `src/curriculum.js` y `src/labs.js`.

Licencia MIT.
