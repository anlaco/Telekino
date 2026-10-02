# 05 — Decisiones

> Estado: **BORRADOR** — en construcción
> No normativo. Recoge **por qué** se decide cada cosa en el proyecto en Rust.
> Lo que una decisión obliga no vive aquí: pasa a `spec/` como reglas numeradas,
> con su mecanismo de verificación, y a `schema/` como datos.

## Numeración

Las decisiones nuevas **continúan la serie** del proyecto en Red: la última fue
DT-034 (`docs-old/decisiones.md`), así que la primera de este documento es
**DT-035**. Un número nunca se reutiliza: DT-nnn identifica una sola decisión en
toda la historia del proyecto, sin tener que aclarar de qué etapa es.

## Índice

| DT | Decisión | Estado |
|----|----------|--------|
| [035](#dt-035) | El editor calca la arquitectura de información de LabVIEW y declara lo que no hace | Aceptada · en implementación |
| [036](#dt-036) | El asistente de IA es externo, y se lanza desde el botón que en LabVIEW abre Nigel | Aceptada · sin implementar |
| [037](#dt-037) | La interfaz del editor se hace con tecnologías web y corre en Electron | Aceptada · implementada en el esqueleto |
| [038](#dt-038) | Los tipos numéricos son las representaciones de LabVIEW, con su conversión | Aceptada · implementada en el editor |
| [039](#dt-039) | El núcleo se escribe en JavaScript y el VI corre en el motor WASM de la página; Rust, sólo para el hardware | Aceptada · en implementación |
| [040](#dt-040) | Cómo corre un VI mientras el panel sigue vivo: flujo de datos por clumps con JSPI, indicadores en vivo, Abort, Latch y Wait | Aceptada · en implementación |
| [041](#dt-041) | Las estructuras en el modelo plano: nodos `dentro` de su estructura, túneles y shift registers como nodos del borde, y su compilación sobre los clumps | Aceptada · en implementación |
| [042](#dt-042) | Cadenas, arrays y clusters como en LabVIEW: data space de handles en memoria lineal, sin recolector, con copias decididas al compilar | Aceptada · en implementación |
| [043](#dt-043) | El cluster de error como en LabVIEW: tipo, paso por error in/out, manejo automático y textos propios | Aceptada · en implementación |

## Las 34 decisiones de Red

**Pendiente.** La clasificación ya está hecha y verificada en
[`../whitelist.md`](../whitelist.md) §3: 13 vigentes, 3 reescritas, 12 derogadas,
4 ficciones, 1 huérfana y 1 superada. Falta escribir aquí la derogación de cada
una y qué la sustituye.

---

## DT-035

**El editor calca la arquitectura de información de LabVIEW 2026Q3 y declara en
su sitio lo que no hace.**

- **Estado:** Aceptada el 2026-09-29. **Implementación empezada** el mismo día:
  el esqueleto del *Front Panel* y del *Block Diagram* (`editor/`, en Electron
  desde [DT-037](#dt-037)), calcado de las capturas y con todo lo que muestra
  tomado del inventario. Se arranca con `npm run app` en `editor/`.
- **Qué obliga:** las reglas 52–56 de [`spec/05-editor.md`](../spec/05-editor.md)
  §9, la regla 57 de [`spec/06-visual.md`](../spec/06-visual.md) §9 y el formato
  de [`schema/inventario-labview.schema.json`](../schema/inventario-labview.schema.json).
- **Cómo se decidió:** en una conversación con quien desarrolla el proyecto, que
  propuso traer la forma de trabajar que Anvil —el sustituto de TestStand de la
  misma familia— adoptó en su
  [ADR-0043](https://github.com/anlaco/anvil/blob/main/docs/adr/0043-the-editor-is-laid-out-as-teststand-and-declares-what-it-does-not-do.md):
  calcar la interfaz de la herramienta de referencia y dejar en gris lo que no
  está hecho, para que la propia interfaz sea la guía de lo que falta. Se fijó la
  versión de referencia y se acordó documentar ya la decisión, las reglas y el
  formato, **sin catalogar LabVIEW todavía**.
- **Lo que este texto dice de LabVIEW es de segunda mano**: conocimiento general
  del producto, no comprobado contra 2026Q3. Queda **[NO VERIFICADO]** hasta que
  existan capturas (§8). Lo que dice de este repositorio lleva su cita.
- **Sustituye:** la jerarquía de la paleta de
  [`spec/06-visual.md`](../spec/06-visual.md) §6.2.

### Contexto

**1. El proyecto ya calca LabVIEW, pero sólo en lo que se ve.** El principio
rector de `06-visual.md` es *«igual que LabVIEW en forma, tamaños y
comportamiento; no en estilos»*, y de ahí salen los colores de los wires, el
patrón 4224 o la paleta con clic derecho. Lo que ningún documento fija es
**dónde está cada cosa**: los menús, las barras de herramientas, la jerarquía de
las paletas. Es lo primero que busca quien llega de LabVIEW.

**2. El fallo que encontró la auditoría es el verde falso.** `waveform-chart` y
`waveform-graph` figuraban como completados sin hacer nada
([`whitelist.md`](../whitelist.md) §6.2 y §9), y el #19 se cerró con el refnum de
TCP decorativo (§6.1). En los dos casos el estado declarado no estaba atado a
nada que fallara. La regla de [`README.md`](../README.md) —toda afirmación lleva
algo que falle cuando se incumple— nació de eso, pero cubre la especificación, no
el estado del producto.

**3. La especificación ya declara huecos, en prosa y en cuatro sitios.** Las
reglas 36 y 42 de `05-editor.md` llevan un aviso de *no implementada*;
`blocks.json` tiene una sección `no-implementados`; `06-visual.md` §7 lista lo
*pendiente de definir*; `01-glosario.md` §2.3 deja el deshacer *sin decidir*.
Cuatro formatos, y ninguno visible para quien usa el editor.

**4. Anvil ya lo ha probado.** Su ADR-0043 calca el *Sequence Editor* de
TestStand y declara cada hueco con un veredicto. El inventario —103 entradas— es
un fichero de datos del que salen tanto los grises como una página generada que
el CI compara, y un test lo mantiene honesto. Su lección más útil: al cambiar la
referencia de TestStand 2019 a 2026Q3, las diferencias se encontraron en una
tarde, porque el inventario era una lista de afirmaciones en un solo fichero y no
comportamiento repartido por el código.

**5. LabVIEW es mucho más grande que TestStand.** Las 103 entradas de Anvil
cubren su editor entero; sólo la paleta de funciones de LabVIEW tiene miles de
elementos. Catalogarlo todo antes de construir nada repetiría el modo de fallo
que describe la auditoría (`whitelist.md` §13): análisis bueno que no se ejecuta.

**6. «Paridad» ya tiene dueño.** [`spec/07-paridad.md`](../spec/07-paridad.md) es
el contrato entre Telekino en Rust y Telekino en Red. Esto es otra cosa, y no
debe compartir nombre.

### Decisión

#### 1. La arquitectura de información es la de LabVIEW; la semántica, no

Menús, barras de herramientas, paletas, ventanas y menús contextuales, con sus
nombres y su orden, son los de LabVIEW. Lo que cada cosa **significa** lo fija la
especificación, y donde difiere de LabVIEW la diferencia se documenta y se
mantiene. Ya hay dos: la pertenencia a una estructura es explícita y no depende
de la geometría ([`05`](../spec/05-editor.md), regla 26), y los tipos se comparan
por igualdad estricta, sin conversión implícita
([`03`](../spec/03-semantica-estatica.md), regla 2).

Se calca la **estructura**, no el arte: los iconos son propios (`06-visual.md`),
los textos de ayuda se escriben con palabras propias y las capturas de LabVIEW no
entran en el repositorio (§8).

#### 2. La referencia es LabVIEW 2026Q3

Fijada, porque sin versión *«igual que LabVIEW»* no nombra nada y cambia sin
avisar. Vive en **un solo sitio**: el campo `referencia` de
[`schema/inventario-labview.json`](../schema/inventario-labview.json). Cambiarla
es una decisión nueva, no una edición.

El glosario la recoge como término ([`01`](../spec/01-glosario.md) §9): en toda la
especificación, *LabVIEW* significa *la referencia*.

#### 3. Alcance

**Propuesta, a confirmar con las primeras capturas.**

**Dentro** — el entorno en el que se edita y se ejecuta un VI:

- Las dos ventanas de un VI, *Front Panel* y *Block Diagram*, con su barra de
  menús y su barra de herramientas, en edición y en ejecución.
- Las paletas de controles, de funciones y de herramientas.
- Los menús contextuales de los objetos que existen en Telekino.
- Las ventanas de ayuda y depuración: ayuda contextual, lista de errores, sondas
  y puntos de ruptura.
- Los diálogos de propiedades de los controles, de los indicadores y del VI.
- La ventana de inicio y el explorador de proyectos, que el plan de Red ya
  preveía y cuyo fichero, `.qproj`, define el glosario (§7).
- Las paletas de los *drivers* de E/S de instrumentos y de adquisición (VISA,
  serie, DAQ), aunque en LabVIEW se instalen aparte: son el foco del proyecto.

**Fuera** — los módulos y *toolkits* que se instalan aparte (Real-Time, FPGA,
Vision…), aunque la instalación de las capturas los tenga. No forman parte de la
referencia, así que no generan entradas. FPGA está además aparcado
([`ideas/fpga-yosys.md`](../ideas/fpga-yosys.md)). Que algo esté fuera es una
decisión de alcance, no un hueco: entrar exige una decisión nueva.

*(La primera captura lo confirma: la instalación de referencia tiene al menos el
toolkit Unit Test Framework, cuya barra aparece en el Project Explorer, y dos
barras de un solo botón aún sin identificar. Ninguna genera entradas.)*

#### 4. Un hueco se declara en su sitio, con uno de tres veredictos

Lo que la referencia tiene no se omite nunca de la interfaz de Telekino: aparece
donde LabVIEW lo pone, desactivado, diciendo qué hace LabVIEW ahí y en cuál de
tres situaciones está Telekino.

| Veredicto | Significa | Debe llevar |
|-----------|-----------|-------------|
| `todo` | Telekino lo quiere y aún no lo tiene | `necesita`: el *desbloqueo* que espera (§6) |
| `elsewhere` | Telekino lo resuelve de otra forma | `telekino`: cómo, y dónde encontrarlo |
| `never` | Queda fuera a propósito | `porque`: la decisión **ya escrita** que lo excluye, citada |

Un cuarto estado, `built`, marca lo que existe, para que el inventario sea un
censo y no sólo una lista de agujeros. Todo lo que no es `built` lleva además
`labview`: qué hace LabVIEW ahí, con palabras propias.

Los cuatro nombres son los de Anvil a propósito: el mismo vocabulario en los dos
proyectos. Hay dos diferencias, y las dos vienen de la auditoría:

- **`built` debe nombrar su prueba** (`prueba`): el test que demuestra, sin
  interfaz, que existe. En Anvil lo que existe *se explica solo*; aquí lo que
  «existía» fue precisamente lo que no existía (contexto, 2).
- **`necesita` cita un desbloqueo por su identificador**, declarado una sola vez
  en el inventario, en lugar de describirlo en texto libre. Varios huecos que
  esperan el mismo desbloqueo son una prioridad, y el recuento sólo es exacto si
  todos lo nombran igual.

#### 5. Granularidad variable

Una entrada puede cubrir un subárbol entero de la referencia: la subpaleta
*Signal Processing*, declarada como una sola entrada, cubre todo lo que cuelga de
ella hasta que se declare algo más concreto. Cada elemento se resuelve con la
entrada más específica que lo contenga.

Sólo `todo`, `elsewhere` y `never` pueden cubrir un subárbol. **`built` se
declara uno a uno**: un grupo marcado como hecho sería un verde falso por
construcción.

Un área se desglosa **al empezar a trabajar en ella**, con las capturas delante;
no antes.

#### 6. Lo desbloquea el núcleo, nunca el editor

Una entrada pasa a `built` sólo cuando lo que tiene detrás está implementado y
**verificado sin interfaz** —`cargo test`, `telekino run`, `telekino check`— y
nombra ese test. Si es una función o un control de las paletas, además su bloque
existe en `blocks.json`. Nunca al revés: que algo sea fácil de pintar no lo
desbloquea.

En Telekino esto tiene un matiz que Anvil no tiene: buena parte de la interfaz de
LabVIEW es edición pura —alinear, distribuir, limpiar el diagrama, deshacer,
buscar—, sin compilador ni runtime detrás. Para esas, lo que hay detrás es una
operación del modelo, probada sin interfaz, y el editor sólo la dispara. La regla
es la misma.

Es también lo que corrige el riesgo propio del método: un ritmo marcado por la
interfaz construye lo barato de dibujar y aplaza lo caro que importa. **El orden
lo siguen marcando las fases y el foco del proyecto**, adquisición y control; el
gris enseña la cola, no la decide.

#### 7. El inventario es datos, en un solo sitio

[`schema/inventario-labview.json`](../schema/inventario-labview.json), validado
por su esquema, junto a `blocks.json`. Los identificadores siguen el anidamiento
de LabVIEW, empezando por la ventana: `window.project-explorer.toolbar.standard.new`
es el botón *New* de la barra *Standard* del *Project Explorer*. El orden de las
entradas dentro de cada área es el de LabVIEW, separadores incluidos, y es el que
pinta el editor. Lo que LabVIEW enseña en un elemento cuando no es su nombre —el
valor de un desplegable, un número de versión— también es dato: el campo
`muestra`. El editor toma de ahí el
veredicto de cada elemento y no lo decide en su código; de ese mismo fichero se
generará la página `docs/inventario-labview.md`, y el CI fallará si no coinciden.

Se llama **inventario de LabVIEW**, nunca «paridad» (contexto, 6).

#### 8. Las capturas son la evidencia, y no se publican

Cada entrada puede llevar `captura`: la imagen de 2026Q3 contra la que se
comprobó. Sin ella la entrada está **[NO VERIFICADA]**, y la página generada lo
dice. Las capturas viven en `capturas-labview/`, en la raíz del repositorio,
**fuera de git** (`.gitignore`): son la interfaz de NI, no la nuestra. Es la
misma solución que `Capturas_de_TS/` en Anvil.

### Consecuencias

a. **La interfaz pasa a ser la guía de lo que falta**, y el inventario, el
   documento de migración para quien viene de LabVIEW: qué hace Telekino, qué no
   y por qué, generado a partir de los mismos datos que pinta el editor.

b. **Lo que falta hará ruido, empezando por lo más grave.** *(Ilustrativo, [NO
   VERIFICADO] contra 2026Q3.)* La barra de ejecución de LabVIEW —Abort, Pause,
   Highlight Execution, Retain Wire Values, Step Into, Step Over, Step Out—
   saldrá casi entera en gris, y casi toda esperando el mismo desbloqueo, que hoy
   **no especifica ningún documento**: detener el *guest* entre dos nodos y
   reanudarlo. Abort espera algo que sí está especificado —detener un VI aunque
   esté dentro de una operación bloqueante
   ([`04`](../spec/04-semantica-dinamica.md), reglas 20 y 20b, verificado en el
   probe T8)—, pero todavía no implementado.

c. **Al principio todo será gris.** No hay editor en Rust; hasta R1 no hay nada
   `built`. Es lo honesto: la alternativa, omitir lo que falta, es el verde falso
   por omisión.

d. **Un `never` es un compromiso público**: aparece en la página generada.
   Deshacerlo exige una decisión nueva, como cualquier otra.

e. **Las afirmaciones sobre LabVIEW que ya hace la especificación pasan a tener
   referencia** —el primer caso apareció el mismo día: LabVIEW tiene zoom en el
   diagrama desde la 2023 Q3, y la regla 35 dice lo contrario; se resolvió
   manteniendo el «sin zoom» como diferencia documentada—, y las que tocan a la interfaz se comprobarán contra las
   capturas: soltar un wire sobre una entrada ocupada lo sustituye
   ([`05`](../spec/05-editor.md), regla 32), no hay zoom (regla 35 y
   `06-visual.md` §1.1), LabVIEW reasigna el ámbito de un nodo por geometría
   (regla 26), el control se distingue del indicador por el grosor del borde
   (`06-visual.md` §2.2). La que no se sostenga en 2026Q3 se corrige o pasa a ser
   una diferencia documentada (§1).

f. **`06-visual.md` §6.2 queda sustituida**: la jerarquía de la paleta es la de
   LabVIEW, no la lista de categorías que daba como ejemplo.

g. **Los huecos que la especificación declara en prosa** —el deshacer (regla
   42), los waveform de `blocks.json`, lo pendiente de `06-visual.md` §7— pasan al
   inventario cuando se desglose su área.

h. **No se decide aquí:** el orden en que se construye cada casilla; la marca
   visual exacta de un hueco (`06-visual.md`, regla 57); la forma exacta de
   `prueba`, que depende de cómo se organice el workspace de Rust; qué
   instalación concreta se captura (edición y *drivers*); y si la página generada
   se publica en la web del proyecto.

### Verificación

| Qué | Mecanismo | Estado |
|-----|-----------|--------|
| El inventario tiene la forma correcta: cada veredicto lleva su campo y sólo el suyo, `built` exige `prueba`, un `never` cita una decisión | [`inventario-labview.schema.json`](../schema/inventario-labview.schema.json) + [casos negativos](../schema/ejemplos/inventario-casos-no-validos.json), en `npm test` (`editor/test/esquema.test.mjs`) | **Verificado** |
| Cada `necesita` nombra un desbloqueo declarado, y cada desbloqueo lo espera alguna entrada | Test del inventario (`editor/test/inventario.test.mjs`) | **Verificado** |
| Cada `prueba` nombra un test que existe, y cada `bloque`, un bloque de `blocks.json` | Test del inventario | **Verificado**. La primera entrada `built` son las flechas dobles de la paleta, con su test |
| Los identificadores son únicos | Test del inventario | **Verificado** |
| El editor pinta exactamente lo declarado, y en su orden | Test de pintado sin pantalla (`editor/test/vista.test.mjs`, reglas 52 y 55 de [`05`](../spec/05-editor.md)) | **Verificado** para el *Front Panel* y el *Block Diagram*; el *Project Explorer* aún no se pinta |
| Y en el sitio donde lo pone LabVIEW | Test de posiciones contra las capturas, a 2 px ([`06-visual.md`](../spec/06-visual.md) §10) | **Verificado** para la barra del *Front Panel* y del *Block Diagram*; la cabecera y la paleta, comparadas píxel a píxel |
| La página generada coincide con los datos | Generador con modo de comprobación en CI | Pendiente |
| Cada entrada está comprobada contra 2026Q3 | Campo `captura` | **En curso**: 127 de 127 con captura. Desglosados el *Project Explorer*, el *Front Panel*, el *Block Diagram* y la paleta de funciones; el contenido de los menús, no |

---

## DT-036

**El asistente de IA es externo, y se lanza desde el botón que en LabVIEW abre
Nigel.**

- **Estado:** Aceptada el 2026-09-29. **Sin implementar**: el botón está en las
  dos barras, como hueco.
- **Cómo se decidió:** en una conversación con quien desarrolla el proyecto, al
  revisar el botón de Nigel de la barra de un VI.

### Contexto

LabVIEW 2026Q3 integra Nigel, el asistente de IA de NI: un botón de la barra del
VI abre su chat, la búsqueda global la resuelve él y, desde la 2026 Q3, genera
VIs a partir de una descripción (ayuda de NI, *LabVIEW New Features and
Changes*).

Telekino ya tomó la decisión que hace innecesario integrar uno: un `.qvi` es JSON
validado por su esquema (DT-021), así que un asistente externo puede leerlo,
generarlo y comprobarlo sin ninguna API propia.

### Decisión

Telekino no trae un asistente propio. El botón que en LabVIEW abre Nigel **lanza
un asistente de IA externo**. Queda sin decidir cuál y cómo se configura.

Es una diferencia de lo que hace, no de dónde está: el botón sigue en el sitio de
LabVIEW, como pide DT-035 §1.

### Consecuencias

a. En el inventario, el botón pasa de `elsewhere` a `todo`: Telekino sí va a
   tenerlo. Espera el desbloqueo `asistente-externo`.

b. El glifo es propio, como todos (DT-035 §1): el de Nigel es la marca de NI.

c. La caja de búsqueda no cambia: sigue esperando `busqueda-en-paletas`.

---

## DT-037

**La interfaz del editor se hace con tecnologías web y corre en Electron.**

- **Estado:** Aceptada el 2026-09-29. **Implementada en el esqueleto**:
  [`editor/`](../../editor/) —las dos ventanas de un VI y la paleta de
  funciones, calcadas de LabVIEW 2026Q3 ([DT-035](#dt-035))—, que sustituye al
  esqueleto que se había empezado en egui, retirado el mismo día. Se arranca
  con `npm run app` en `editor/`.
- **Cómo se decidió:** en una conversación con quien desarrolla el proyecto. El
  esqueleto se había empezado en egui, como decía el plan provisional; al
  revisarlo se recordó que el estudio de agosto ya proponía un editor web, y se
  fijó: la interfaz, con tecnologías web y en Electron, sin seguir comparando
  toolkits.
- **Sustituye:** la fila «GUI del editor: egui + eframe» de
  [`00-plan-provisional.md`](00-plan-provisional.md) §1 y la de
  [`00-indice-provisional.md`](00-indice-provisional.md) §8.

### Contexto

**1. Dos documentos decían cosas distintas.** El plan provisional (julio) eligió
egui porque el render en Red ya recalculaba la escena en cada frame, que es el
modelo de egui. El estudio posterior (agosto, rama `spike/wasm-migration`,
`estudio-post-red.md`) propuso un núcleo en Rust con el editor en web, y lo
probó con un spike de React Flow. El esqueleto se empezó siguiendo el primero.

**2. DT-035 convierte el editor en un calco medido al píxel.** Las líneas de la
cabecera miden 2/3 px a 150 %, un menú en cursiva no debe desplazar a los
siguientes, la paleta tiene un bisel de un píxel y un realce de dos. En egui cada
detalle así es código de pintado; en la web es CSS, y el resultado se compara con
las capturas con las herramientas del propio navegador.

**3. La familia ya trabaja así.** Anvil, el sustituto de TestStand de la misma
familia, tiene su editor en Electron con los tests en `node:test`.

**4. La web no ata.** La misma página puede acabar en un navegador, en Tauri o en
otra envoltura si Electron no convence. Cambiar de toolkit nativo, en cambio,
obliga a reescribir la interfaz.

### Decisión

El editor se escribe en HTML, CSS y JavaScript —módulos ES, sin framework y sin
paso de compilación— y corre en Electron. Electron sólo abre las ventanas y sirve
los ficheros: lo que se ve y cómo reacciona vive en la página, que no sabe que
está en Electron.

### Consecuencias

a. **El núcleo sigue en Rust**: formato, grafo, compilador y runtime.
   *(Corregida por [DT-039](#dt-039): el núcleo es JavaScript; Rust queda para
   el host de hardware.)* Lo que se
   verifica sin interfaz (DT-035 §6) no cambia.

b. **El esqueleto en egui se retira**: `crates/tk-ui`, el binario
   `crates/telekino` y el workspace de Cargo, que sólo existía para ellos. El
   workspace vuelve con el primer crate del núcleo; mientras, `rust-toolchain.toml`
   sigue fijando la versión de Rust del plan (§2.2).

c. **Dependencias.** El editor añade `electron` y, sólo para los tests, `ajv`,
   fijadas en `editor/package.json`. La norma que sustituye a DT-001 («todo en
   Rust, sin dependencias fuera del ecosistema crates.io fijado»,
   `00-plan-provisional.md` §5) queda para el núcleo; la interfaz es web.

d. **Tests sin navegador.** `vista.mjs` devuelve HTML y `estado.mjs` son
   funciones puras, así que `npm test` (`node:test`) comprueba qué se pinta,
   dónde, en qué orden y cómo reacciona, contra el inventario.

e. **Linux.** Chromium necesita su ayudante de sandbox con permisos de root.
   `npm run app` lo comprueba y explica cómo arreglarlo, o arranca sin sandbox
   con `TELEKINO_SIN_SANDBOX=1`, sólo para desarrollar.

f. **Tipografía.** Segoe UI a 12 px si está, que es la de LabVIEW; si no, Noto
   Sans a 11,3 px, que iguala sus anchos ([`06-visual.md`](../spec/06-visual.md)
   §10). Lo decide la página al arrancar.

g. **No se decide aquí** cómo habla el editor con el núcleo en Rust —compilado a
   WASM dentro de la página, o como proceso aparte al que el editor llama—, ni
   dónde se ejecuta el VI compilado: wasmtime en un proceso aparte o el motor
   WASM de la propia página. Depende de las puertas de la fase R7.
   *(Decidido en [DT-039](#dt-039): no hay frontera, porque el núcleo es
   JavaScript, y el VI corre en el motor WASM de la página, en un worker.)*

### Verificación

| Qué | Mecanismo | Estado |
|-----|-----------|--------|
| El editor pinta y reacciona como dice el inventario, sin navegador | `npm test` en `editor/` | **Verificado**: 33 tests |
| Se ve como LabVIEW | Electron en una pantalla virtual a escala 150 % (`--force-device-scale-factor=1.5`), comparado píxel a píxel con las capturas | **Comprobado** con medidas, no con un test: la cabecera, la barra de estado y la paleta caen a 1 px de LabVIEW |

---

## DT-038

**Los tipos numéricos son las representaciones de LabVIEW, y se convierten
como en LabVIEW: con un punto de coerción, no con un cable roto.**

- **Estado:** Aceptada el 2026-09-29. **Implementada en el editor**
  ([`nucleo/tipos.mjs`](../../editor/src/tipos.mjs) y
  [`nucleo/grafo.mjs`](../../editor/src/grafo.mjs)); el compilador y el
  runtime, que aún no existen, la heredan.
- **Cómo se decidió:** al pedir quien desarrolla el proyecto que los bloques de
  Numeric se pudieran poner en el diagrama y cablear con el color de su tipo, se
  planteó que eso exigía cerrar antes la cuestión 5 de
  [`03-semantica-estatica.md`](../spec/03-semantica-estatica.md) §9 —«no añadir
  tipos numéricos sin definir antes su conversión»—, y se eligió calcar LabVIEW
  frente a quedarse sólo con f64.
- **Sustituye:** la regla 2 de `03` (igualdad estricta, sin conversión
  implícita) para los numéricos, y cierra su §3.7.

### Contexto

**1. La paleta es de LabVIEW.** DT-035 calca Numeric uno a uno, y en ella hay una
constante que es I32, otra que es DBL, un enum, un anillo U16 y funciones cuyo
resultado depende de lo que se les cablea. Con un solo tipo numérico, la mitad
de esos iconos mentiría: todos darían DBL.

**2. El color del cable es información.** Quien viene de LabVIEW lee azul como
entero y naranja como coma flotante. Un editor donde todo es naranja le quita esa
lectura.

**3. La conversión estaba sin decidir, no prohibida.** `03` §3.7 pedía decidirla
antes de añadir enteros. La de LabVIEW está escrita en su ayuda («Numeric
Conversion») y es la que su público espera.

### Decisión

1. **Tipos.** Se añaden `i8`, `i16`, `i32`, `i64`, `u8`, `u16`, `u32`, `u64` y
   `sgl`. `number` sigue siendo el DBL (f64): se conserva el nombre que ya usan
   el esquema y el corpus. Se añade el tipo compuesto `{ "enum": [etiquetas] }`,
   que para convertir cuenta como U16.
2. **Tipo común.** Una función que espera sus entradas del mismo tipo toma el
   común, con la regla de NI: gana la representación con más bits y, con los
   mismos, la sin signo. Además, la coma flotante gana al entero: I64 + DBL da
   DBL e I32 + SGL da SGL.
3. **Conversión en el cable.** Entre dos numéricos distintos, también de array a
   array, el cable es **válido** y el terminal que convierte lleva un **punto de
   coerción**. Entre tipos que no convierten, el cable se dibuja **roto** y dice
   por qué (`05-editor.md` regla 31, `06-visual.md` §5.1).
4. **Polimorfismo en el catálogo.** `blocks.json` declara `{ "num": "N" }`: una
   variable de tipo numérica, que liga el tipo común de lo que llega a las
   entradas que la comparten. Con `"flotante": true`, un resultado entero pasa a
   DBL: es lo que hacen Divide, Square Root y Reciprocal con enteros. Sin nada
   cableado, la variable vale DBL, que es lo que enseña LabVIEW.
5. **Fuera, por ahora:** EXT (80 bits: WebAssembly no lo tiene), los complejos
   (CSG, CDB, CXT) y el punto fijo (FXP). Sus subpaletas siguen siendo huecos.
   *(2026-10-01: ya no se declaran `never` sino `todo` —pendientes—, a petición
   de quien desarrolla; sigue sin decidirse cómo se representarían. Esa decisión,
   que toca el compilador y el catálogo de tipos, está por tomar.)*

### Consecuencias

a. **La regla 2 de `03` cambia**: igualdad estricta para todo lo que no es
   numérico; conversión con punto de coerción entre numéricos. `03` §3.1 y §3.7
   y el esquema del `.qvi` recogen los tipos nuevos.

b. **Una función de la paleta está hecha cuando se pone en el diagrama con sus
   terminales del catálogo** y se cablea. Compilarla es otra pieza, la de
   ejecutar un VI (`ejecutar-vi` en el inventario). Las 32 funciones de Numeric
   pasan a `built`.

c. **El modelo del grafo vive, por ahora, en el editor**, en JavaScript: los
   puertos salen de `blocks.json`, y `can_connect`, la resolución de tipos y los
   ciclos están en `grafo.mjs`. Contradice de momento la regla 4 de `03` —una
   sola función del núcleo para editor, compilador y `check`—, porque el núcleo
   no existe. Cuando exista, el editor lo llamará y `grafo.mjs` desaparecerá.
   Está abierto si el núcleo acaba siendo JavaScript también: no cambia nada de
   esta decisión. *(Cerrado por [DT-039](#dt-039): el núcleo es JavaScript;
   `grafo.mjs` no desaparece, pasa a `nucleo/`.)*

d. **Los puertos llevan `label`**, el nombre del terminal en LabVIEW («x+y»,
   «floor(x/y)»), que el editor enseña en el tip strip. `name` sigue siendo el
   identificador del `.qvi`.

e. **Pendiente, sin capturas todavía:** cómo pinta LabVIEW un nodo, una constante
   y un cable en el diagrama. El editor usa los glifos de la paleta, cajas con el
   valor para las constantes y los colores de sus bordes para los cables; falta
   compararlo con capturas del diagrama.

### Verificación

| Qué | Mecanismo | Estado |
|-----|-----------|--------|
| La regla del tipo común | Test «el tipo común sigue la regla de LabVIEW» (`nucleo/test/tipos.test.mjs`) | **Verificado** |
| Coerción y cable roto | Tests «una función toma el tipo común y marca la coerción» y «un cable entre tipos incompatibles queda roto y explica por qué» (`editor/test/grafo.test.mjs`) | **Verificado** |
| Las 32 funciones se ponen con sus terminales | Test «cada función de numeric se pone en el diagrama con sus terminales» | **Verificado** |
| Se ve como LabVIEW en el diagrama | Capturas de un diagrama de LabVIEW con estos bloques | **Pendiente**: no hay capturas |

---

## DT-039

**El núcleo —formato, grafo, compilador y `check`— se escribe en JavaScript, y
el VI compilado corre en el motor WebAssembly de la propia página. Rust queda
sólo para el host de hardware.**

- **Estado:** Aceptada el 2026-09-30. **En implementación**: `nucleo/` tiene el
  grafo, los tipos, la lectura y escritura del `.qvi`, el compilador a
  WebAssembly con su codificador y el ejecutor, que usan el worker del editor y
  la línea de órdenes (`nucleo/cli.mjs run|wat|check`). Faltan las estructuras,
  los agregados y el host de hardware.
- **Cómo se decidió:** en una conversación con quien desarrolla el proyecto, al
  llegar al paso 2 de la hoja de ruta del 2026-09-30: decidir dónde vive el
  núcleo antes de escribir el compilador. Se compararon tres opciones —núcleo en
  JavaScript, núcleo en Rust compilado a WASM dentro de la página, y núcleo en
  Rust como proceso aparte— y se eligió la primera.
- **Corrige:** [DT-037](#dt-037) (a) y (g) y [DT-038](#dt-038) (c). **Sustituye:**
  en [`00-plan-provisional.md`](00-plan-provisional.md), la fila «Backend del
  compilador» de §1, el árbol de *crates* de §3 y la norma «todo en Rust» de §5;
  en [`00-indice-provisional.md`](00-indice-provisional.md) §8, las filas
  «Lenguaje y runtime», «Backend del compilador» y «Superficie pública».

### Contexto

**1. El grafo ya está en JavaScript, y funciona.** DT-038 dejó `can_connect`, la
resolución de tipos, la coerción y los ciclos en `nucleo/grafo.mjs` y
`tipos.mjs`, con tests. Lo dejó como provisional porque contradice la regla 4 de
[`03-semantica-estatica.md`](../spec/03-semantica-estatica.md): una sola
implementación para editor, compilador y `check`. Con el núcleo en Rust, esa
regla obliga a portarlo todo y a que el editor lo llame a través de una frontera
(wasm-bindgen o un proceso aparte).

**2. El editor ya no está en Rust.** El plan de julio ponía el núcleo en Rust
porque la interfaz también lo iba a estar (egui). Desde DT-037 la interfaz es web,
y un núcleo en Rust la obliga a cruzar de lenguaje en cada edición: para validar
un cable, para resolver un tipo, para pintar un punto de coerción.

**3. La página ya trae un motor WebAssembly completo.** El V8 de Electron 40 y de
Node 24 ejecuta WasmGC, que es lo que el plan pide para strings, arrays y
clusters (§2). wasmtime aportaba dos cosas más: el sandbox sin WASI y la
interrupción por *epoch*. Un módulo WASM en el navegador ya nace sin acceso a
fichero, red ni reloj —sólo toca lo que se le importa—, y un bucle infinito se
corta terminando el *worker* donde corre.

**4. El hardware sí necesita código nativo.** Hablar con un puerto serie, con VISA
o con una tarjeta DAQ no se hace desde una página. Eso es lo único que queda
fuera del alcance de JavaScript, y no hace falta hasta la subpaleta Instrument
I/O (paso 4 de la hoja de ruta) o la fase R7.

### Decisión

1. **Un solo núcleo en JavaScript**, módulos ES sin framework y sin paso de
   compilación, como el editor (DT-037). Contiene el formato (`.qvi`, `.qlib`,
   `.qproj`), el modelo del grafo, el registro de bloques, el compilador y
   `check`. Lo usan igual el editor, en la página, y la línea de órdenes, en
   Node. Vive en su propio directorio, `nucleo/`, fuera de `editor/`.
2. **El compilador construye un árbol WASM tipado** —como ya pedía §1 del plan
   para el WAT— y lo serializa de dos maneras: a **binario**, con un codificador
   propio, para ejecutarlo; y a **texto WAT**, para leerlo al depurar y para los
   tests de salida dorada. Nunca concatena cadenas: DT-008 se conserva. El
   codificador propio cubre sólo el subconjunto que el compilador emite; se
   descarta `wabt`, que no ensambla WasmGC, y `binaryen`, que es una dependencia
   de varios megas para eso.
3. **El VI compilado corre en el motor WASM de la página**, dentro de un *Web
   Worker*: la interfaz no se congela mientras el VI trabaja, y Abort termina el
   *worker*. `telekino run` hace lo mismo en Node. wasmtime sale del proyecto.
4. **Las puertas no cambian de idea.** El módulo sólo toca lo que se le importa, y
   el host valida cada import contra el manifiesto (plan §4). Lo que cambia es
   quién hace de host: el *worker*, no un `Store` de wasmtime.
5. **Rust, o un módulo nativo, sólo para el host de hardware.** Cómo se conecta
   con el editor —un módulo nativo de Node en el proceso principal de Electron o
   un proceso aparte— se decide cuando llegue, con el primer driver.
6. **Sin dependencias en tiempo de ejecución** en el núcleo. `ajv` sigue sólo en
   los tests.

### Consecuencias

a. **La regla 4 de `03` se cumple** en cuanto `grafo.mjs` y `tipos.mjs` pasen a
   `nucleo/`: dejan de ser provisionales y son el núcleo. Se mueven al escribir el
   compilador, no antes.

b. **Tests.** Todo el núcleo se prueba con `node:test`, como el editor. La norma
   del plan §5 «`cargo test` + corpus dorado» pasa a «`npm test` + corpus
   dorado».

c. **La fase R0** cambia de mecanismo, no de criterio: `telekino run
   examples/suma-basica.qvi` imprime `8.0`, ejecutado por Node.

d. **El I/O bloqueante sigue abierto** (plan §3), con otro candidato: JSPI
   (*JavaScript Promise Integration*), que deja a un import devolver una promesa
   sin que el guest lo note. Se decide con el primer driver, junto al punto 5.

e. **Rust.** El workspace de Cargo no vuelve con el núcleo, como preveía DT-037
   (b), sino con el host de hardware. `rust-toolchain.toml` se queda fijando la
   versión para entonces.

f. **La superficie pública** es el formato, la línea de órdenes y los imports del
   módulo. La API del núcleo en JavaScript, como antes la de Rust, es interna.

g. **Riesgo aceptado: rendimiento del compilador.** Compilar en JavaScript es
   más lento que en Rust; para diagramas del tamaño de un VI no se nota. Si algún
   día estorba, se mide antes de tocar nada.

### Verificación

| Qué | Mecanismo | Estado |
|-----|-----------|--------|
| Una sola implementación del grafo | `grafo.mjs` y `tipos.mjs` en `nucleo/`, importados por el editor y por `check` | **Hecho en el editor** (2026-09-30), junto a `nucleo/qvi.mjs`; `check` aún no existe |
| El binario generado es válido | `WebAssembly.validate` sobre la salida de cada test del compilador | **Verificado** (`editor/test/compilador.test.mjs`) |
| El texto WAT es el mismo programa | Tests de salida dorada del `.wat` | **Pendiente** |
| R0 | `telekino run examples/suma-basica.qvi` imprime `8.0` | **Verificado**: `node nucleo/cli.mjs run docs/schema/ejemplos/suma-basica.qvi.json` imprime `Resultado = 8` (test «suma basica se compila a webassembly y da 8»). El corpus de `examples/` sigue en el formato de Red |
| Un bucle infinito no congela la interfaz | Test del *worker*: Abort lo termina | **Pendiente** |

---

## DT-040

**Cómo corre un VI mientras el panel sigue vivo: indicadores en vivo, controles
que cambian en marcha, Abort, Latch, bucles en paralelo y Wait (ms).**

- **Estado:** **Decidida el 2026-10-01: la opción C**, con el diagrama partido
  en *clumps* (ver «Decisión», abajo). Implementada para lo que hay sin bucles:
  Wait (ms), ramas en paralelo, indicadores en vivo, Abort, Latch y modo Run.
- **Cómo se decidió:** quien desarrolla pidió comprobarlo en LabVIEW y elegir
  como arquitecto. Se construyeron los circuitos en LabVIEW 2026 Q3
  (`capturas-labview/run/`) y se calcó lo medido. La propuesta de opciones, más
  abajo, se conserva tal como se escribió.
- **Complementa:** [DT-039](#dt-039) (decisión 3 y consecuencia d). No cambia el
  núcleo en JavaScript ni el VI en WebAssembly: elige el mecanismo que le falta a
  «el VI corre en un worker».

### Contexto

Hoy `run()` corre de principio a fin. `nucleo/ejecutar.mjs` instancia el módulo,
le da los controles por `panel.leer_*` **una vez, al leerlos**, recoge los
indicadores en un objeto y los devuelve al terminar. `editor/src/app.mjs`
(`ejecutarVI`) lo lanza en un worker (`ejecutor.mjs`) y pinta los resultados
cuando llega el único mensaje de vuelta. Sin bucles es suficiente. Con bucles,
en LabVIEW:

1. Los indicadores se actualizan **mientras** el bucle gira.
2. Los controles se cambian **en marcha** (un Stop cableado a la condición de un
   While).
3. Las acciones mecánicas **Latch** vuelven solas a su valor por defecto cuando el
   diagrama las lee (When Pressed / When Released / Until Released).
4. **Abort** para el VI aunque esté en un bucle infinito.
5. El panel pasa a **modo Run** (un clic acciona el control; en edición, lo
   selecciona); Ctrl+M alterna.
6. Más adelante: **Wait (ms)** y Timing, subVIs, **varios bucles en paralelo** en
   el mismo diagrama (flujo de datos) y hardware por un host en Rust.

Datos comprobados para decidir (2026-10-01, en el Electron del proyecto):

- **Versión.** `editor/package.json` pide Electron `^40.10.6`; instalado, 40.10.6
  con Chrome/V8 144. Node 24.19 (V8 13.6) para la línea de órdenes.
- **Cómo se carga la página.** Por un protocolo propio, `telekino://`, servido por
  `protocol.handle` en `editor/electron/main.mjs`, con
  `webPreferences { contextIsolation, sandbox }`. Como la respuesta la fabrica el
  proceso principal, **poner cabeceras es trivial**.
- **SharedArrayBuffer.** Con la página como está (sin cabeceras): `crossOriginIsolated
  = false` y **`SharedArrayBuffer` no existe**, tampoco en el worker. Con las
  cabeceras `Cross-Origin-Opener-Policy: same-origin` y
  `Cross-Origin-Embedder-Policy: require-corp` en la respuesta del protocolo:
  `crossOriginIsolated = true`, y un worker bloqueado en `Atomics.wait` se
  despierta con `Atomics.notify` desde la página (medido: 91 ms con un notify a los
  100 ms). `Atomics.waitAsync` existe en ambos casos.
- **JSPI.** `WebAssembly.Suspending` y `WebAssembly.promising` **existen sin
  banderas** en Electron 40, en la página y en un worker. Un módulo de prueba con
  un import suspendido por `setTimeout(50)` devuelve 42 desde `promising`. Cada
  suspensión sobre una promesa ya resuelta cuesta **≈ 2 µs** (2000 vueltas, en un
  worker). En Node 24 **no está sin banderas**: hace falta
  `--experimental-wasm-jspi` (con ella funciona); la CLI tendría que relanzarse con
  esa bandera o esperar a Node 26.
- **Ventanas.** El panel y el diagrama son ventanas distintas y hablan por
  `BroadcastChannel` (`canal`): por él no se puede compartir un `SharedArrayBuffer`;
  los valores se copian en mensajes. Quien lanza el VI es la ventana desde la que
  se pulsa Run.

### Opciones

#### A. Worker con memoria compartida (`SharedArrayBuffer` + `Atomics`)

*Cómo funciona.* El VI corre en el worker, de principio a fin y bloqueando, como
hoy. Una región compartida guarda una ranura por control e indicador (valor,
número de versión y banderas). `panel.leer_*` y `escribir_*` leen y escriben la
ranura con `Atomics`; la página la lee en cada fotograma y pinta. Wait (ms) es
`Atomics.wait(bandera, 0, 0, ms)`, que además despierta antes si Abort lo
notifica. Abort es `worker.terminate()`.

*Compilador.* Casi nada: bucles con `loop`/`br_if`; Wait es un import bloqueante.
*Panel.* Pinta desde la región compartida en `requestAnimationFrame`; al pulsar
un control, escribe la ranura y la marca. *Editor.* Cabeceras COOP/COEP en
`main.mjs`; reservar la región al lanzar Run.

*Pros.* Es el modelo mental más simple: un hilo, código lineal, sin reificar
pilas. Los controles y los indicadores son tiempo real sin mensajes: la página
nunca espera al worker. Abort es inmediato y fiable aunque el bucle no ceda ni
una vez. Latch: el worker hace la lectura con `Atomics.compareExchange(ranura,
1, 0)`, atómica por construcción, sin carrera con el clic.

*Contras.* **No da paralelismo entre bucles**: un único hilo con un Wait
bloqueante detiene a todos los demás, y dos bucles independientes del mismo
diagrama (el caso típico: uno de adquisición y otro de interfaz) se ejecutarían
uno detrás de otro, que no es lo que hace LabVIEW. Para paralelismo real harían
falta varios workers con `WebAssembly.Memory` compartida (hilos de WebAssembly) o
varios módulos, y **WasmGC no se comparte entre hilos**: cadenas, arrays y
clusters (M3, M6) no pasarían de un bucle a otro más que copiándolos. Exige COOP/COEP,
que cierra la página a cualquier recurso de otro origen sin CORP (hoy no carga
ninguno, pero queda como restricción). El valor de un control grande (array) no
cabe en una ranura atómica: hay que pasar a memoria lineal con copia.

#### B. Puntos de cesión: el compilador parte el programa en pasos

*Cómo funciona.* El compilador no emite un `run` que corre hasta el final, sino
tareas reanudables. Cada bucle se convierte en `init()`, `paso()` y `fin()`, con
su estado (shift registers, contador) en globales de WebAssembly; `paso()`
ejecuta una vuelta y devuelve «sigue» o «terminé» (y, para Wait, «duerme n ms»).
Un planificador en JavaScript llama a los pasos de cada tarea por turnos, entre
tick y tick del bucle de eventos. Abort es un indicador que el planificador mira
antes de cada paso.

*Compilador.* Es lo que más pide: **cada estructura se vuelve una máquina de
estados**. Un Wait *a mitad* de una vuelta, un bucle dentro de otro bucle y un
Case con un bucle dentro obligan a guardar en globales o memoria los valores que
siguen vivos tras una cesión (los locales de Wasm no sobreviven), lo que choca
con los valores WasmGC en locales y dificulta la depuración del `.wat`. Una
versión reducida (ceder sólo entre vueltas del bucle más externo de cada tarea)
cabe en el compilador actual, pero entonces un bucle interno sin fin no atiende el
Stop. *Panel.* Los indicadores se escriben en los límites de paso y se envían por
`postMessage` agrupados por tick; los controles llegan entre pasos.
*Editor.* Sin cabeceras ni COOP/COEP.

*Pros.* No depende de ninguna característica nueva del motor: corre en Electron,
Node y cualquier navegador. Paralelismo y Wait salen de la propia
planificación, con tareas independientes y turnos. Abort, y la inspección paso a
paso para una futura depuración con sondas, son naturales.

*Contras.* Es la opción más cara de construir y de mantener, y la más difícil de
acertar con la semántica de LabVIEW: un Wait en medio de una vuelta no retrasa
sólo lo que depende de él, sino que hay que dividir la vuelta en trozos y calcular
qué nodos caen antes y después. Cada estructura nueva (Case, secuencias, subVIs
reentrantes, la futura Event Structure) hay que reescribirla en forma de
máquina. Cada cesión cuesta una vuelta al bucle de eventos (cuatro milisegundos
mínimos con `setTimeout` anidado; con `MessageChannel` o una microtarea, menos,
pero entonces no cede al resto del worker). Una vuelta de bucle de mucho cómputo
sigue sin ser interrumpible, salvo con `terminate()`.

#### C. JSPI: el VI se suspende en los puntos de espera, sin cambiar su forma

*Cómo funciona.* El compilador sigue emitiendo código lineal con `loop`/`br_if`.
Los imports que pueden esperar —`panel.esperar(ms)`, `panel.ceder()`— se
envuelven con `new WebAssembly.Suspending(...)` y la exportación se envuelve con
`WebAssembly.promising(run)`, de modo que `await run()` devuelve una promesa que
se resuelve cuando el VI termina. Dentro, cada vuelta de bucle llama a `ceder()`
(o sólo si han pasado ≥ 8 ms, comprobado con un import `ahora()`, para que la
vuelta normal no pague nada), y Wait (ms) es `esperar(ms)`: un `setTimeout`.
Mientras el VI está suspendido, el worker atiende sus mensajes: los cambios de
control llegan, y los indicadores salen en un mensaje por tick. Abort: la bandera
hace que la promesa de `ceder()` se rechace, lo que deshace el VI en el punto en
que se suspendió; y `worker.terminate()` queda de último recurso para un cálculo
que no cede.

*Paralelismo.* Cada rama independiente del diagrama —cada estructura de nivel
superior sin dependencia de datos con otra— se compila como **una función
exportada propia** (`tarea_k`), y el anfitrión las lanza todas con `promising` y
`Promise.all`: cada una tiene su propia pila suspendible, y se intercalan en cada
`await`. Las que dependen unas de otras (un valor de la primera entra en la
segunda) las encadena el anfitrión con el orden del grafo; los valores que cruzan
de una tarea a otra van por globales exportadas. Es el mismo reparto de B, pero
hecho por el motor, no por el compilador.

*Compilador.* Poco: el cuerpo no cambia; añade la llamada a `ceder`/`esperar` en
la vuelta del bucle y en Wait, y reparte los nodos en tareas por componentes
conexos del grafo (hecho una vez, antes de emitir). *Panel.* Recibe los
indicadores por mensajes cada tick (no hay región compartida); envía los controles
por mensajes, que el worker aplica a un espejo local en cada suspensión.
*Editor.* Sin cabeceras. Para la CLI, relanzar Node con
`--experimental-wasm-jspi` hasta que sea estable en Node.

*Latch.* El espejo local del worker guarda la bandera «pulsado»; la lectura la
consume y manda un mensaje de «vuelve al valor por defecto» al panel. Latch When
Pressed se cumple aunque el clic ocurra entre dos suspensiones porque el mensaje
espera en la cola del worker y se aplica en el siguiente. Latch Until Released se
cumple igual con una segunda bandera que sólo el soltar apaga.

*Pros.* El compilador queda casi tan simple como en A; no hay que reificar la
pila ni partir estructuras. Da paralelismo cooperativo y Wait sin hilos extra, y
sirve a WasmGC (no hay nada compartido). Una suspensión sobre una promesa ya
resuelta cuesta ≈ 2 µs, medido. Funciona en un worker, que mantiene libre la
interfaz y deja `terminate()` para el peor caso. Sin COOP/COEP. Un host de
hardware asíncrono (serie, TCP, VISA a través de IPC) es una promesa más:
`leerSerie()` se suspende hasta que llegan los bytes, que es exactamente lo que
pedía DT-039 (d).

*Contras.* Depende de JSPI, que en Electron 40 está activa pero es reciente: la
API cambió de nombre antes de publicarse y su comportamiento en Node 24 exige una
bandera. Hay que fijar la versión de Electron y poner una prueba que falle si
desaparece. Un cálculo largo entre dos suspensiones congela a *todas* las tareas
(es cooperativo, no preventivo), y los datos de una tarea a otra son globales,
no una cola. Una suspensión no se puede dar en medio de una llamada de WebAssembly
a JavaScript que no esté envuelta con `Suspending`, y no pasa a través de funciones
JavaScript intermedias: cada import que espere debe ser el inmediato.

#### D. Híbrida: JSPI para ceder y Wait, memoria compartida sólo para el panel

*Cómo funciona.* Como C, pero el estado de controles e indicadores se lleva en una
región `SharedArrayBuffer` en vez de mensajes (con COOP/COEP), de modo que el
panel pinta sin esperar a que el worker se suspenda ni a que su cola de mensajes
se vacíe, y el clic en un control se ve en la siguiente lectura aunque el bucle no
haya cedido.

*Pros.* Pantalla fluida con bucles que cedan poco; Latch por `compareExchange`
atómico. *Contras.* Suma las exigencias de C y de A (COOP/COEP y valores compuestos
que no caben en una ranura). Con los cambios de control en un mensaje cada 8 ms
(un tick) la ventaja es pequeña. Se deja como optimización posible sobre C, sin
cambiar el compilador, si un día se mide un problema.

### Cómo encaja cada requisito

| | A. Worker + SAB | B. Puntos de cesión | C. JSPI en worker | D. C + SAB |
|---|---|---|---|---|
| Indicadores en vivo | Región compartida, sin mensajes | Por tick, entre pasos | Mensaje por tick, tras cada cesión | Región compartida |
| Controles en marcha (Stop) | Inmediato | Entre pasos | En cada cesión (≤ 8 ms) | Inmediato |
| Latch (leer y volver al defecto) | `compareExchange` atómico | Espejo del planificador | Espejo del worker + mensaje | `compareExchange` |
| Abort | `terminate()`, siempre | Bandera del planificador (+ `terminate()`) | Rechazo en la cesión (+ `terminate()`) | Igual que C |
| Varios bucles en paralelo | **No** (hilo único) salvo hilos Wasm sin WasmGC | Sí, por planificador, a costa de máquinas de estados | Sí, una tarea por rama | Igual que C |
| Wait (ms) | `Atomics.wait` (bloquea todo) | Estado «duerme», con partición de vueltas | `esperar(ms)` suspendido | Igual que C |
| Host de hardware en Rust | Bloqueante; el hilo se queda parado | Cada E/S es un estado más | Una promesa más: la E/S se suspende | Igual que C |
| Exige COOP/COEP | Sí | No | No | Sí |
| Carga sobre el compilador | Mínima | **Alta** | Baja | Baja |
| Riesgo | El paralelismo no tiene salida | Complejidad y semántica de Wait | Dependencia de JSPI en Electron y Node | Los de C y los de A |

El «modelo de flujo de datos» (que dos bucles sin cable entre ellos corran a la
vez) sólo se resuelve de verdad en B y C: A necesita hilos, y los hilos no se
llevan con los tipos de WasmGC de M3 y M6. Ninguna de las cuatro da paralelismo
preventivo: un bucle cuya vuelta es una sola operación larga bloquea a los otros;
LabVIEW sí los reparte en hilos del sistema, y esa diferencia queda aceptada o
se reabre con hilos más adelante.

### Recomendación

**C: JSPI en un worker, con una tarea por rama independiente, sin memoria
compartida; D queda como mejora medible después.** Quien desarrolla decide.

Razones. (1) Es la única opción que da a la vez el compilador sencillo de A y el
paralelismo cooperativo de B: el cuerpo de un bucle se emite igual que hoy, y la
diferencia está en un `call` al final de la vuelta. (2) Los dos puntos duros de
M4 —Stop en marcha e indicadores vivos— se resuelven en ≤ 8 ms de latencia con
mensajes, que es más fino de lo que el ojo ve en un panel. (3) La E/S de hardware
del paso 4, bloqueante por naturaleza, ya tiene sitio: una promesa. (4) La
verificación de hoy sale bien: JSPI está activa sin banderas en Electron 40, en la
página y en el worker, y con coste de ≈ 2 µs. (5) No exige COOP/COEP, que cierra
la puerta a otros orígenes. Abort queda doblemente cubierto: rechazo en la
cesión y `terminate()`.

Qué se acepta con C: depender de JSPI (se fija la versión de Electron, se prueba
en CI que `typeof WebAssembly.Suspending` es `function`, y B queda como plan B, ya
que sus piezas —tareas y planificador— están a medias hechas en el anfitrión),
que la CLI en Node 24 necesite la bandera y que el reparto sea cooperativo.

### Decisión (2026-10-01)

**C, y el diagrama se ejecuta por clumps, como LabVIEW.** Medido en LabVIEW 2026
Q3 con un While con Stop, un Wait de 500 ms, un túnel de salida y dos Wait de 1000
y 2000 ms fuera del bucle (`capturas-labview/run/r1.png` a `r4.png`):

| Comportamiento | LabVIEW |
|----------------|---------|
| Ramas sin dependencia de datos | Corren a la vez: el bucle cuenta mientras los dos Wait esperan; el de 1000 sale al segundo y el de 2000 a los dos |
| Un indicador | Se pinta cuando le llega el dato, no al acabar el VI |
| Un túnel de salida de un bucle | Da su valor sólo cuando el bucle acaba |
| Stop (Latch When Released) | Se lee en la vuelta siguiente al clic y vuelve solo a FALSE |
| Abort | Para en el acto, a mitad de un Wait; los indicadores se quedan con lo último escrito y lo que faltaba no se escribe |
| Al empezar un Run | Los indicadores conservan el valor del Run anterior |
| Modo Run | La flecha se rellena, Abort se enciende, desaparecen las herramientas de editar y la rejilla del panel |

**El diseño.** El compilador parte el diagrama en clumps
(`nucleo/compilador.mjs`, `partir`): cada nodo que tarda (Wait (ms), Wait Until
Next ms Multiple; después, los bucles, los subVIs y la E/S) va solo en el suyo, y
los instantáneos se agrupan por el conjunto de nodos que tardan de los que
dependen. Un instantáneo corre así en cuanto acaba el último nodo largo del que
depende, que es justo cuando le llegan los datos: lo observable (cuándo se escribe
un indicador, cuándo se lee un control) es lo mismo que si cada nodo corriera por
su cuenta, sin pagar una tarea por nodo. Cada clump es una función exportada
(`c0`, `c1`…); los valores que cruzan de un clump a otro van por globales. El
anfitrión (`nucleo/ejecutar.mjs`, `planificar`) lanza cada clump cuando han
acabado aquellos de los que recibe algo; los largos, con `WebAssembly.promising`,
y sus esperas son importaciones `Suspending`. Un VI sin nodos largos es un solo
clump y corre de un tirón, sin JSPI.

**Hecho:** Timing (Tick Count (ms), Wait (ms), Wait Until Next ms Multiple), el
planificador, las escrituras en vivo (el worker las junta y las manda cuando el VI
cede), Abort (con `terminate()` si en 500 ms no contesta), Latch When Released
(la acción de fábrica de Stop, OK y Cancel, que ahora toman al ponerse), el modo
Run en las dos ventanas y Ctrl+. Probado en `editor/test/ejecucion.test.mjs` y en
el editor real, en Xvfb (`capturas-labview/run/telekino/`).

**Para M4:** un bucle es un nodo largo; su cuerpo se emite en línea y llama a
`ceder` al final de cada vuelta (con umbral de tiempo, para no suspender en cada
una). Si su cuerpo tiene a su vez nodos largos independientes —dos Wait dentro
del mismo While, que en LabVIEW se solapan—, el cuerpo se parte en clumps igual y
la vuelta llama a una importación suspendible que los corre y espera a todos.
Ctrl+M (alternar el modo Run sin ejecutar) queda sin hacer.

### Consecuencias

a. `nucleo/ejecutar.mjs` deja de ser «instanciar y llamar a `run` una vez»: pasa
   a un anfitrión asíncrono con envoltorios `Suspending`/`promising`, un
   planificador de tareas y un canal de mensajes con el panel (valores de
   controles, valores de indicadores, reinicios de Latch, Abort).
b. El compilador emite, por rama independiente, una función exportada, la llamada
   a `ceder` en la vuelta de cada bucle (con umbral de tiempo) y `esperar` en Wait.
   Los valores que cruzan entre ramas pasan por globales exportadas.
c. El panel gana el **modo Run** y el comportamiento de los controles (acción
   mecánica, Latch). El worker del editor se mantiene vivo entre Runs y se
   reinicia sólo si Abort no consigue pararlo.
d. Esta decisión no toca `.qvi`, el esquema, ni el formato: es sólo de ejecución.
e. `nucleo/cli.mjs` y `npm test` lanzan Node con `--experimental-wasm-jspi`
   mientras Node no la traiga estable. Un VI sin esperas corre también sin ella.

### Spike que valida C antes de construir M4

Un script de una tarde, sin tocar el compilador (módulos escritos a mano con el
codificador de `nucleo/`):

1. Un módulo con un While que cuenta, escribe el contador en un indicador cada
   vuelta, llama a `ceder` y termina cuando `leer_bool(stop)` da verdadero.
   Ejecutarlo en el worker del editor con `promising`, con la página pintando el
   contador y un botón Stop que envía un mensaje. **Criterio:** el contador sube a
   la vista a ≥ 30 Hz y Stop lo para en < 50 ms.
2. Dos bucles independientes en dos funciones exportadas (uno con `esperar(100)`,
   otro con `esperar(30)`), lanzadas con `Promise.all`: cada uno mantiene su
   ritmo. **Criterio:** los periodos medidos están a ±15 % de los pedidos.
3. Abort con el bucle sin ceder (`loop` vacío): `terminate()` lo corta y el
   siguiente Run funciona. Y Abort sobre el que sí cede: la promesa se rechaza y
   no queda estado sucio.
4. Un Latch When Pressed simulado: dos clics entre cesiones cuentan como uno; un
   clic entre cesiones no se pierde.
5. Coste: 1 000 000 vueltas con `ceder` condicionado por tiempo frente a sin él.
   **Criterio:** sobrecoste < 10 %.
6. Con el módulo y un `esperar` que devuelva un `fetch` o un IPC al proceso
   principal, comprobar que JSPI aguanta una espera real de hardware simulado.

Si 1 y 2 salen, se acepta C. Si 5 sale mal o JSPI falla en el Electron fijado, se
pasa a B reducido (ceder entre vueltas del bucle más externo de cada tarea).

### Verificación

| Qué | Mecanismo | Estado |
|-----|-----------|--------|
| JSPI disponible en el Electron del proyecto, página y worker | Experimento del 2026-10-01 (`Suspending`/`promising`, 42 devuelto, ≈ 2 µs por cesión) | **Verificado**; falta test en CI |
| `SharedArrayBuffer` sólo con COOP/COEP | Mismo experimento | **Verificado** |
| Ramas en paralelo, indicadores en vivo, esperas en cadena (spike, 2) | `ejecucion.test.mjs`, y en el editor en Xvfb: Wait 1000 y 2000 acaban a los 2 s | **Verificado** |
| Abort sobre un VI que espera (spike, 3) | `ejecucion.test.mjs`: para a los 30 ms de un Wait de 2000 | **Verificado** |
| Latch When Released | `ejecucion.test.mjs` y el Stop en el editor real | **Verificado** |
| Un bucle que cede, su coste y Stop en marcha (spike, 1, 4 y 5) | Con los bucles, en M4 | **Pendiente** |

## DT-041

**Las estructuras (While, For, Case, secuencias) en el modelo del editor y en el
compilador.**

- **Estado:** **Aceptada el 2026-10-01**, al empezar M4. La toma el arquitecto
  del proyecto a petición de quien desarrolla, como DT-040. **Hecho** el núcleo
  de While y For: modelo (`nucleo/grafo.mjs`), tipos, compilación, cesión
  adaptativa y `.qvi` (`editor/test/estructuras.test.mjs`, 13 tests: suma con
  shift register, Stop en vivo, For con N ≤ 0, anidados, paralelos, Abort de un
  bucle infinito, un millón de vueltas en ~10 ms, guardar y abrir).
- **Complementa:** [DT-040](#dt-040) (un bucle es un nodo largo de su ámbito) y
  `spec/02` §ámbitos (el formato del fichero, anidado, no cambia de idea).

### Contexto

El grafo del editor (`nucleo/grafo.mjs`) es plano: `nodos` y `cables`, con un id
por nodo. Sobre esa forma están hechas la selección, el arrastre, los cables con
codos, deshacer, la sincronización de las dos ventanas y la resolución de tipos.
El fichero `.qvi`, en cambio, anida: cada estructura tiene su `body` (o sus
`frames`), con sus propios nodos y cables. En LabVIEW un bucle es un rectángulo
que contiene nodos; los cables que cruzan su borde pasan por **túneles**, los
**shift registers** van en pares en los bordes izquierdo y derecho, y los
terminales de iteración (`i`), de condición y de cuenta (`N`) están dentro.

### Decisión

1. **Plano, con pertenencia.** Una estructura es un nodo más (`while-loop`,
   `for-loop`…) con su tamaño (`tam: { ancho, alto }`). Cada nodo de su cuerpo
   lleva `dentro: <id de la estructura>`; sin `dentro`, está en el diagrama del
   VI. El *ámbito* de un nodo es su `dentro`.
2. **Lo del borde también son nodos**, con `dentro` = la estructura y un sitio en
   su borde (`borde: { lado, pos }`):
   - `tunnel`: un puerto mira **fuera** y otro **dentro**. De entrada, el de fuera
     es su entrada y el de dentro su salida; de salida, al revés.
   - `shift-register-left` y `shift-register-right`, un par (`config.par`): el
     izquierdo recibe el valor inicial desde fuera y da, dentro, el de la vuelta
     anterior; el derecho recibe dentro el de esta vuelta y da fuera el último.
   - `loop-iteration` (`i`, I32) y `loop-condition` (booleano; Stop if True o
     Continue if True) dentro del While; `loop-count` (`N`) en el For, que se
     cablea desde fuera.
   Cada puerto declara en el catálogo su **lado** (`"lado": "fuera"` o
   `"dentro"`): un cable sólo une puertos del mismo ámbito, contando el lado.
   Cablear de un ámbito a otro crea los túneles que hagan falta, como LabVIEW.
3. **Tipos y orden, sin cambiar de forma.** Un túnel o un shift register pasan su
   tipo de un lado al otro; el par de un shift register comparte tipo. El orden
   topológico sigue siendo el del grafo plano: lo de dentro depende de los
   túneles de entrada, y los de salida de lo de dentro.
4. **Compilación jerárquica sobre los clumps.** En su ámbito, una estructura con
   todo lo suyo es **un solo nodo largo** (DT-040): un clump propio, que depende
   de lo que entra por sus túneles y del que dependen los que leen sus salidas.
   Su función emite el bucle de WebAssembly (`loop` / `br_if`) con el cuerpo en
   línea, en orden topológico; los shift registers y los túneles son locales. Al
   final de cada vuelta se gasta una unidad de un **presupuesto**; al agotarse,
   `tiempo.ceder()` (suspendible) mide cuánto tardaron esas vueltas, da el
   presupuesto siguiente para volver a llamarla cada ~1 ms y, cada ~8 ms, se
   suspende para que corran los demás clumps, el panel y Abort. Llamarla en cada
   vuelta costaba ~310 ns (medido); con presupuesto, un millón de vueltas tarda
   ~10 ms. Los túneles de salida dan su valor cuando el bucle acaba.
5. **El fichero no cambia de idea:** `nucleo/qvi.mjs` traduce de plano a anidado
   al guardar y al revés al abrir.

### Consecuencias

a. El editor dibuja la estructura como un rectángulo que se estira, y lo de
   dentro se mueve con ella; meter o sacar un nodo cambia su `dentro`.
b. Dos nodos largos **dentro del mismo cuerpo** (dos Wait, o un Wait y una
   lectura) corren a la vez, como en LabVIEW: un cuerpo (o un marco) con dos o
   más nodos largos se parte en clumps —un *subplan*—, cada uno una función, y
   la estructura llama en cada vuelta a `tiempo.correr_plan`, suspendible, que
   los corre por flujo de datos y espera a todos. Lo que un clump lee de otra
   función pasa por una global, copiada justo donde hace falta (cada salida se
   asigna una vez por ejecución). Probado: 4 vueltas con Wait de 50 y de 30 ms
   tardan ~200 ms, no 320.
c. El `init` literal de los shift registers del esquema del `.qvi` no calca
   LabVIEW (allí el valor inicial se cablea): se enmienda al guardar estructuras.
   *(Hecho: spec/02 §5 enmendada.)*

### Case Structure (2026-10-01)

6. **Marcos en el mismo plano.** El Case guarda sus marcos en `config.marcos`
   (`{ valores: [número | booleano | { min, max }], default }`, en el orden de
   LabVIEW) y el que se ve en `config.activo`. Cada nodo de un marco lleva, además
   de `dentro`, `marco: k`. El selector (`case-selector`) es un nodo del borde que
   se cablea desde fuera. Un túnel de entrada sirve a todos los marcos; uno de
   salida (`case-tunnel-out`) tiene una entrada por marco (`x-0`, `x-1`…) y, con
   `use-default`, las que no se cablean dan el valor por defecto. Un cable no une
   dos marcos distintos. `fijarMarcos` añade, quita y reordena marcos: lo de un
   marco quitado se borra y las entradas de los túneles siguen a sus marcos.
7. **Compilación.** Un Case es largo sólo si algo suyo lo es; si no, corre
   instantáneo en el clump de lo que le rodea. Se emite en línea: túneles de
   entrada, el selector a I32 (un decimal se redondea al par, como la coerción),
   y una cadena de `if/else` con los valores y rangos de cada marco; el Default,
   al final. Roto, como en LabVIEW: un selector numérico sin Default, uno
   booleano sin sus dos marcos, un valor en dos marcos o un túnel de salida sin
   cablear en algún marco sin Use Default If Unwired.
8. **Fichero:** `frames` con `match` y `default` (los dos en un marco «0,
   Default») y su `body`; el selector se cablea a `caso.selector`.

### Flat y Stacked Sequence (2026-10-01)

9. **Como el Case, con todos los marcos corriendo en orden.** `flat-sequence` y
   `stacked-sequence` guardan sus marcos en `config.marcos` (`{}` cada uno) y lo
   de cada marco lleva `marco: k`. Un cable puede ir de un marco a uno
   **posterior** (en la Flat, cruzando el borde entre marcos; en la Stacked, por
   una variable local de secuencia), nunca a uno anterior. Los túneles son los
   del bucle (`tunnel-in`, `tunnel-out`). Cada marco corre entero cuando acaba
   el anterior (`emitirCuerpo`, en un subplan si tiene varios nodos largos). En
   el fichero, `frames` con su `body`.
   **Cuándo sale un dato, comprobado en la VM (2026-10-01):** en una **Flat**, lo
   que sale de un marco sale **al acabar ese marco**: con una Flat de dos marcos,
   el 0 con una constante que sale por un túnel y el 1 con un Wait de 2000 ms, el
   indicador se escribe nada más acabar el marco 0 y la secuencia sigue hasta los
   2 s (`capturas-labview/structures/secuencia-run*.png`). Por eso, para el flujo
   de datos, cada marco de una Flat es un elemento propio (`secuencia#k`),
   encadenado al anterior: un túnel de salida pertenece al marco que lo alimenta
   y uno de entrada al primero que lo lee. La **Stacked** es un solo nodo: sus
   salidas salen al acabar el último marco (de la ayuda de NI, sin comprobar).
10. **El editor de las secuencias (2026-10-01, spec/05 regla 40g).** El ancho de cada
    marco de una Flat va en `config.marcos[k].ancho` (el de la estructura es su
    suma), y en el fichero, en el layout (`frame-widths`): es presentación. Una
    variable local de secuencia no es un nodo: es el cable que va de un marco a uno
    posterior en una Stacked, y el editor lo pinta como las dos mitades de una
    variable local; así el modelo y el compilador no cambian. Cambiar una secuencia de
    forma (Replace with …) conserva los cables.

## DT-042

**Cómo se guardan y se mueven cadenas, arrays y clusters en el VI compilado.**

- **Estado:** **Aceptada el 2026-10-01** por quien desarrolla («igual que
  LabVIEW»), tras estudiar cómo lo hace LabVIEW. Sustituye a la idea de usar
  WasmGC del plan de DT-039.
- **Complementa:** [DT-039](#dt-039), [DT-040](#dt-040), [DT-041](#dt-041).

### Cómo lo hace LabVIEW (documentación de NI y de la comunidad)

1. **No hay recolector de basura.** NI lo dice expresamente; *Request
   Deallocation* «no es un recolector en ningún sentido».
2. **Los búferes son de los nodos, no de los cables,** y viven en el *data space*
   del VI: se reservan al cargarlo y se reutilizan de una ejecución a otra y de
   una vuelta de bucle a otra.
3. **Una cadena es un handle** (puntero a puntero) a un bloque con 4 bytes de
   longitud y los bytes: admite cualquier byte, también el 0. **Un array**, igual,
   con el tamaño de cada dimensión (I32) delante de los datos; el handle 0 es el
   array vacío. **Un cluster** lleva dentro sus escalares y, por handle, sus
   cadenas y arrays.
4. **Copiar sólo cuando hace falta («inplaceness»):** ramificar un cable no
   copia; un nodo escribe sobre el búfer de su entrada cuando nadie más lo
   necesita, y lo decide **el compilador**. El gestor de memoria intenta crecer un
   bloque en su sitio antes de moverlo.

Fuentes: *How LabVIEW Stores Data in Memory* y *In Place Element Structures*
(ayuda de NI), *Deallocating Memory in LabVIEW* (NI Support), los foros de NI y
LAVA (ver la sesión del 2026-10-01).

### Decisión

1. **Memoria lineal, sin recolector.** El módulo exporta su memoria. Al
   principio, el *data space*: una celda de 4 bytes por cada salida de tipo
   cadena, array o cluster con handles (su **handle**: la dirección de la celda,
   que guarda la del bloque). Detrás, el montón.
2. **Bloques como los de LabVIEW:** cadena = `[longitud I32][bytes]`; array =
   `[tamaño de cada dimensión I32][datos]`. Por un cable viaja el handle (I32); el
   bloque puede moverse al crecer sin que el handle cambie.
3. **Un asignador propio en WebAssembly**, por clases de tamaño en potencias de
   dos: `redimensionar` crece en el sitio mientras cabe y, si no, mueve el bloque
   y libera el viejo. Determinista: nada se recoge «más tarde».
4. **Cada nodo escribe en su propio búfer** (su celda del data space), que se
   reutiliza en cada vuelta. Las constantes viven en una zona estática que no se
   escribe nunca. Esto da ya la semántica por valor de LabVIEW.
5. **Inplaceness después:** que un nodo escriba sobre el búfer de su entrada (la
   misma celda) cuando es el último que lo usa, como LabVIEW. Cambia la memoria y
   la velocidad, no los resultados; se añade cuando las cadenas y los arrays
   funcionen.
6. **El panel lee y escribe la memoria directamente:** una cadena se copia con
   `TextEncoder`/`TextDecoder`; un array numérico, como una vista tipada
   (`Float64Array`…). Lo que el usuario escribe se guarda en UTF-8.

### Consecuencias

a. El codificador gana memoria lineal (secciones de memoria y de datos, cargas,
   escrituras, `memory.copy`, `memory.grow`) y funciones internas.
b. Las funciones de cadena que dependen del formato de LabVIEW (Format Into
   String, Scan From String, las de número a cadena) se pueden importar de JS
   sobre la misma memoria.
c. **Clusters (hecho el 2026-10-02):** un bloque plano de tamaño fijo en el data
   space del nodo, con los escalares dentro (alineados a su tamaño), las cadenas
   como celdas de handle y los clusters de dentro en línea; por el cable viaja su
   dirección. Bundle escribe sus campos en su bloque (las cadenas, copiadas);
   Unbundle los lee sin copiar (una cadena sale como la dirección de su celda
   dentro del cluster); un shift register guarda su copia; el cluster por
   defecto es una zona a cero que no se escribe nunca. El panel lo lee y lo
   escribe campo a campo con la disposición que da el compilador
   (`editor/test/clusters.test.mjs`). Comparar clusters, todavía no: da un error
   de compilación con su motivo.
d. **Arrays de una dimensión (hecho el 2026-10-02):** el bloque
   `[n I32][4 de relleno][elementos]`, para que un DBL quede alineado; cada
   elemento con su tamaño de LabVIEW (U8 un byte, I16 dos, DBL ocho, booleano
   uno) y, si es una cadena, un cluster o un array, por referencia (su celda o su
   bloque dentro del array). `nuevo_array(celda, n, tam, ref)` crece el bloque y
   pone a cero lo nuevo de un array por referencia. Hechos Array Size, Index
   Array, Build Array (elementos y, mezclados o con Concatenate Inputs, arrays),
   Initialize Array, Array Subset, Reverse 1D Array, Array Max & Min, Search 1D
   Array, Add/Multiply Array Elements, And/Or Array Elements, constantes y el
   panel, y el **autoindexado** de los bucles: un túnel de entrada indexado da su
   elemento en cada vuelta y un For sin N da tantas vueltas como el array más
   corto; uno de salida indexado construye el array (`editor/test/arrays.test.mjs`).
   **Actualización del 2026-10-02:** Replace Array Subset, Insert Into Array, Delete From Array, Sort 1D Array, Rotate 1D Array, Split 1D Array e Increment/Decrement Array Element son importaciones de JavaScript (módulo `arr` de `.wasm`, `a_*`) que leen y reescriben los bytes de los elementos con `nuevo_array`; no tocan el asignador. **Todavía no:** los arrays de 2 dimensiones (Build Array de varios arrays sin
   Concatenate Inputs da un error con su motivo) y la *inplaceness* (§5).
e. El data space vive lo que viva la instancia del módulo. Para que un shift
   register sin inicializar conserve su valor entre ejecuciones, como en
   LabVIEW, la instancia tendrá que sobrevivir entre Runs.

### Actualización 2026-10-01: las funciones de String (M3)

Las funciones de cadena que dependen del formato de LabVIEW son, como dice la
consecuencia b, **importaciones de JavaScript** (módulo `cad` del `.wasm`) que leen
los handles de entrada de la memoria y escriben el resultado en la celda del nodo
con `ex.redimensionar`, como `panel.leer_cad`: `sub`, `mayus`, `minus`, `invertir`,
`rotar`, `recortar`, `reemplazar`, `buscar` (+ `extra`), `cmp`, `dec`, `hex`, `oct`,
`frac`, `exp`, `eng` y las cuatro `leer_*` (`nucleo/ejecutar.mjs`, objeto `CADENAS`,
que son funciones puras sobre «cadenas binarias»: un carácter de JavaScript por
byte, así que un byte >127 llega intacto). Se quedan en WebAssembly String Length,
Concatenate Strings (N entradas, una sola `redimensionar` y `memory.copy`), las
constantes (zona estática), las comparaciones de carácter y Empty String/Path?. Un
nodo que da dos cadenas (Replace Substring) o una cadena y números (Search and
Replace String, los `… String To Number`) usa una celda por cadena y un escalar de
paso (`cad.extra()`), porque un import sólo devuelve un valor.

- Los números llegan a Number To … String como `f64` (más los bits de su tipo, para
  el complemento a dos de un hexadecimal negativo): un I64 o U64 de más de 53 bits
  pierde precisión.
- El separador decimal del sistema es una opción del ejecutor
  (`opciones.separador`), que el worker del editor recibe de la página; sin ella, el
  punto. Sólo lo usan las funciones con `use system decimal point`.
- Una cadena **no se copia al cablear**: dos nodos que leen la misma salida leen
  el mismo handle. Select con cadenas devuelve el handle de la rama elegida.
- No se tocó el asignador, la memoria ni las celdas (nada cambia en `memoria.mjs`).

## DT-043

**El cluster de error: cómo viaja, cómo lo tratan las funciones y qué pasa si
nadie lo cablea.**

- **Estado:** **Aceptada el 2026-10-02**, al empezar M6, a petición de quien
  desarrolla. Sustituye a los niveles 1 y 2 de DT-029 y a la §8 de spec/04.
- **Se apoya en:** [DT-042](#dt-042) (clusters en memoria) y lo medido en
  LabVIEW 2026 Q3, [`../referencia/errores-labview.md`](../referencia/errores-labview.md).

### Decisión

1. **El tipo `error`** es el cluster `{ status: booleano, code: I32, source:
   cadena }`, en ese orden: un cluster de DT-042 con nombre propio. El cable se
   pinta como en LabVIEW (amarillo con trazos negros, 3 px, borde oliva).
2. **Paso del error.** Un bloque del catálogo puede declarar `error in` y `error
   out`. El compilador envuelve su trabajo:
   - `status` TRUE a la entrada: **no trabaja**; sus salidas dan el valor por
     defecto de su tipo y `error out` es **el mismo cluster**, sin tocar.
   - Si no (sin error o con un aviso, FALSE con código ≠ 0): trabaja; si falla,
     `error out` es su error, con `source` = «`<función> in <VI>`» + `<APPEND>` +
     el detalle; si no falla, pasa el que entró (el aviso sigue su camino).
3. **Manejo automático de errores**, activo de fábrica y desactivable por VI
   (VI Properties ▸ Execution): si el `error out` de un nodo queda sin cablear y
   después de correr lleva `status` TRUE, el VI se detiene en ese punto y el
   editor saca el diálogo modal de LabVIEW («Error N occurred at …», «Possible
   reason(s):», Continue / Stop). Es una importación suspendible: el VI espera la
   respuesta; Stop lo aborta. Con `error out` cableado no hay diálogo.
4. **Funciones:** Clear Errors, Merge Errors (los errores antes que los avisos;
   en cada clase, el primero de arriba; un código 0 con FALSE no cuenta), Simple
   Error Handler (su diálogo propio, con OK), Error Cluster From Error Code,
   Explain Error y la constante de error.
5. **Los textos de los errores son nuestros.** Los de LabVIEW están en ficheros
   de NI de su instalación: no se copian (como las capturas, DT-035 §8). Se usan
   los **códigos** de LabVIEW (son datos: 7 es «fichero no encontrado») con un
   texto redactado en Telekino, en `nucleo/errores.mjs`, con la misma estructura
   («Possible reason(s):», varias razones separadas por `=====`, el párrafo de un
   código sin definir).
6. **Errores son valores, no excepciones.** Viajan por el cable como cualquier
   cluster; las excepciones de WebAssembly no se usan para esto.

### Consecuencias

a. Las funciones de String que en LabVIEW llevan `error in`/`error out` los
   ganan. La E/S de hardware y de ficheros nacerá con ellos.
b. El panel gana los controles Error In y Error Out y el editor, sus dos
   diálogos (el automático y el de Simple Error Handler).
c. spec/04 §8 se reescribe: deja de ser «cualquier error para el VI».

