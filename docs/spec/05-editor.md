# 05 — Interacción del editor

> Estado: **BORRADOR** — pendiente de revisión
> Normativo. Define **cómo se manipula** un VI: ratón, teclado, diálogos.
> [`06-visual.md`](06-visual.md) define cómo se **ve**; este, cómo se **usa**.

## 1. Alcance

Cubre los dos lienzos —*Block Diagram* y *Front Panel*— en modo edición. La
ejecución la define [`04-semantica-dinamica.md`](04-semantica-dinamica.md).
§9 cubre además lo que rodea a los lienzos —menús, barras de herramientas,
paletas y ventanas— en lo que el editor muestra de la *referencia* sin hacerlo.

Este documento se apoya en el comportamiento actual del editor en Red, pero
**no lo replica sin filtrar**: §2 lista lo que expresamente no se porta.

## 2. Lo que NO se porta

Seis restricciones del editor actual **no son decisiones de producto: son parches
de los fallos del motor gráfico**. Ninguna aparece en `06-visual.md`; sólo viven
en el código y en `docs-old/GTK_ISSUES.md`. Ver [`../whitelist.md`](../whitelist.md) §11.3.

| Restricción actual | Causa | Qué DEBE hacer el editor nuevo |
|---|---|---|
| Ventanas fijas de 900×600 | GTK-014, **parche ya declarado innecesario** | Ventanas redimensionables |
| Diálogos no modales | GTK-007: el modal perdía el foco del teclado | Diálogos modales normales |
| **`Tab` no navega** | GTK-015: pulsar `Tab` **provocaba un cierre inesperado** | Navegación por teclado completa |
| Colores fijos, sin tema del sistema | GTK-005: la consulta de colores devolvía vacío | Respetar el tema claro/oscuro |
| Sin HiDPI, todo asume 96 ppp | GTK-001/002: la consulta de ppp devolvía vacío | Escalado por densidad de pantalla |
| Scrollbars dibujadas a mano | Consecuencia de las ventanas fijas | Área de desplazamiento estándar |

> La tercera es la más importante y la más fácil de pasar por alto. **La ausencia
> de navegación por teclado no es una elección de diseño: es un fallo del motor
> gráfico que se aceptó como limitación.** Replicarla sería heredar un problema
> de accesibilidad sin ningún motivo.

## 3. Modelo de interacción

### 3.1 Selección

> **Regla 22.** Un clic sobre un elemento lo selecciona y deselecciona los
> demás. Un clic sobre el fondo vacía la selección.

> **Regla 23.** La selección **DEBE** poder contener varios elementos, y todas
> las operaciones que actúan sobre la selección —mover, borrar— **DEBEN**
> actuar sobre todos a la vez.

### 3.2 Zonas sensibles

Un punto del lienzo pertenece a **una sola** zona. Se resuelven en este orden, de
más específica a más general:

1. Terminal de *shift register*
2. *Puerto* de un nodo
3. Terminal de control de una estructura (`condition`, `count`, `selector`)
4. *Túnel* de una estructura
5. Etiqueta de un elemento
6. Cuerpo de un nodo
7. Borde de una estructura
8. Interior de una estructura
9. Fondo del lienzo

> **Regla 24.** El orden de resolución **DEBE** ser estable y no depender del
> orden de creación de los elementos. Dos elementos superpuestos **DEBEN**
> resolverse siempre igual.

### 3.3 Arrastre

> **Regla 25.** Arrastrar un elemento cambia sólo su *capa de presentación*.
> **NO DEBE** alterar el programa compilado ([`02-sintaxis.md`](02-sintaxis.md) §2).

> **Regla 26.** Arrastrar un nodo **hacia dentro o hacia fuera** de una estructura
> **cambia a qué ámbito pertenece**, como en LabVIEW: al soltarlo, el nodo es de
> la estructura más pequeña que contiene su centro, o del diagrama del VI si no
> cae en ninguna. Lo mismo vale al colocar un nodo desde la paleta y al soltar
> una estructura alrededor de nodos ya puestos, que entran en ella. La
> pertenencia sigue siendo explícita en el fichero (`dentro`, DT-041): lo que
> cambia es quién la decide.

*(Enmendada el 2026-10-01. La versión anterior decía lo contrario, para no perder
la regla 25 —si la posición decidiera el ámbito, mover un nodo cambiaría el
programa—. Se comprobó en LabVIEW 2026 Q3 que reasigna por geometría
(`capturas-labview/structures/`: un nodo arrastrado dentro de un bucle entra, y
sacado, sale), y manda LabVIEW. Mover un nodo **dentro del mismo ámbito** sigue
sin cambiar el programa. Al cambiar de ámbito, los cables que cruzan el borde
pasan por túneles y los túneles que ya no hacen falta se quitan: regla 40e.)*

## 4. Nodos

### 4.1 Crear

> **Regla 27.** El clic derecho abre la paleta. Dentro de una estructura, la
> paleta crea el nodo **en el ámbito de esa estructura**; sobre el fondo, en el
> ámbito raíz.

### 4.2 Borrar

> **Regla 28.** Borrar un nodo **DEBE** borrar también todos los wires
> conectados a él. No **DEBEN** quedar wires colgando.

> **Regla 29.** Borrar una estructura **DEBE** borrar su cuerpo entero, y
> **DEBE** pedir confirmación si el cuerpo no está vacío.

*(La confirmación es nueva: hoy no la hay, y una estructura puede llevarse por
delante una docena de nodos sin aviso.)*

### 4.3 Editar valores

Doble clic sobre un nodo abre el diálogo que corresponda a su tipo:

| Tipo de nodo | Qué edita |
|---|---|
| `const`, `str-const`, `bool-const`, `arr-const` | Su valor |
| `arr-control`, `str-control` | Su valor por defecto |
| `bundle`, `unbundle`, `cluster-*` | La lista de campos del cluster |
| Terminal de *shift register* | Su valor inicial |
| Cualquier otro | Su etiqueta |

> **Regla 30.** Editar la lista de campos de un cluster **DEBE** invalidar los
> wires que queden sin puerto, y **DEBE** avisar de cuántos antes de aplicar.

## 5. Wires

### 5.1 Crear

Pulsar en un *puerto* inicia un wire; soltar sobre otro puerto lo completa. La
conexión se acepta si cumple `can_connect`
([`03-semantica-estatica.md`](03-semantica-estatica.md) regla 5).

> **Regla 31.** Si la conexión no es válida, el editor **DEBE** indicar **por
> qué** —tipos incompatibles, entrada ocupada, ámbito equivocado, ciclo— y no
> limitarse a rechazarla en silencio.

*(Hoy se dibuja un "wire roto" sin explicación. Con la regla 1 de `03` —puerto
desconocido es error en vez de tipo por defecto— además pasarán a detectarse
casos que hoy se aceptan por accidente.)*

### 5.2 Soltar sobre una entrada ya ocupada

El modelo prohíbe el *fan-in* ([`03`](03-semantica-estatica.md) regla 7). Queda
por decidir qué hace el editor, y hoy hace **tres cosas distintas**: rechazar en
los puertos normales, **sustituir** en el terminal `count`, y **sobrescribir** en
el terminal `condition`.

> **Regla 32.** Soltar un wire sobre un puerto de entrada ya conectado
> **DEBE sustituir** el wire anterior.

*(Se elige sustituir, y no rechazar, por tres razones: es lo que hace LabVIEW; es
lo que ya hacía el terminal `count`, así que no rompe ningún hábito; y rechazar
obliga al usuario a borrar primero, que es un paso sin ninguna utilidad. Lo
importante es que sea **una sola** regla, no tres.)*

### 5.3 Borrar

> **Regla 33.** Un wire se selecciona pulsando sobre él y se borra como
> cualquier otro elemento.

*(Como en LabVIEW, el clic selecciona el **tramo** pulsado, no el cable entero;
borrarlo borra el cable entero, que es una diferencia: LabVIEW deja los trozos
sueltos. Ver §5.4.)*

### 5.4 Tirar de un cable y reposicionarlo

*(informativo)* Calcado del vídeo
`capturas-labview/block-diagram/numeric-cablear.mp4` y hecho en el editor
(`editor/src/edicion.mjs`):

- Mientras se tira, el cable es una línea **punteada negra** que sale del
  terminal en horizontal hasta la x del ratón y luego va en vertical hasta él.
- Al soltarlo en un terminal, el tramo vertical queda casi pegado a él: a 4 px.
- Un **tramo** se selecciona con un clic, con hormigas sólo en él, y se
  arrastra de lado: los verticales en horizontal y los horizontales en
  vertical. Arrastrar el primero o el último, que están pegados a un terminal,
  añade un codo. Los codos son capa de presentación (regla 25) y se conservan al
  mover los nodos.

### 5.5 Escribir en una constante

Doble clic en una constante numérica: el texto sale seleccionado y lo escrito lo
sustituye; la caja crece con el texto. Intro, un clic fuera o el botón
*Enter Text* —que sólo aparece en la barra mientras se escribe, a la izquierda
de Run— lo confirman; `Esc` lo deja como estaba. Un número con decimales en una
constante entera la vuelve DBL, como hace LabVIEW. Lo que no es un número no
cambia nada. Se acepta la coma y el punto, y se enseña con el separador del
sistema.

Una constante de **cadena** es otra cosa (regla 40h): Intro baja de línea y no
confirma; se confirma con *Enter Text* o con un clic fuera.

## 6. Navegación

> **Regla 34.** La rueda del ratón desplaza en vertical; con `Shift`, en
> horizontal. El área desplazable **DEBE** ajustarse al contenido real.

> **Regla 35.** No hay zoom. *(Decisión de producto explícita, heredada de
> `06-visual.md` §1.1.)*

*(Es una diferencia con LabVIEW, no una coincidencia: LabVIEW tiene zoom en el
diagrama desde la 2023 Q3 —View ▸ Zoom In, Zoom Out, Actual Size, Toggle Zoom, y
`Ctrl`+rueda—, según la ayuda de NI. Se decidió el 2026-09-29 mantenerla, para no
complicar el editor; cambiarla exige una decisión nueva. Cuando se desglose el
menú View, sus entradas de zoom irán como `never` citando esta regla.)*

> **Regla 36.** Las flechas del teclado mueven la selección un píxel; con
> `Shift`, un salto mayor.

> **La regla 36 está implementada en el editor web** (2026-09-29,
> `editor/src/edicion.mjs`): un píxel, y 8 con `Shift`, provisional hasta
> comprobar el salto en LabVIEW (§11, cuestión 3).

> **Regla 37.** `Tab` **DEBE** recorrer los elementos del lienzo. Ver §2.

## 7. Sincronización entre lienzos

Front Panel y Block Diagram son dos vistas del **mismo** VI, no dos documentos.

> **Regla 38.** Crear un control o indicador en el Front Panel **DEBE** crear su
> nodo terminal en el Block Diagram, y al revés.

> **Regla 39.** Borrar un elemento en cualquiera de los dos lienzos **DEBE**
> borrarlo del otro, con sus wires.

> **Regla 40.** Cambiar el *tipo de dato* de un control **DEBE** invalidar los
> wires que dejen de ser válidos, avisando antes.

> **Las reglas 38 y 39 están implementadas en el editor web** (2026-09-30,
> `editor/src/panel.mjs`) para el control y el indicador numéricos: un control
> es un solo nodo del grafo con su sitio en cada lienzo y una sola etiqueta, así
> que ponerlo en el panel pone su terminal en el diagrama, y borrarlo en
> cualquiera de los dos lo borra del otro, con sus cables. Cada ventana tiene su
> copia del grafo y se la manda a la otra por un `BroadcastChannel` cada vez que
> queda quieta. Crear un control desde el diagrama (Create ▸ Control) sigue
> siendo un hueco. La regla 40 está hecha a medias: Representation (2026-10-01,
> menú de clic derecho de constantes, controles e indicadores numéricos) cambia
> el tipo del terminal y vuelve a resolver los cables, pero entre numéricos un
> cable nunca se rompe —gana un punto de coerción—, así que el aviso previo
> espera a los tipos que no convierten.

> **Regla 40b.** Un control o indicador **booleano** (Controls ▸ Modern ▸
> Boolean) es un terminal verde con «TF» en el diagrama, y su valor viaja como
> un `i32` 0/1 por las importaciones del panel, como el numérico. Qué clase de
> control es (`style`: Push Button, Round LED, Stop Button…) y su **acción
> mecánica** (`mechanical-action`) se guardan en el `front-panel` del `.qvi`: la
> segunda es semántica, porque dice cuándo cambia el valor. LabVIEW pone los
> LED como indicadores y todo lo demás como controles; la acción de fábrica es
> Switch When Pressed salvo en OK, Cancel y Stop, que son Latch When Released
> (capturado en LabVIEW 2026 Q3, 2026-10-01). Un indicador no tiene acción
> mecánica: su fila sale desactivada.

> **Regla 40c — el clic en un booleano parado.** En modo edición, la
> herramienta automática de LabVIEW **acciona** un booleano si se pulsa en su
> cuerpo (un Push Button cambia a cada clic), **edita su texto** si se pulsa
> sobre él (el «STOP» del Stop Button) y **lo selecciona** si se pulsa en su
> borde. Comprobado en LabVIEW 2026 Q3 (`capturas-labview/run/e-stop.png`,
> `e2-stop.png`, `e4.png`). El editor acciona con un clic sin arrastre y
> selecciona; editar el texto del botón aún no está hecho.

> **Regla 40d — modo Run.** Mientras el VI corre, las dos ventanas están en modo
> Run: la flecha de Run va rellena, Abort se enciende, desaparecen las
> herramientas de editar (fuente, alinear, distribuir, tamaño, orden) y el panel
> pierde la rejilla. En el panel, un clic **acciona** los controles según su
> acción mecánica y nada se mueve, se selecciona ni se borra; el diagrama no se
> edita. Ctrl+R no hace nada mientras corre y Ctrl+. es Abort. Al acabar, vuelve
> el modo edición. Comprobado en LabVIEW 2026 Q3 (`capturas-labview/run/r1.png`,
> `r2.png`). Hechas Switch When Pressed y Latch When Released; las otras cuatro
> acciones, en gris. Ctrl+M (modo Run sin ejecutar) y el menú de clic derecho en
> modo Run, sin hacer.

> **Regla 40e — While Loop y For Loop en el diagrama.** Capturado en LabVIEW 2026
> Q3 (`capturas-labview/structures/`), a 1:1, y hecho con las medidas de abajo
> (tests en `editor/test/diagrama.test.mjs` y `edicion.test.mjs`):
>
> - **Colocar.** Se coge de Functions ▸ Programming ▸ Structures. El primer clic en
>   el lienzo fija una esquina y el segundo, la opuesta (un rectángulo gris
>   de 1 px sobre blanco sigue al cursor); pulsar, arrastrar y soltar también
>   vale. Un clic sin mover deja el tamaño mínimo, **48 × 48**, centrado en el
>   clic, y ninguna estructura baja de él. Recién puesta no queda seleccionada.
>   Lo que el rectángulo rodea entra en el bucle.
> - **Aspecto.** Un bucle mide lo que su caja: el While es un marco gris `#7f7f7f`
>   de **6 px** con las esquinas redondeadas (escalón fila a fila) y, abajo a la
>   derecha, la marca de estirar, que sobresale 1 px; el For son **tres hojas**
>   de línea negra de 1 px desplazadas 2 px, con el doblez abajo a la derecha
>   (la caja es la de las tres juntas: la hoja delantera mide 4 px menos). Dentro
>   de él no hay relleno: un clic en su interior es un clic en el fondo, y se
>   agarra por el borde.
> - **Terminales del bucle**, de **16 × 16**: la «i» (borde azul de 2 px) a 10 px
>   de la izquierda y a 26 del pie; en el While, la condición (borde verde de
>   1 px; Stop if True, señal de stop; Continue if True, flecha circular) a 26 de
>   la derecha y del pie; en el For, la «N» en la esquina superior izquierda. No
>   se mueven ni se borran, y siguen a su esquina al estirar.
> - **Túneles** de **9 × 9**, borde `#4c4c3d` de 1 px y relleno del color de su
>   tipo, pegados al lado exterior del bucle (el de entrada, a la izquierda; el de
>   salida, a la derecha), a la altura del terminal de dentro al que van. **Shift
>   registers** de **16 × 12**, borde de 2 px negro (del color del tipo si está
>   cableado) con una flecha ▼ a la izquierda y ▲ a la derecha, a la misma
>   altura; Add Shift Register los pone a la altura del clic. Un túnel o un
>   shift register resbala por su borde sin salirse de él, y se queda en su lado
>   al mover o estirar el bucle.
> - **Seleccionar** un bucle (clic en su borde) lo tiñe de `#f5f5fc`, le pone un
>   contorno de trazos azules y ocho asas azules de 6 × 6, metidas en las esquinas y
>   en el centro de los lados. Las asas estiran (mínimo 48 × 48); lo de dentro no se mueve al
>   estirar. Mover el bucle por su borde se lleva todo lo que contiene.
> - **Cablear a través del borde.** Un cable entre dos ámbitos pasa por un túnel
>   en cada borde que cruza, a la altura del terminal de dentro; un túnel que
>   deja de hacer falta (sus extremos ya están en el mismo ámbito) se quita y el
>   cable queda directo. Un cable del propio ámbito no lleva túnel.
> - **Menús** de clic derecho del borde del bucle, de «i», la condición, «N», los
>   túneles y los shift registers: Add Shift Register, Stop if True y Continue if
>   True hechos; Tunnel Mode muestra Last Value (el único modo) marcado; el resto,
>   en gris. Borrar un bucle borra lo suyo; borrar un shift register, a su pareja.
>
> *Sin comprobar o sin hacer:* si estirar un bucle sobre nodos los encierra (en la
> captura el nodo quedó fuera, pero no es concluyente); que LabVIEW **aparta** un
> bucle que se solapa con otro al estirarlo (el For se corrió 20 px); que al
> soltar un bucle alrededor de un nodo cableado por los dos lados LabVIEW creó
> **un shift register** y no túneles (no se reproduce: se ponen túneles); túneles
> en el lado contrario; modos Indexing, Concatenating y Conditional (esperan a los
> arrays); los shift registers apilados; el terminal de condición del For; Auto
> Grow; Remove, Replace, Remove and Rewire y Visible Items.

> **Regla 40f — Case Structure en el diagrama.** Capturado en LabVIEW 2026 Q3
> (`capturas-labview/structures/case-*.png`), a 1:1 y cotejado píxel a píxel
> (tests de `diagrama.test.mjs` y `edicion.test.mjs`):
>
> - **Colocar** como un bucle (dos clics o arrastrar). Un rectángulo menor de
>   48 × 48 se agranda sobre su centro. Recién puesto trae False y True y se ve True.
> - **Marco:** línea negra de 1 px y 5 px de trama de puntos (baldosa de 4 × 4 que
>   empieza en (1, 1)). Seleccionado sólo enseña las ocho asas, sin tinte ni contorno.
> - **Selector de marcos:** 17 px de alto, centrado en el borde de arriba: flecha
>   anterior (7 px), texto, triángulo del desplegable y flecha siguiente; ancho = el
>   del texto más ancho de sus marcos + 17 + 18 (45 + 18 con True y False). Las
>   flechas dan la vuelta; el triángulo abre una lista en el punto del clic con
>   ✓ en el marco que se ve; un doble clic en el texto lo edita («2..4», «7, 9»,
>   «Default»; Default pasa de un marco a otro).
> - **Terminal selector** de 8 × 12 con base en la mitad del lado izquierdo, «?»
>   verde sin cablear y azul con un entero (un DBL lleva cuña de coerción). Con un
>   entero cableado, False y True pasan a «0, Default» y «1».
> - **Túneles:** de entrada como los de un bucle; de salida, huecos si algún marco
>   no los cablea, y con *Use Default If Unwired* rellenos con un punto.
> - **Sólo se ve y se pulsa lo del marco activo.**
> - **Menús** (borde y selector de marcos): Add Case After/Before (el nuevo toma
>   el primer entero libre tras el marco anterior; en un booleano, vacío), Delete
>   This Case, Make This The Default Case / Remove Default, Show Case True/False
>   y Use Default If Unwired, hechos; lo demás, en gris.
>
> *Sin comprobar o sin hacer:* qué da Add Case Before en el primer marco, Delete
> con un solo marco, Make This Case True/False, Duplicate Case, Swap/Shift/
> Rearrange, Show Case..., Radix, el recorte del selector en un Case estrecho,
> volver a booleano al descablear, Auto Grow y el ancho exacto del texto (depende
> de la fuente).

> **Regla 40g — Flat y Stacked Sequence en el diagrama.** Capturado en LabVIEW 2026
> Q3 (`capturas-labview/structures/secuencia-*.png`), a 1:1; el borde de película,
> cotejado píxel a píxel (tests de `diagrama.test.mjs` y `edicion.test.mjs`):
>
> - **Colocar** como un bucle (dos clics o arrastrar; mínimo 48 × 48). Recién
>   puesta tiene un solo marco. La Stacked no está en la paleta: sale de
>   *Replace with Stacked Sequence* sobre una Flat.
> - **Borde de película:** gris #e2e2e2 con una línea negra de 1 px arriba y abajo
>   (9 px de banda por arriba y por abajo, 5 a los lados), zigzag de 2 px en los
>   lados y agujeros de 6 × 6 cada 12 px, el primero entero a 9 px de la esquina.
>   Cada marco es un rectángulo de borde negro de 1 px; entre dos marcos, 5 px de
>   separador. Mínimo de un marco: 38 × 30.
> - **Flat:** todos los marcos a la vez, cada uno con su ancho (`marcos[k].ancho`,
>   borde incluido; se guarda en el fichero como `frame-widths` del layout). La
>   estructura mide 10 + los marcos + 5 por cada separador. Se estira por la asa
>   de la derecha (último marco) o de la izquierda (primero). Un nodo cae en el
>   marco que tiene debajo (el separador, a medias); si al cambiar de marco el cable
>   iría hacia atrás, se rompe.
> - **Cable de un marco al siguiente** (Flat): cruza cada separador por un túnel de
>   9 × 9 del color del tipo, a la altura del cable.
> - **Stacked:** un solo marco, del ancho del más ancho, con el selector de marcos
>   del Case (flechas con vuelta, lista desplegable) y el texto «k [0..n-1]», que no
>   se edita. Sólo se ve y se pulsa lo del marco activo. Un cable de un marco a uno
>   posterior se ve como su **variable local de secuencia**: una caja de 13 × 13,
>   pegada al borde, con una flecha hacia el borde en el marco que escribe, hacia
>   dentro en los posteriores y en tablero en los anteriores.
> - **Menús** (borde): Add Frame After/Before (el nuevo mide 38; en una Flat, junto al
>   marco donde se hizo el clic y lo de la derecha se corre; en una Stacked, junto al
>   que se ve, y pasa a verse), Delete This Frame (el último no se borra) y Replace
>   with Stacked/Flat Sequence (una Stacked mide el marco más ancho; una Flat reparte
>   los marcos con ese ancho cada uno), hechos; lo demás, en gris.
> - **Ejecución, medida en LabVIEW:** el túnel de salida de una Flat da su valor **al
>   acabar el marco de donde sale**, no al acabar la secuencia; el núcleo lo hace así
>   (DT-041 §9, spec/04 regla 17c).
>
> *Sin comprobar o sin hacer:* Add Sequence Local y cablear en una Stacked (sólo
> existen los cables que vienen de una Flat o de un fichero), Duplicate Frame,
> Show Frame / Make This Frame, Remove Sequence, Replace with Timed Sequence / Case,
> Auto Grow (LabVIEW agrandó un marco al crear un indicador dentro), túneles en el
> borde de arriba o de abajo (aquí van a los lados, como en un bucle), la lista del
> selector de una Stacked, Visible Items de la Flat y el tamaño de la Stacked al
> cambiarla de forma con marcos de anchos distintos más allá de «el más ancho».

> **Regla 40h — Cadenas en el diagrama y en el panel.** Capturado en LabVIEW 2026 Q3
> (`capturas-labview/string/`), a 1:1:
>
> - **Paletas:** Functions ▸ Programming ▸ String es una rejilla de 5 columnas y 28
>   elementos (`string-subpaleta.png`), con las carpetas Path/Array/String Conversion,
>   Number/String Conversion (7 columnas, 12 elementos; Scan Value en la última
>   celda de la segunda fila), Flatten/Unflatten String (2 columnas, 9) y Additional
>   String Functions (4 columnas, 13). Controls ▸ Modern ▸ String & Path
>   (`controls-string-path.png`): String Control, String Indicator, Combo Box, File
>   Path Control y File Path Indicator, en 3 columnas; los dos últimos y el Combo Box
>   están en gris.
> - **Funciones de String** (`bd-funciones-1.png`): cajas amarillas de 32 × 17 (String
>   Length), 44 × 17 (Rotate String), 44 × 20 (Trim Whitespace), 44 × 32 (String
>   Subset, Replace Substring, Number To Decimal String, Decimal String To Number),
>   44 × 38 (Number To Fractional String), 32 × 37 (Search and Replace String) y 37 × 11
>   (To Upper/Lower Case); más anchas que la rejilla de 32 × 32 de la paleta. Los
>   dibujos de dentro son propios. Concatenate Strings mide 31 × 17 con dos entradas
>   (15 de terminales, 16 de símbolo, 8,5 por entrada) y se estira por sus asas.
> - **Constante de cadena:** caja con el borde rosa de 2 px y fondo blanco, de 15 px
>   de alto por línea más 4 y de ancho el texto más 8 (mínimo 15): 15 × 19 vacía y
>   22 × 34 con «ab» y «cd». Recién soltada está lista para escribir (con el cursor);
>   **Intro baja de línea**; se confirma con *Enter Text* o con un clic fuera, y Esc la
>   deja como estaba. Las constantes fijas (Empty String, Space, Tab, Carriage
>   Return, Line Feed, End Of Line) llevan un signo y no se editan.
> - **Control e indicador de cadena** (`panel-string-editando.png`): una casilla de
>   100 × 24 px con el bisel de las numéricas, blanca en el control y gris en el
>   indicador, con la etiqueta «String» encima (y «String 2»…). Se escribe en el
>   control con un clic, en modo edición **y en modo Run** (el VI lee el valor nuevo);
>   Intro baja de línea; *Enter Text* o un clic fuera confirman. En modo edición la
>   barra enseña la marca de *Enter Text*. Su terminal en el diagrama es rosa, con
>   «abc».
> - **Sin capturar:** los menús de clic derecho de la constante, el control y el
>   indicador de cadena (no abren menú), *Normal / ‘\’ Codes / Password / Hex
>   Display* del control (sólo Normal Display) y el desplegable de las constantes de
>   cadena. Concatenate Strings no tiene el menú *Add Input*: se estira por las asas.

> **Regla 40j — Arrays de una dimensión en el diagrama y en el panel.** Medido en LabVIEW 2026 Q3 a 1:1
> (`capturas-labview/array/`). Constante de array vacía: 52 × 25 px (índice de 33 × 21 y caja de elementos de dos
> bordes del color del tipo; cada elemento, 15 × 21); se escribe en cada elemento con doble clic (un booleano se
> alterna) y se estira por su asa de la derecha para enseñar más. El array del panel con un DBL: 114 × 36 px (índice
> de 41 × 26 y caja de 72 × 33); se escribe en sus elementos, el índice los recorre y un asa estira la caja. Su
> terminal en el diagrama (37 × 37) lleva el borde del color del elemento y las celdas i, j y k. El cable de array de
> una dimensión mide 2 px. Un túnel de bucle indexado se dibuja de 9 × 9 con fondo `#ffffcc` y un corchete del color
> del tipo; un For lo deja nacer indexado; el menú de la entrada dice Enable o Disable Indexing (sólo se enciende
> si lo que llega es un array) y el de la salida, Tunnel Mode ▸ Last Value, Indexing, Concatenating y Conditional
> (los dos últimos, en gris). **Sin comprobar:** el gesto de estirar el array del panel con el ratón (las asas movían
> el objeto en la VM) y que nazca vacío, con el tipo del control que se suelte dentro.

> **Regla 40i — El cluster de error en el diagrama y en el panel.** Capturado en
> LabVIEW 2026 Q3 (`capturas-labview/errores/`, `docs/referencia/errores-labview.md`),
> a 1:1; el comportamiento es DT-043:
>
> - **Cable:** 3 px, borde oliva #7f7f00 arriba y abajo y, en el centro, trazos de 2 px
>   amarillo #ffff00 y negro #000000 alternados. El terminal de un control o un
>   indicador de error es el de 38 × 38 con marco oliva y dentro la caja gris con las
>   barras de colores de sus campos; la pestaña lleva tres trazos, no un texto.
> - **Constante de error** (`202.png`): 22 × 57 px, marco oliva de 1 px y tres celdas:
>   status (F, borde verde), code (0, borde azul) y source (borde rosa). Un clic en la
>   celda del status la alterna; con doble clic en code se escribe un número (Intro
>   confirma) y en source, varias líneas (Intro baja de línea; Enter Text o un clic
>   fuera confirman).
> - **Controles Error In y Error Out** (Controls ▸ Modern ▸ Data Containers, 2 columnas,
>   8 elementos: Array, Cluster, RealMatrix.ctl, ComplexMatrix.ctl, Set, Map, Error In
>   3D.ctl y Error Out 3D.ctl; los seis primeros, en gris): 155 × 121 px, gris con
>   relieve, con «status» (pulsador de 20 × 19 con ✔ verde si FALSE y ✘ rojo si TRUE),
>   «code» (prefijo «d»; en el control, con ▲▼) y «source» (caja de ~4 líneas con barra).
>   Nacen con la etiqueta «error in (no error)» y «error out», con status FALSE, code 0 y
>   source vacío. En el control, un clic en el status lo alterna y un clic en code o en
>   source escribe en él (en source, Intro baja de línea y **Ctrl+Intro confirma**), en
>   modo edición y en modo Run; en el indicador, un clic no escribe.
> - **Dialog & User Interface** (`59-paleta-dialog-ui.png`): 4 columnas y 23 elementos
>   en el orden de LabVIEW. Hechos: Simple Error Handler, Clear Errors, Merge Errors
>   (se estira como Compound Arithmetic, nace con 2 entradas y mide 32 × 18),
>   Error Cluster From Error Code y Error Cluster Constant; el resto, en gris con su
>   motivo; las cinco carpetas (Multiple Errors, Events, Menu, Cursor y Help), sin abrir.
> - **Los dos diálogos de error** son modales sobre la ventana que lanzó el VI, sin
>   texto de título (icono del programa y ✕ en su barra), y el VI **espera** a que se
>   contesten. El del manejo automático (`44b-dialogo-x3.png`): icono ✘ rojo, «Error N
>   occurred at …» y «Possible reason(s):» en negrita, el texto, el detalle del
>   source, «Search ni.com for error» (en gris) y los botones **Continue**, el de fábrica
>   (Intro), y **Stop**; Stop aborta el VI. El de Simple Error Handler
>   (`102b-dialogo-x2.png`): sin icono ni negritas, con **OK**; en un código sin definir,
>   «Why not found?» (en gris). Abort con un diálogo abierto lo cierra. El texto sale de
>   `nucleo/errores.mjs`: los códigos son los de LabVIEW y los textos, nuestros (DT-043 §5).
> - **Sin comprobar o sin hacer:** el menú de clic derecho de los controles y la
>   constante de error (Explain Error…), Help ▸ Explain Error… (en gris), el modo Run con
>   varios diálogos a la vez, los valores de «type of dialog» distintos de 1 y un aviso
>   (status FALSE, code ≠ 0) a la entrada de Simple Error Handler, el contenido de las
>   carpetas Multiple Errors, Events, Menu, Cursor y Help, y Error Ring, General Error
>   Handler y Find First Error (sólo se midieron sus terminales).

*(El acoplamiento entre los dos lienzos es del dominio, no deuda técnica: son una
unidad 1:1. Lo que sí es deuda es cómo se implementaba —un modelo global mutado
a través de un campo genérico de la interfaz, sin ningún mecanismo de
notificación.)*

## 8. Estado de edición

> **Regla 41.** El editor **DEBE** distinguir un VI con cambios sin guardar y
> **DEBE** pedir confirmación antes de descartarlos.

> **La regla 41 está implementada en el editor web** (2026-09-30,
> `editor/electron/main.mjs`): cada ventana cuenta al proceso principal cómo
> queda el VI tras cada cambio; si no coincide con lo guardado, el título lleva
> un asterisco, como en LabVIEW, y antes de abrir otro VI o de cerrar el panel se
> pregunta si guardar, no guardar o no seguir. Falta un test automático: se ha
> comprobado en la aplicación.

> **Regla 42.** El editor **DEBE** ofrecer deshacer y rehacer sobre toda
> operación que modifique el VI.

> **La regla 42 está implementada para el diagrama** (2026-09-30,
> `editor/src/historial.mjs`): como el grafo nunca se muta, cada estado estable
> es una foto, y un gesto —arrastrar un nodo o un tramo, escribir en una
> constante— es un solo paso. `Ctrl+Z` deshace y `Ctrl+Shift+Z` rehace. Falta el
> menú Edit, que no está capturado. En el panel también deshace (2026-09-30),
> pero cada ventana lleva su historial: lo que se deshace en una llega a la otra
> como un cambio más. Antes iba a heredarse de
> `red-sg` (DT-031, ver [`../whitelist.md`](../whitelist.md) §3).

## 9. Lo que el editor no hace

*(informativo)* El editor calca la arquitectura de información de LabVIEW
—menús, barras de herramientas, paletas y ventanas, con sus nombres y su orden—
y declara en su sitio lo que Telekino no hace, para que la propia interfaz sea
la guía de lo que falta. La decisión, su alcance y su porqué están en
[DT-035](../design/05-decisiones.md#dt-035). El veredicto de cada elemento vive
en el *inventario de LabVIEW*,
[`../schema/inventario-labview.json`](../schema/inventario-labview.json), y no en
el código del editor.

> **Regla 52.** Todo lo que la *referencia* muestra dentro del alcance de DT-035
> **DEBE** aparecer en el editor donde LabVIEW lo pone y con su nombre, al nivel
> de detalle que declare el inventario, **aunque Telekino no lo haga**. Un
> *hueco* se muestra desactivado; **NO DEBE** omitirse.

> **Regla 53.** Un elemento cuyo *veredicto* no es `built` **NO DEBE** modificar
> el VI ni iniciar ninguna acción. Activarlo —con el ratón, desde un menú o con
> su atajo de teclado— sólo muestra su explicación.

*(El atajo importa. Quien viene de LabVIEW pulsará `Ctrl+Z` sin mirar el menú. Un
atajo que no hace nada se lee como un fallo; uno que dice «esto aún no existe, y
espera a tal cosa» se lee como lo que es.)*

> **Regla 53b.** Un contenedor —un menú, una paleta, una categoría de paleta—
> cuyo contenido está declarado en el inventario **DEBE** poder abrirse aunque
> sea un hueco: abrirlo no hace nada, sólo enseña lo que contiene, que responde
> según su propio veredicto. Si su contenido no está declarado, activarlo sólo
> muestra su explicación, como pide la regla 53.

> **Regla 54.** La explicación de un hueco **DEBE** decir qué hace LabVIEW ahí y
> lo que su veredicto obliga a declarar: qué falta (`todo`), cómo se hace en
> Telekino (`elsewhere`) o qué decisión lo excluye (`never`).

> **Regla 55.** El editor **DEBE** tomar el veredicto de cada elemento del
> inventario, y **NO DEBE** decidir en su propio código si algo está hecho.

> **Regla 56.** Una entrada del inventario sólo **PUEDE** pasar a `built` cuando
> lo que tiene detrás está implementado y verificado **sin interfaz**, y **DEBE**
> nombrar el test que lo demuestra. Si es una función o un control de las
> paletas, su bloque **DEBE** existir en
> [`../schema/blocks.json`](../schema/blocks.json).

*(Es la regla que cierra el paso al verde falso: `waveform-chart` y
`waveform-graph` figuraban como completados sin hacer nada —ver
[`../whitelist.md`](../whitelist.md) §6.2—. Con esta regla, declararlos hechos
habría exigido nombrar un test que no existía.)*

## 10. Verificación

| Regla | Mecanismo | Estado |
|-------|-----------|--------|
| 22, 23 selección | Tests de `editor/test/edicion.test.mjs`: el clic selecciona, `Shift` suma, el rectángulo selecciona lo que toca, se mueve todo lo seleccionado | **Verificado** en el diagrama, sin estructuras |
| 24 orden de zonas estable | Test de hit-test con elementos superpuestos. El editor resuelve terminal, nodo, cable y fondo, en ese orden (`app.mjs`); falta el test | Pendiente |
| 25 arrastrar no cambia el programa | Compilar antes y después de mover: mismos bytes | Pendiente |
| 26 arrastrar entre ámbitos reasigna | Tests «soltar un nodo dentro de un bucle lo mete y fuera lo saca» y «cablear a través del borde crea el túnel» (`editor/test/edicion.test.mjs`) | **Verificada** (enmendada: gana LabVIEW) |
| 40e While Loop y For Loop | Tests de `editor/test/diagrama.test.mjs` (medidas a 1:1, cotejadas píxel a píxel contra las capturas) y de `edicion.test.mjs` (colocar, mover, estirar, túneles, menús y un bucle hecho con el ratón que se ejecuta) | **Verificada**; lo sin comprobar, en la propia regla |
| 28, 29 borrar arrastra los wires | Test: tras borrar no queda ningún wire huérfano | **Verificada la 28** («borrar un nodo borra sus cables»); la 29: un bucle se va con todo lo suyo, pero aún sin pedir confirmación |
| 40f Case Structure | Tests de `diagrama.test.mjs` y `edicion.test.mjs` (medidas, marcos, menús, compilar y ejecutar) | **Verificada**; lo sin comprobar, en la propia regla |
| 40g Flat y Stacked Sequence | Tests de `diagrama.test.mjs` (borde de película, marcos, túneles, selector y variables locales), `edicion.test.mjs` (colocar, estirar, marcos, menús, cambiar de forma, compilar y ejecutar) y `estructuras.test.mjs` (anchos en el fichero) | **Verificada**; lo sin comprobar, en la propia regla |
| 40h Cadenas en el diagrama y en el panel | Tests de `grafo.test.mjs` (cada función de String con sus terminales y medidas), `estado.test.mjs` (las cuatro paletas), `panel.test.mjs` (control e indicador), `edicion.test.mjs` (constante de varias líneas, Concatenate Strings, un VI de cadenas hecho con el ratón que corre) y `qvi.test.mjs` (guardar y abrir) | **Verificada**; lo sin comprobar, en la propia regla |
| 40i El cluster de error | Tests de `errores.test.mjs` (el cable, la constante y sus ediciones, los dos diálogos, Simple Error Handler y Merge Errors a 32 × 18), `panel.test.mjs` (Error In y Error Out) y `estado.test.mjs` (las dos paletas) | **Verificada**; lo sin comprobar, en la propia regla |
| 40j Arrays de una dimensión | Tests de `panel.test.mjs` (control e indicador de array), `edicion.test.mjs` (constante de array, menú de los túneles indexados), `estado.test.mjs` (la subpaleta Array), `grafo.test.mjs` (sus funciones) y `qvi.test.mjs` | **Verificada** en lo medido; el gesto de estirar el array del panel y el menú del array, sin comprobar (ver la regla) |
| 31 el rechazo explica el motivo | Test: cada causa de `can_connect` produce su mensaje | **Verificado** para dos salidas, dos entradas, tipos incompatibles y ciclo (`grafo.test.mjs`); la de ámbito ya no sale en el editor: un cable entre ámbitos crea el túnel (regla 40e); el rechazo sigue en `Gr.conectar` |
| 32 sustituir en fan-in | Test «un cable a una entrada ocupada sustituye al anterior» | **Verificado** |
| 36, 37 teclado | Test de interacción | **Verificada la 36** («la selección se mueve con las flechas…»); la 37, pendiente |
| 38–40 sincronización | Test: crear, borrar y retipar desde cada lienzo | Pendiente |
| 42 deshacer | Test «deshacer vuelve atrás un gesto entero» (`editor/test/edicion.test.mjs`) | **Verificada** en el diagrama |
| 52, 55 lo declarado se pinta, y lo pintado está declarado | Test de pintado sin pantalla contra el inventario: cada elemento pintado tiene su entrada, y cada entrada se pinta en su orden (`editor/test/vista.test.mjs`) | **Verificado** para el *Front Panel* y el *Block Diagram* |
| 52 donde LabVIEW lo pone | Test de posiciones: cada elemento de la barra, a 2 px como mucho de su sitio en las capturas («la barra cae donde en LabVIEW») | **Verificado** para el *Front Panel* y el *Block Diagram* |
| 53 un hueco no actúa | Test de interacción: el clic, el clic derecho en el lienzo y un atajo sólo abren la explicación, y Esc la cierra (`editor/test/estado.test.mjs`) | **Verificado**. Que no cambie el VI es trivial mientras no haya modelo |
| 53b un contenedor declarado se abre | Tests de la paleta de funciones: el clic derecho en el diagrama la abre; una categoría con contenido se abre y se cierra; una sin contenido sólo se explica (`editor/test/estado.test.mjs`) | **Verificado** |
| 54 la explicación está completa | Esquema del inventario: cada veredicto exige su campo y sólo el suyo; test de la explicación (`editor/test/inventario.test.mjs`) | **Verificado** |
| 56 `built` exige prueba | Esquema: `built` exige `prueba`. Test: la prueba existe y el bloque está en `blocks.json` | **Verificado**. Lo único `built` son las flechas dobles de la paleta, con su test |

## 11. Pendientes

| # | Cuestión | Bloquea |
|---|----------|---------|
| 1 | **Deshacer y rehacer** (§8) | Nada de la spec, pero es la mayor deuda funcional |
| 2 | Comando explícito de "mover al ámbito" (§3.3) | Nada; es refinamiento de la regla 26 |
| 3 | Salto exacto de `Shift`+flecha: ¿8 px o 12 px? | Nada. Abierto en `06-visual.md` §1.3 desde el principio. El editor usa 8, provisional: falta comprobarlo en LabVIEW |
| 4 | Selección por rectángulo de arrastre | Sin especificar. El editor web la tiene como LabVIEW: selecciona lo que toca el rectángulo, y `Shift` suma |
| 5 | Desglosar el inventario área a área, con capturas de la referencia delante (DT-035 §5 y §8). **Empezado**: el *Project Explorer*, el *Front Panel*, el *Block Diagram* y la paleta de funciones, 127 entradas; el contenido de los menús, no | Que las reglas 52–56 tengan algo que comprobar |
