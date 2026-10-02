# Calcar LabVIEW módulo a módulo

> Plan de trabajo vivo. Empieza el 2026-09-30, cuando el editor ya construye,
> guarda, abre y ejecuta un VI. Sustituye, para lo que viene, a la hoja de ruta
> de [`00-plan-provisional.md`](00-plan-provisional.md) §7.1, que queda cerrada.

## 0. Cómo se sigue en una sesión nueva

Cuando quien desarrolla diga «sigue»:

1. Leer este documento: el §2 (dónde estamos) y el §4 (qué toca). Se sigue por
   **el primer paso sin marcar del módulo en curso**.
2. Para capturar LabVIEW, el método está en
   [`../referencia/capturar-labview.md`](../referencia/capturar-labview.md):
   `win11 encender`, `herramientas/vmqmp.py foto|clic|arrastrar|tecla|texto`.
   Lo que no se ha visto o probado en LabVIEW no se escribe de memoria.
3. Al cerrar un paso: tests en verde (`npm test` en `editor/`), marcarlo aquí con
   la fecha y actualizar el §2. Commit sólo cuando se pida, sin coautoría.
4. Si el paso pide una decisión que no está escrita, se propone y se pregunta
   antes de seguir: no se decide a mitad de camino.

## 1. La filosofía

- **Se calca LabVIEW 2026 Q3, uno a uno** (DT-035): ventanas, paletas, menús,
  nombres, orden y comportamiento. Lo que no está hecho se ve igual, en gris, y
  dice por qué. Si la spec y LabVIEW discrepan, gana LabVIEW y se corrige la spec.
- **Todo se compila a WebAssembly puro** (DT-039): el núcleo en JavaScript
  (`nucleo/`), un codificador propio, sin intérprete. El `.qvi` guarda sólo el
  diagrama; el `.wasm` vive en memoria.
- **Tecnologías web** (DT-037): el editor es una página en Electron. Rust, sólo
  para el host de hardware.
- **Se trabaja por módulos**, y un módulo no se da por terminado hasta que cumple
  todo el §3. Primero lo que hace falta para programar (tipos, funciones,
  estructuras); después lo que organiza programas (subVIs, proyectos, clases).

## 2. Dónde estamos (2026-10-02)

**El circuito completo funciona:** se construye un VI, se guarda en `.qvi`, se
abre igual y Run lo compila a WebAssembly y lo ejecuta **por flujo de datos, como
LabVIEW** (DT-040): las ramas independientes corren a la vez, cada indicador se
pinta cuando le llega el dato, Abort para en el acto y el panel pasa a modo Run.
Desde el 2026-10-01 también **con bucles**: el While y el For se colocan, se
estiran y se cablean en el diagrama, y el compilador los corre (DT-041).
291 tests en verde.

| Pieza | Estado |
|-------|--------|
| Ventanas del VI (Front Panel, Block Diagram) | Calcadas; menús: sólo File tiene contenido (Open, Save, Save As, Exit hechos). Barra: Run, Abort y Enter Text hechos; en modo Run, la barra de LabVIEW (flecha rellena, sin herramientas de editar) |
| Paleta Functions ▸ Programming | Numeric: 32 funciones puestas y cableables, más Conversion (13), Data Manipulation (9) y Math & Scientific Constants (17). Boolean: 16. Comparison: 16 de 29 (las doce comparaciones, Select, Max & Min, In Range and Coerce y Not A Number?), con sus menús; el resto, en gris. Timing: 3 de 15 (Tick Count (ms), Wait (ms), Wait Until Next ms Multiple). Structures: 4 de 16 (For Loop, While Loop, Case Structure y Flat Sequence Structure), con sus huecos en su sitio. **String: 27 funciones y constantes hechas** (con Number/String Conversion y Additional String Functions; el resto, en gris). **Dialog & User Interface: 5 de 23** (Simple Error Handler, Clear Errors, Merge Errors, Error Cluster From Error Code y Error Cluster Constant). Las demás categorías, huecos |
| Paleta Controls ▸ Modern | Numeric Control y Numeric Indicator hechos, **String & Path: String Control y String Indicator (3 en gris)**, **Data Containers: Error In y Error Out (6 en gris)**, y Boolean: 10 de sus 13 controles (Push Button, Round/Square LED, interruptores, deslizadores, OK, Cancel, Stop); Rocker, Vert Rocker y Radio Buttons, huecos. 19 controles de Numeric y 10 carpetas, huecos |
| Edición del diagrama | Colocar, mover, cablear (también en rama desde otro cable), codos, selección, borrar, deshacer, constantes editables, Compound Arithmetic completo, View As Icon, etiquetas. **Estructuras** (M4, spec/05 regla 40e): While Loop y For Loop colocados con dos clics o arrastrando un rectángulo, dibujados a 1:1 con sus terminales «i», condición y «N», túneles y shift registers pegados al borde; se mueven con lo de dentro, se estiran por sus ocho asas, un nodo soltado dentro o fuera entra o sale, un cable de un ámbito a otro crea sus túneles, y sus menús (Add Shift Register, Stop if True y Continue if True); Case Structure (regla 40f: marcos, selector, túneles, menús); **Flat y Stacked Sequence** (regla 40g): borde de película a 1:1, marcos de ancho propio, cable entre marcos por túneles en los separadores, selector y variables locales en la Stacked, Add/Delete Frame y Replace |
| Edición del panel | Colocar controles, etiquetas en los dos lienzos, valor escrito y con las flechas, borrar sincronizado con el diagrama. Un clic en el cuerpo de un booleano lo acciona, como en LabVIEW (spec/05 regla 40c); clic derecho sobre un booleano abre su menú, con Mechanical Action. En modo Run sólo se accionan los controles |
| Paleta Array / Data Containers | **Functions ▸ Programming ▸ Array**, capturada entera (34 elementos en 5 columnas, con la ayuda contextual de cada uno): 17 hechos (los de una dimensión) y el resto en gris con su motivo. **Controls ▸ Modern ▸ Data Containers ▸ Array** hecho (control e indicador con índice y elementos visibles, editables), constante de array en el diagrama y túneles indexados con su menú |
| Tipos | DBL, SGL, enteros de 8 a 64 bits con y sin signo, booleano y **cadena** (también en el panel: controles e indicadores), con coerción (DT-038) y el tipo lógico de Boolean; constantes, controles e indicadores cambian de representación con el menú Representation. **Arrays de una dimensión** (DT-042 d, con su control, indicador y constante); sin 2D; los clusters, sólo en memoria (DT-042); el **cluster de error** (DT-043) con su cable, controles, constante y diálogos en el editor |
| `.qvi` | Lectura y escritura con round-trip exacto (`nucleo/qvi.mjs`) |
| Compilador | Numeric (con Conversion, Data Manipulation, constantes, Enum, Ring, Range Limits y Expression Node), Boolean, Comparison y Timing sobre escalares, controles e indicadores numéricos y booleanos (`nucleo/compilador.mjs`). El diagrama se parte en clumps y corre por flujo de datos con JSPI (`nucleo/ejecutar.mjs`, DT-040). `nucleo/cli.mjs run|wat|check` |
| Ejecución | Indicadores en vivo, ramas en paralelo, Abort (botón y Ctrl+.), Latch When Released (Stop, OK y Cancel) y modo Run en las dos ventanas; While y For con shift registers y túneles (Last Value), sobre los clumps. Falta que cada vuelta ceda y que dos esperas del mismo cuerpo se solapen |

**Bloques del catálogo que el compilador aún no emite:** arrays (`arr-*`, `build-array`,
`index-array`, `array-size`, `array-subset`, `add/multiply-array-elements`,
`and/or-array-elements`, `number-to-boolean-array`, `boolean-array-to-number`),
clusters (`bundle`, `unbundle`, `cluster-*`),
`subvi` y TCP.

## 3. Cuándo está terminado un módulo

Un módulo —una subpaleta de Functions con su subpaleta de Controls, o una pieza
como las estructuras— está terminado cuando:

1. **Capturado en LabVIEW:** sus paletas y subpaletas, el nombre de cada
   elemento, los terminales de cada función (ayuda contextual), su aspecto en el
   diagrama y los menús de clic derecho de cada clase de nodo.
2. **Declarado en el inventario:** todo lo que LabVIEW enseña, cada cosa con su
   veredicto; lo hecho, con su test.
3. **En el catálogo:** cada bloque con sus terminales, sus tipos y su polimorfismo.
4. **En el editor:** se pone, se cablea, se edita y sus menús hacen lo que hacen
   en LabVIEW; sus controles e indicadores funcionan en el panel.
5. **Compilado:** cada función se emite a WebAssembly y da **lo mismo que
   LabVIEW**. Donde haya duda (desbordamientos, redondeos, casos límite), se
   construye el mismo VI en LabVIEW, se ejecuta y se compara el resultado.
6. **Guardado:** lo nuevo entra en el `.qvi` y sale igual (round-trip).
7. **Probado y escrito:** tests de todo lo anterior; reglas nuevas en `spec/`.

## 3b. Prioridad: primero un lenguaje que programe (decidido 2026-10-01)

Antes de pulir cada módulo, se busca un **lenguaje visual básico completo**: que
con lo hecho se pueda escribir un programa de verdad —datos, decisiones y
bucles— y ejecutarlo. Lo que sólo ahorra clics o completa menús se aplaza.

Orden de trabajo, que sustituye al de los módulos mientras dure:

1. **Lo básico de Numeric**: las subpaletas Conversion y Data Manipulation, las
   constantes de Math & Scientific Constants, Enum, Ring, Range Limits y
   Expression Node (M1).
2. **Boolean de verdad**: controles e indicadores booleanos en el panel y sus
   terminales en el diagrama, con la acción mecánica (M2).
3. **Comparison** sobre números y booleanos (M5, sin cadenas todavía). *Hecho el 2026-10-01.*
4. **Estructuras**: While Loop y For Loop con shift registers, y Case
   Structure (M4). La decisión de cómo se ejecuta mientras corre ya está
   tomada (DT-040, 2026-10-01). *While y For hechos en el editor el 2026-10-01;
   falta el Case.*
5. **String y Array/Cluster** (M3 y M6). La decisión técnica ya está tomada
   (DT-042: memoria lineal, no WasmGC). *String hecho el 2026-10-01; falta
   Array/Cluster.*

**Aplazado**, sin olvidarlo: Create ▸ Constant / Control / Indicator y Change to
… (capturado a medias, ver M1), el conmutador *Adapt To Entered Data*, los
menús de clic derecho del panel y los 19 controles que faltan de Numeric.

## 4. Los módulos, en orden

### M1 — Numeric, entero

- [x] Menú **Representation** de constantes, controles e indicadores: cambiar
  entre I8…U64, SGL y DBL, con el color y la coerción que corresponden.
  *(2026-10-01.)* La rejilla de 15 iconos, capturada en LabVIEW; EXT, FXP y los
  complejos van en gris (DT-038 §5). El valor se redondea al par y se satura;
  controles e indicadores llevan su representación al `.qvi` y al compilador.
  Queda aparte: el menú de clic derecho del *panel* (último paso de M1), el
  conmutador *Adapt To Entered Data* (hoy siempre activo) y comprobar en LabVIEW
  la saturación entre enteros y cuántas cifras enseña una SGL (3,7 salió como
  «3,700000047684»).
- [ ] **Create ▸ Constant / Control / Indicator** sobre un terminal, y **Change
  to Control / Indicator / Constant**.
  *Capturado a medias (2026-10-01), sin implementar.* En una función (Add), el
  clic derecho da el mismo menú en un terminal de entrada, en el cuerpo y en la
  salida; no hay menú por terminal. Su submenú **Create** trae: Constant,
  Control, Indicator, Channel Writer…, | All Controls and Indicators, All
  Constants (`numeric-funcion-create.png`). **Create ▸ Control** sobre Add creó
  un control DBL a la izquierda, cableado a la entrada `x`, con la etiqueta «x»
  en edición (`numeric-funcion-create-control.png`). Repetido, creó otro control
  etiquetado «x+y» —el nombre de la salida— y sin cablear: *no se sabe a qué
  terminal apunta Create cuando el clic no es sobre un terminal*. Falta capturar
  Constant e Indicator, All Controls and Indicators / All Constants, y Change to
  Control / Indicator / Constant (qué pasa con el panel y con los cables).
- [x] Subpaleta **Conversion** (To Byte Integer … To Double Precision Float, y
  el resto que enseñe): capturar, catálogo, compilar. *(2026-10-01.)* La
  subpaleta entera, 27 elementos en 4 columnas. Hechas las 10 conversiones
  numéricas (terminales `number` → «32bit integer», «double precision float»…,
  del Context Help) y las tres de Boolean que también viven ahí; EXT, FXP y los
  complejos, `todo` como todo lo demás (antes `never`, DT-038 §5; reabierto el
  2026-10-01 sin decidir cómo): Coerce To Type, To Time
  Stamp, cadenas/bytes, unidades, colores y Enum to Array of Enums. Redondea al
  par y satura al salir de float a entero; entre enteros se conservan los bits
  bajos, **sin comprobar en LabVIEW**. Su menú de clic derecho trae filas que
  la función normal no tiene (*Conversion Palette*, *Replace Conversion*;
  `numeric-menu-conversion.png`): sin declarar.
- [x] Subpaleta **Data Manipulation** (Split Number, Join Numbers, Rotate,
  Logical Shift, Swap Bytes…): capturar, catálogo, compilar. *(2026-10-01.)* 13
  elementos en 4 columnas; hechos 9: Mantissa & Exponent, Rotate Left/Right With
  Carry, Logical Shift, Rotate, Split Number, Join Numbers, Swap Bytes y Swap
  Words, con los terminales del Context Help. Pendientes (`todo`): Type Cast,
  Flatten To String, Unflatten From String (esperan al tipo cadena, M3) y Byte
  Array Checksum.vi. Los tipos del catálogo ganan `entero`, `min`/`max`,
  `defecto`, `mitad` y `doble`. **Comprobado en LabVIEW:** el menú de clic
  derecho del nodo (*Data Manipulation Palette* en vez de *Conversion Palette*),
  y que un Split Number sin cablear es de enteros (azul) con U16 en sus salidas,
  es decir, de U32. **De la ayuda de NI, sin comprobar en la VM:** Split Number
  da enteros sin signo de la mitad de bits y admite 16, 32 y 64; Join Numbers
  admite 8, 16 y 32; Mantissa & Exponent da mantisa y exponente con la
  representación del número. **Sin comprobar:** el tipo por defecto de Rotate,
  Logical Shift y Rotate With Carry sin cablear (puesto I32, y y I16), qué hace
  Logical Shift con un y fuera del ancho (aquí, cero), y la mantisa de un
  subnormal.
- [x] Subpaleta **Math & Scientific Constants**: capturar y compilar.
  *(2026-10-01.)* 17 constantes DBL en 4 columnas, con nombre, símbolo y valor de
  su ayuda contextual (`nucleo/constantes.mjs`): π y sus derivados, e, los
  logaritmos y las físicas (h, e, c, G, N_A, R∞, R). Se pintan en el diagrama
  como cajas con su símbolo.
- [~] **Enum** y **Ring**: el tipo enum (como U16 al convertir, DT-038), su
  constante editable y su compilación. *(2026-10-01.)* Compilan: `enum-const`
  y `ring-const` emiten su valor como U16, y el compilador admite el tipo enum.
  **Falta** la edición: el diálogo *Edit Items…* y el desplegable para elegir
  valor, que no están capturados (sin ellos, una constante enum o ring nueva no
  tiene elementos). Se retoma con los controles de Ring & Enum.
- [x] **Range Limits For Type** y **Expression Node** (analizar la expresión y
  compilarla). *(2026-10-01.)* Range Limits da los límites del tipo cableado;
  comprobado en LabVIEW que con un DBL el máximo es +Inf y el mínimo −Inf (un
  enum da su último valor, según su ayuda; SGL, por simetría). Expression
  Node: la expresión se escribe dentro del nodo (24 × 17 px con «x», medido en
  LabVIEW), con doble clic; una sola variable, con el nombre que se quiera
  (`nucleo/expresion.mjs`). **Comprobado en LabVIEW** (2026-10-01, regla 2h de
  `spec/03`): la sintaxis es la de C, con `**` de potencia y `^` de o
  exclusivo (sólo con enteros: con un DBL, *Integer type required*); `%`, `mod`
  y `rem` truncan; las 39 funciones de su ayuda contextual, también las de dos
  argumentos (max, min, mod, rem) y rand(); con un entero se calcula en DBL y se
  redondea al par. Sus terminales se llaman `input` y `output`, y Create sobre
  el nodo crea controles «Numeric N», no con el nombre de la variable. Su menú
  de clic derecho, capturado y sin declarar: Visible Items, Help, Examples,
  Description and Tip…, Add Breakpoint, Numeric Palette, Create, Replace, Remove
  and Rewire, Properties. **Sin hacer:** la coma como operador,
  comparaciones y lógicos (sin comprobar si LabVIEW los admite) y `sizeOfDim`,
  que espera a los arrays.
- [ ] **Controls ▸ Numeric**: los 19 controles que faltan (deslizadores, mandos,
  diales, medidores, depósito, termómetro, barras). Time Stamp espera al tipo
  timestamp: se declara pendiente con su motivo.
- [ ] Menús de clic derecho del panel para controles numéricos (capturar).
- Fuera por decisión: complejos y punto fijo (DT-038 §5). Add/Multiply Array
  Elements se compilan en M6, cuando haya arrays.

### M2 — Boolean, entero

- [x] **Controls ▸ Boolean**: botones, interruptores y LED, con su **acción
  mecánica** (Switch/Latch When Pressed/Released…), capturada en LabVIEW.
  *(2026-10-01.)* Subpaleta de 13 elementos en 3 columnas, capturada con sus
  nombres: Push Button, Rocker, Vert Rocker, Round LED, Horizontal Toggle
  Switch, Vertical Toggle Switch, Square LED, Slide Switch, Vertical Slide
  Switch, OK Button, Cancel Button, Stop Button, Radio Buttons. Hechos 10 (los
  LED son indicadores; el resto, controles); Rocker y Vert Rocker esperan a
  que una etiqueta pueda nacer oculta y Radio Buttons, al cluster. Menú de
  clic derecho del panel y del terminal capturados, con la rejilla de
  **Mechanical Action**: de fábrica es Switch When Pressed (Push Button,
  interruptores, deslizadores), y Latch When Released en OK, Cancel y Stop.
  Sólo Switch When Pressed se puede elegir; las otras cinco, en gris
  (`acciones-mecanicas`). Los dibujos de los diez controles se compararon con
  las capturas a 1:1, apagados y encendidos (sección 5 de `capturar-labview.md`),
  y llevan sus medidas en `glifos.mjs`; los toggles son los que más se alejan
  (su sombra y su perspectiva son un mapa de bits en LabVIEW).
- [x] Terminales booleanos en el diagrama (`bool-control`, `bool-indicator`) y su
  compilación: el panel lee y escribe booleanos. *(2026-10-01.)* Terminal verde
  con «TF» (icono y compacto), cableable a las funciones de Boolean; `.qvi` con
  `style` y `mechanical-action`; el booleano viaja como i32 0/1 y Run enseña el
  LED encendido o apagado.
- [x] Modo Run del panel y Latch *(2026-10-01, DT-040)*. Comprobado en LabVIEW
  que en modo edición un clic en el cuerpo de un booleano **sí** lo acciona (sobre
  su texto lo edita y en su borde lo selecciona; spec/05 regla 40c), al
  contrario de lo que se había apuntado. Latch When Released hecho: Stop, OK y
  Cancel nacen con ella y vuelven solos a FALSE al leerse. Modo Run en las dos
  ventanas (regla 40d). Sin hacer: Ctrl+M y las otras cuatro acciones.
- [ ] Capturar el menú de Stop/OK/Cancel (lleva además *Release Text*), la
  etiqueta oculta de los Rocker y el menú del terminal de un indicador.
- [x] Medida de los terminales del panel *(2026-10-01)*: a 1:1 el de icono
  mide 38 × 38 px y el compacto, 32 × 16, en Numeric y en Boolean, control e
  indicador (`MEDIDAS_TERMINAL_PANEL`; capturas `boolean-terminales-icono.png`,
  `boolean-terminal-compacto.png` y `boolean-terminal-compacto-indicador.png`).
  El cable sale por la punta de la flecha, a 19,5 px de arriba (icono) o 8,5
  (compacto). Pendiente: el interior de un terminal numérico (casilla e
  incrementador) sigue siendo el de la captura al 150 %, sólo desplazado.
- [ ] Menú de la constante booleana y el de las funciones lógicas (capturar).
- Las funciones sobre arrays de booleanos se compilan en M6.

### M3 — String

- [x] **El tipo cadena en WebAssembly** *(2026-10-01)*: DT-042 (bloques
  `[longitud][bytes]` en memoria lineal, un búfer por nodo, sin recolector) y su
  actualización: las funciones que dependen del formato de LabVIEW son importaciones
  de JavaScript sobre la misma memoria.
- [~] **Functions ▸ Programming ▸ String** *(2026-10-01)*: capturada entera
  (`capturas-labview/string/`: 28 elementos en 5 columnas; Number/String Conversion,
  12 en 7 columnas; Additional String Functions, 13 en 4; Path/Array/String
  Conversion, 6 en 4; Flatten/Unflatten String, 9 en 2; con la ayuda contextual de
  cada una) y declarada en el inventario. **Hechas (27):** String Length, Concatenate
  Strings (expandible), String Subset, Trim Whitespace.vi, Replace Substring, Search
  and Replace String, To Upper Case, To Lower Case, String Constant y las seis
  constantes fijas, Rotate String, Reverse String, Number To Decimal / Hexadecimal /
  Octal / Fractional / Exponential / Engineering String, y Decimal / Hexadecimal /
  Octal / Fract-Exp String To Number. **Comprobado en LabVIEW** (reglas 21b–21f de
  `spec/04`, pruebas en `capturas-labview/string/prueba-*.png`): String Subset y
  Replace Substring con offsets y longitudes fuera de rango, Search and Replace String
  (primera, todas, sin distinguir mayúsculas, offset, cadena vacía), Number To
  Decimal / Hexadecimal / Fractional / Exponential / Engineering String (redondeo al
  par, anchos, ceros del hexadecimal, exponente sin ceros), Decimal y Fract/Exp
  String To Number (blancos, signo, saturación, `1,5` da 1) y las comparaciones de
  cadenas (byte a byte). **En gris** (con su motivo en el inventario): Normalize End
  Of Line, Match Pattern y Match Regular Expression (expresiones regulares), Scan
  From String, Format Into String, Format Value y Scan Value (el diálogo Edit Format
  String y entradas que crecen), Format Date/Time String (time stamp), Build Text
  (Express VI), Spreadsheet String To Array y Array To Spreadsheet String (arrays), las
  funciones de Additional String Functions con arrays o expresiones regulares y las
  carpetas Path/Array/String Conversion (rutas) y Flatten/Unflatten String.
  **Sin comprobar en LabVIEW:** el orden de `location` de Trim Whitespace.vi, Replace
  Substring con offset igual a la longitud y con length negativo, Octal String To
  Number y Hexadecimal String To Number (prefijos), el redondeo de un DBL en Number To
  Decimal String (el control creado era I32), el formato de Number To Octal String, y
  la constante End Of Line, que en Windows es CR LF (aquí, LF).
- [x] **Comparison con cadenas** *(2026-10-01)*: Equal?, Not Equal?, Greater?, Less?,
  Greater Or Equal?, Less Or Equal? y Select aceptan cadenas (spec/03 regla 2j);
  hechas Empty String/Path?, Decimal Digit?, Hex Digit?, Octal Digit? y White Space?.
  Siguen en gris Printable? y Lexical Class (sin medir qué bytes cuentan).
- [x] **Controls ▸ Modern ▸ String & Path** *(2026-10-01)*: capturada (5 elementos en 3
  columnas) y hechos String Control y String Indicator, escribibles en el panel (en
  edición y en modo Run) con Intro como salto de línea; Combo Box, File Path Control y
  File Path Indicator, en gris. **En gris:** los modos de visualización del control
  (`\` Codes, Password, Hex Display) y sus menús de clic derecho, sin capturar.
- [x] **Constante de cadena editable en el diagrama**, de varias líneas *(2026-10-01)*:
  15 × 19 px vacía y 22 × 34 con dos líneas, medidas en LabVIEW; recién soltada queda
  lista para escribir; Intro baja de línea, se confirma con Enter Text o un clic
  fuera. Un VI con cadenas se guarda, se abre y corre (`qvi.test.mjs`).

### M4 — Estructuras: secuencias y bucles

- [~] **Flat Sequence** y **Stacked Sequence** *(2026-10-01)*: capturadas en la VM
  (`capturas-labview/structures/secuencia-*.png`: el borde de película, los marcos
  con sus anchos, el cable entre marcos, el selector y la variable local de la
  Stacked, y los menús de las dos) y hechas en el editor (spec/05 regla 40g), con
  el borde cotejado píxel a píxel: se colocan, se estiran por sus marcos de los
  extremos, un nodo cae en el marco que tiene debajo, Add Frame After/Before,
  Delete This Frame y Replace with Stacked/Flat Sequence funcionan, y una secuencia
  hecha con el ratón se compila y se ejecuta. Los anchos de los marcos van en el
  `.qvi` (`frame-widths`). **Medido en LabVIEW, y distinto del núcleo:** el túnel de
  salida de una Flat da su valor al acabar el marco de donde sale, no al acabar la
  secuencia (DT-041 §9). **Falta:** Add Sequence Local y cablear en una Stacked con
  el ratón (hoy sólo se ven los cables que vienen de una Flat o de un fichero),
  Duplicate Frame, Show Frame y Make This Frame, Remove Sequence, Replace with
  Timed Sequence o Case, Auto Grow, túneles en el borde de arriba y de abajo, y
  corregir el núcleo.
- [~] **While Loop** y **For Loop**: terminal de iteración, condición, count,
  túneles y **shift registers**. Compilación con `block`/`loop`/`br_if`.
  *(2026-10-01.)* Capturados en LabVIEW (`capturas-labview/structures/`: la
  subpaleta de 16 elementos, los dos bucles a 1:1 con su borde, terminales,
  túneles, shift register, selección y los menús de cada nodo del borde) y hechos
  en el editor, con las medidas cotejadas píxel a píxel (spec/05 regla 40e): se
  colocan con dos clics, arrastrando o con un clic (48 × 48), se mueven y se
  estiran, un nodo soltado dentro o fuera entra o sale, los cables crean túneles
  al cruzar, y Add Shift Register, Stop if True y Continue if True funcionan; un
  bucle hecho con el ratón se compila y se ejecuta. La subpaleta Structures
  entera está en el inventario. El núcleo (DT-041): modelo plano con `dentro`,
  tipos, compilación en línea dentro de su clump, cesión adaptativa y `.qvi`
  anidado con round-trip exacto (`editor/test/estructuras.test.mjs`); el ejemplo
  `while-loop-suma` da 45 en el editor y en la línea de órdenes. **Falta:** los modos Indexing, Concatenating y
  Conditional del túnel (arrays, M6), los shift registers apilados, el terminal de
  condición del For, Auto Grow y que LabVIEW aparta un bucle que se solapa con
  otro; Remove, Replace y Remove and Rewire; Visible Items; túneles en el lado
  contrario; y **sin comprobar en LabVIEW**: estirar un bucle sobre nodos (¿los
  encierra?) y por qué al soltar un bucle alrededor de un nodo cableado por los
  dos lados LabVIEW creó un shift register en vez de túneles.
- [~] **Case Structure** *(2026-10-01)*: capturado y hecho en el editor (spec/05
  regla 40f): marco, selector de marcos con flechas, lista y edición del texto,
  terminal «?», túneles de entrada y de salida (hueco, relleno, Use Default),
  sólo se ve el marco activo; menús Add Case After/Before, Delete, Default y Show
  Case True/False. Comprobado en LabVIEW: DBL al selector redondea al par (2,5 → 2,
  1,5 → 2) y For con N = 0 o -1 da 0 en el túnel; ambos coinciden con el núcleo.
  **Falta:** selector de cadena, Duplicate, Swap/Shift/Rearrange, Show Case...,
  Remove Empty Cases, Make This Case True/False, Radix, Auto Grow, descablear
  el selector.
- [~] **Ejecutar mientras corre**: indicadores que se actualizan dentro de un
  bucle y el botón **Abort**. *(2026-10-01.)* Decidido y hecho fuera de los
  bucles (DT-040): clumps por flujo de datos con JSPI, indicadores en vivo, ramas
  en paralelo, Abort, Latch When Released y modo Run, medidos en LabVIEW
  (`capturas-labview/run/`). Con los bucles *(2026-10-01, DT-041)*: cada vuelta
  cede con un presupuesto adaptativo (un millón de vueltas, ~10 ms), los
  indicadores de dentro van en vivo, el Stop se lee en cada vuelta, el túnel de
  salida da su valor al acabar y Abort para un bucle infinito. Dos esperas en el
  mismo cuerpo se solapan, como en LabVIEW: el cuerpo va en un subplan (DT-041
  b; 4 vueltas con Wait de 50 y 30 ms tardan ~200 ms). El túnel de un For con N
  = 0, comprobado en LabVIEW: da 0. **Falta:** Ctrl+M.
- Event Structure, más tarde (con Dialog & User Interface).

### M5 — Comparison

- [x] **Sobre números y booleanos** *(2026-10-01)*. Subpaleta de 29 elementos en
  3 columnas, capturada con sus nombres y sus terminales (ayuda contextual,
  `paletas/functions-comparison*.png`). Hechos 16: Equal?, Not Equal?, Greater?,
  Less?, Greater Or Equal?, Less Or Equal?, las seis «To 0?», Select, Max & Min,
  In Range and Coerce y Not A Number/Path/Refnum? (sólo números). Aspecto medido
  a 1:1 (triángulo de 19 × 20 px; Max & Min, 30 × 30; In Range, 30 × 22) y menús
  de clic derecho capturados (Comparison Mode, Include upper/lower limit). Los
  `gt-op`, `lt-op` y `eq-op` heredados se han sustituido por los nombres de
  LabVIEW. Comprobado en la VM y llevado a tests y a la regla 2i de spec/03: NaN
  en todas las comparaciones, coerción de enteros y DBL, FALSE < TRUE, Select con
  tipos distintos, Max & Min con NaN y los extremos y el NaN de In Range.
- [ ] **Falta, tras M3, M6 y los demás tipos:** comparar cadenas (Equal?, Select,
  Max & Min… con cadenas), Empty String/Path?, Decimal Digit?, Hex Digit?, Octal
  Digit?, Printable?, White Space? y Lexical Class (aceptan una cadena o un
  número, que leen como código ASCII: los numéricos podrían hacerse ya, pero se
  esperan a las cadenas), Empty Array?, comparar arrays y clusters con *Comparison
  Mode* (Compare Elements / Aggregates), Is Path and Not Empty?, Fixed-Point
  Overflow? (FXP) y los tres que no son funciones simples: el Express VI
  Comparison, Assert Type e Is Value Changed.vim (VIs maleables).
- [ ] **Sin probar en LabVIEW:** In Range and Coerce con un NaN sólo en el límite
  superior (con x o con el inferior es NaN), y Max & Min con enteros de signo
  distinto (se supone la regla del tipo común).

### M6 — Array y Cluster

- [x] **Clusters** *(2026-10-02, DT-042 c)* sobre la memoria de DT-042 (escalares dentro, cadenas y
  arrays por handle): Bundle, Unbundle, By Name, constantes, controles e
  indicadores.
- [x] **El cluster de error** *(hecho el 2026-10-02, DT-043)*. El núcleo
  (`editor/test/errores.test.mjs`): el tipo, la constante, Clear Errors, Merge
  Errors, Error Cluster From Error Code, el paso del error, el manejo
  automático y **Simple Error Handler** (una importación suspendible,
  `opciones.alDialogoError`), con los textos de `nucleo/errores.mjs` (códigos
  de LabVIEW, textos nuestros). El editor: el cable amarillo con trazos
  negros, **Error In y Error Out** en el panel (Controls ▸ Modern ▸ Data
  Containers, sus otros seis elementos en gris), el terminal y la constante
  editable en el diagrama, la subpaleta **Dialog & User Interface** (23
  elementos, 5 hechos), y los dos diálogos modales (manejo automático y Simple
  Error Handler) que contesta la página al worker. Search and Replace String
  gana `error in`/`error out`; es la única función de String con terminales de
  error entre las hechas (Scan From String y Format Into String los llevarán
  cuando existan). Sin hacer: Help ▸ Explain Error…, General Error Handler,
  Find First Error, Error Ring, los menús de clic derecho de los controles, y
  lo marcado «sin comprobar» en spec/05 regla 40i. Es la base de la E/S de
  hardware.
- [~] **Arrays** *(1D, núcleo, autoindexado y editor hechos el 2026-10-02, DT-042 d;
  faltan 2D, inplaceness, Array To
  Cluster/Cluster To Array, Interleave/Decimate, Interpolate/Threshold, Shuffle,
  Remove Duplicates y las funciones de array que dependen de cadenas)*. **Hecho:**
  la subpaleta Array (rejilla de 5 columnas con su hueco, 34 elementos), Replace
  Array Subset, Insert Into Array, Delete From Array, Sort 1D Array, Rotate 1D
  Array, Split 1D Array e Increment/Decrement Array Element (en JavaScript sobre
  la memoria, módulo `arr`; sólo con elementos de tamaño fijo), el control, el
  indicador y la constante de array (índice, elementos visibles que se estiran,
  elementos editables), el terminal de array, el cable de 2 px, los túneles
  indexados con su corchete y su menú, y el `.qvi` (`visible-elements`, `index`,
  `indexed`). **Casos límite medidos en LabVIEW** *(2026-10-02, spec/04 regla 21h)*: fuera de rango, Replace, Insert y Delete dejan el array igual (antes se acotaban); Array Max & Min no cuenta los NaN; el While no indexa; lo demás ya coincidía.

### M7 — Timing

- [~] Wait (ms), Wait Until Next ms Multiple, Tick Count, Get Date/Time. Esperar
  sin congelar el worker: decisión escrita (Atomics.wait o JSPI, DT-039 d).
  *(2026-10-01.)* Subpaleta capturada (15 elementos, 4 columnas) y hechos Tick
  Count (ms), Wait (ms) y Wait Until Next ms Multiple, con JSPI (DT-040). El
  resto espera al time stamp (`tipo-timestamp`), a las cadenas, a los clusters,
  a los subVIs o a los Express VIs.

### M8 — Waveform y gráficas

- [ ] Controls ▸ Graph (Waveform Chart, Waveform Graph, XY Graph) y la subpaleta
  Waveform.

### M6, notas del 2026-10-02 sobre arrays

- Medido a 1:1 (`capturas-labview/array/`): constante de array vacía 52 × 25 px (índice de 33 × 21 y caja de elementos
  con dos bordes, elemento de 15 × 21); array del panel con un DBL 114 × 36 (índice 41 × 26, caja 72 × 33); túnel
  indexado de 9 × 9, fondo `#ffffcc` y corchete del color del tipo; cable de array de 1D, 2 px; terminal de array
  de 37 × 37 con borde del color del elemento y las celdas i, j, k.
- Un For deja nacer un túnel de salida **indexado** (comprobado en LabVIEW). Menú del túnel de salida: Tunnel Mode ▸
  Last Value, Indexing, Concatenating, —, Conditional; filas de la función: Visible Items, Help, Examples,
  Description and Tip…, Add Breakpoint, Array Palette, Create (con All Controls and Indicators y All Constants),
  Replace, Remove and Rewire, Properties. Menú del array del panel: Visible Items (Label, Caption, Index Display,
  Vertical y Horizontal Scrollbar), Find Terminal, Change to Indicator, Change to Element, Make Type Def.,
  Description and Tip…, Create, Replace, Data Operations, Advanced, Fit Control to Pane, Scale Object with Pane,
  Add Dimension, Remove Dimension, Add Element Gap, Export, Properties. Ninguno de los dos está en el inventario.
- **Pendiente:** no se consiguió estirar el array del panel con el ratón en LabVIEW (las asas movían el objeto), así que
  el gesto de crecer se calcó de la documentación, no de una captura. El array del panel nace con un elemento DBL; el
  de LabVIEW nace vacío y toma el tipo del control que se suelte dentro (Change to Element, no hecho).
- **Coerción de arrays (resuelto):** un array de I32 que entra donde se espera uno de DBL se convierte elemento a
  elemento en un búfer nuevo, como el punto de coerción de LabVIEW (`editor/test/arrays.test.mjs`).

### Después, por este orden

- **SubVIs:** connector pane, editor de icono, llamada compilada (R6).
- **Dialog & User Interface**, **File I/O** (con sus puertas, R7).
- **Instrument I/O:** serie y VISA, con el host en Rust (DT-039 §5).
- **Proyectos:** `.qproj` y Project Explorer.
- **Clases** (LVOOP), librerías y lo demás que enseña LabVIEW.

### Transversal, cuando lo pida un módulo

Menú Edit (deshacer, copiar, pegar), View, Window (Ctrl+E), Operate (Run
Continuously, Abort), Tools ▸ Options, la ventana de ayuda contextual, la lista
de errores, las sondas y el resaltado de ejecución.

## 5. Registro

- 2026-09-30 — Plan escrito. Rebanada vertical cerrada: guardar, abrir y Run.
- 2026-10-01 — M1, primer paso: Representation. Capturado el submenú (rejilla de
  4 columnas a 48 px) y el menú completo de la constante; comprobado que 3,7 →
  I32 da 4 y 2,5 → 2. Controles e indicadores pasan a tomar su tipo de la
  configuración (`type-from: config`).
- 2026-10-01 — Nueva prioridad (§3b): lenguaje básico que programe antes que los atajos de Create/Change.
- 2026-10-01 — M1: subpaleta Conversion, capturada y compilada (10 conversiones numéricas).
- 2026-10-01 — M1: subpaleta Data Manipulation, capturada y compilada (9 funciones).
- 2026-10-01 — M1: Math & Scientific Constants, Range Limits For Type y Expression Node hechos; Enum y Ring compilan, sin su edición.
- 2026-10-01 — M1: Expression Node comprobado en LabVIEW y corregido (`**` es la potencia, `^` el o exclusivo; 39 funciones). Range Limits con DBL: −Inf/+Inf. Cerrada la parte de M1 que pide el §3b; lo aplazado sigue sin marcar. Siguiente: M2, Boolean de verdad.
- 2026-10-01 — M2, primer paso: Controls ▸ Modern ▸ Boolean capturada (13 elementos, 3 columnas, menús y las 6 acciones mecánicas), 10 controles hechos con su terminal «TF» verde, `bool-control` y `bool-indicator` compilados (i32 0/1) y `.qvi` con clase y acción mecánica. Sólo Switch When Pressed es elegible; modo Run del panel y Latch, pendientes de la decisión de ejecución (M4).
- 2026-10-01 — M2: dibujos de los diez controles booleanos comparados con LabVIEW a 1:1 (apagados y encendidos) y corregidos; terminales del panel a 38 × 38 (icono) y 32 × 16 (compacto), con la etiqueta de un booleano a 4 px del dibujo. Sin resolver: la caja exacta de los toggles y la posición de sus etiquetas.
- 2026-10-01 — M5: Functions ▸ Comparison capturada (29 elementos, ayuda contextual y cinco menús) y hecha sobre números y booleanos: 16 funciones puestas, cableables y compiladas, con el comportamiento medido en LabVIEW (NaN, coerción, FALSE < TRUE, Select, Max & Min, In Range and Coerce); el resto, en gris hasta las cadenas (M3), los arrays (M6) y los VIs maleables. Siguiente: M4, estructuras.
- 2026-10-01 — Run como en LabVIEW (DT-040, decidida): circuitos construidos en LabVIEW (While con Stop y Wait, túnel de salida, dos Wait en paralelo; Abort; el clic en un booleano parado) y calcados. El compilador parte el diagrama en clumps y el anfitrión los corre por flujo de datos con JSPI: ramas en paralelo, indicadores en vivo, Abort en el acto, Latch When Released (y Stop, OK y Cancel nacen Latch), modo Run en las dos ventanas. Timing: Tick Count, Wait y Wait Until Next ms Multiple. Probado en el editor real en Xvfb. Siguiente: M4, con los bucles sobre este planificador.
- 2026-10-01 — M4, While Loop y For Loop en el editor: Functions ▸ Programming ▸ Structures capturada (16 elementos, 4 columnas) y declarada entera en el inventario (While y For hechos; Case, secuencias, Event, Timed, Formula Node y demás, en gris con su motivo), junto a los menús del borde de cada bucle y de «i», la condición, «N», los túneles y los shift registers. Los dos bucles, dibujados a 1:1 (marco, terminales de 16 × 16, túneles de 9 × 9, shift registers de 16 × 12, asas de 6 × 6; cotejados píxel a píxel con LabVIEW) y editables: colocar con dos clics o un rectángulo (mínimo 48 × 48), mover con lo de dentro, estirar, meter y sacar nodos, túneles al cablear a través del borde, Add Shift Register y Stop/Continue if True. Se enmienda la regla 26 de spec/05 (arrastrar entre ámbitos reasigna, como en LabVIEW). Siguiente: Case Structure y las secuencias (M4), o los arrays (M6) para los túneles con Indexing.
- 2026-10-01 — M4, el núcleo de los bucles (DT-041): estructuras en el modelo plano con `dentro`, túneles y shift registers como nodos del borde, compilación en línea dentro del clump del bucle con cesión adaptativa, y `.qvi` anidado (spec/02 enmendada: condición, N y valor inicial se cablean). 13 tests de comportamiento; el ejemplo de la suma da 45.
- 2026-10-01 — M4, Case Structure en el editor: capturado (marco de trama, selector de marcos, «?», túneles, menús del borde, del selector y de los túneles), comprobado en LabVIEW (DBL al selector redondea al par; For con N = 0 da 0) y hecho con medidas cotejadas píxel a píxel; los marcos pasan a «0, Default» y «1» al cablear un entero. Un Case hecho con el ratón compila y corre. Siguiente: secuencias, o los arrays (M6).
- 2026-10-01 — M4, el núcleo del Case (DT-041 §6–8: marcos en el plano, selector, túneles con una entrada por marco y Use Default If Unwired, cadena de if/else, `.qvi` con `frames`) y los subplanes: dos esperas en el mismo cuerpo se solapan.
- 2026-10-01 — M4, Flat y Stacked Sequence en el editor: capturadas en LabVIEW (borde de película de 250 × 200 con marcos, separadores de 5 px y agujeros cada 12; marco mínimo de 38; túneles de 9 × 9 en los separadores; selector «0 [0..1]» de 72 × 17; variable local de 13 × 13 con flecha de escribir, de leer y en tablero; menús de las dos) y hechas con el borde cotejado píxel a píxel (66 px de diferencia, todos del túnel y el cable que LabVIEW no tenía en esa captura). Comprobado construyendo y ejecutando el VI en LabVIEW: el túnel de salida de una Flat escribe el indicador al acabar su marco (a ~1 s con un Wait de 1000 ms en el marco 0), no al acabar la secuencia como hacía el núcleo; corregido el mismo día (cada marco de una Flat es un elemento del flujo de datos, DT-041 §9). Siguiente: Add Sequence Local, o los arrays (M6).
- 2026-10-01 — M3, String: Functions ▸ Programming ▸ String capturada entera (28 elementos en 5 columnas, más Number/String Conversion de 12, Additional String Functions de 13, Path/Array/String Conversion de 6 y Flatten/Unflatten String de 9, con la ayuda contextual de cada función), Controls ▸ Modern ▸ String & Path (5) y la constante y el control de cadena (medidas a 1:1: constante de 15 × 19 px vacía y 22 × 34 con dos líneas; control de 100 × 24 px). Hechas 27 funciones y constantes y los dos controles; el resto, en gris con su motivo. Resultados medidos construyendo cada función en LabVIEW (String Subset, Replace Substring, Search and Replace String, los Number To … String y … String To Number, y las comparaciones de cadenas, byte a byte) y pasados a `spec/04` (reglas 21b–21f) y a tests. Las funciones que dependen del formato de LabVIEW son importaciones de JavaScript sobre la memoria de DT-042 (`cad.*`), con el redondeo al par de los números exactos; el asignador y las celdas no cambian. Comparison acepta cadenas y gana Empty String/Path?, Decimal/Hex/Octal Digit? y White Space?. El editor escribe la constante y el control con Intro como salto de línea; un VI de cadenas se guarda, se abre y corre. 248 tests. Siguiente: M6 (arrays y clusters), o los menús de clic derecho de la constante y el control de cadena, y Format Into String.
- 2026-10-02 — Decidido: el cluster de error entra en M6, tras los clusters básicos y antes de los arrays. Los arrays y clusters van sobre la memoria de DT-042, no sobre WasmGC.
- 2026-10-02 — M6, el cluster de error en el editor (DT-043): capturada en LabVIEW la subpaleta Controls ▸ Modern ▸ Data Containers (2 columnas, 8 elementos: Array, Cluster, RealMatrix.ctl, ComplexMatrix.ctl, Set, Map, Error In 3D.ctl y Error Out 3D.ctl) y el control Error Out a 1:1 (155 × 121 px). Hechos: el cable (3 px, borde oliva y trazos amarillos y negros), los controles Error In/Out con su terminal, la constante de error editable (22 × 57 px), Dialog & User Interface declarada entera (23 elementos, 4 columnas; 5 hechos), Simple Error Handler, los dos diálogos modales (el del manejo automático con Continue y Stop, y el de Simple Error Handler con OK), `nucleo/errores.mjs` con los códigos 1, 2, 7, 8, 42, 43, 56, 63 y 66 y el párrafo del código sin definir, y los terminales de error de Search and Replace String. 266 tests. Siguiente: arrays (M6), los clusters básicos con sus controles (Bundle, Unbundle, Cluster) o Explain Error.
- 2026-10-02 — M6, arrays en el editor: Functions ▸ Programming ▸ Array capturada entera (34 elementos, 5 columnas, ayuda contextual de cada uno, medidas de cada función soltada en el diagrama) y Controls ▸ Modern ▸ Data Containers ▸ Array; el menú del array del panel, el del túnel de salida indexado y el de una función, capturados. Hechos Replace Array Subset, Insert Into Array, Delete From Array, Sort 1D Array, Rotate 1D Array, Split 1D Array e Increment/Decrement Array Element (módulo `arr` de JavaScript), el control, el indicador y la constante de array, los túneles indexados con su menú y el cable de array de 2 px; el `.qvi` guarda `indexed`, `visible-elements` e `index`. Los casos límite de LabVIEW quedan sin comprobar (ver M6). 287 tests.
