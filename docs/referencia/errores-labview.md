# El cluster de error en LabVIEW — lo medido

> Informativo. Describe lo comprobado en LabVIEW 2026 Q3 Community (VM Win11,
> 1920 × 1080, 100 %) el 2026-10-02, construyendo y ejecutando VIs de usar y
> tirar (nada guardado). Método: [`capturar-labview.md`](capturar-labview.md).
> Cada afirmación cita su captura (carpeta `capturas-labview/errores/`, fuera de
> git); lo que no se probó va marcado **sin comprobar**. Las reglas que salen de
> aquí están al final.

## 1. El tipo

Cluster de **3 elementos**, en este orden (Context Help sobre el cable,
`09b-help-cable-recorte.png`):

| # | etiqueta | tipo |
|---|----------|------|
| 1 | `status` | booleano (TRUE o FALSE) |
| 2 | `code` | **I32** (long, −2147483648 a 2147483647) |
| 3 | `source` | cadena |

- Un Unbundle By Name cableado a un error se auto-rellena con `status` como
  primer elemento (`08-w.png`); el orden de arriba coincide con el de un Unbundle
  completo (el Unbundle sin cablear sale con 0 elementos, `13.png`; no se llegó a
  ver sus 3 salidas rotuladas: **sin comprobar**, el orden sale del Context Help).
- **Cable de error en el diagrama** (`08-w.png`, píxeles medidos): **3 px de
  grueso**; borde de 1 px arriba y abajo `#7f7f00` (oliva) y fila central en
  dashes de 2 px amarillo `#ffff00` / 2 px negro `#000000` (patrón `YYKK`
  repetido). Cluster de datos de otros tipos tienen otro color (cadena rosa,
  I32 azul, DBL naranja, path verde azulado; `221-select-i32-dbl.png`,
  `33.png`).
- **Terminal de un control/indicador de error en el diagrama**: icono 32 × 32
  con marco oliva doble y el dibujo de cluster (barras rosa, naranja, verde,
  azul), con la flecha de dirección y la etiqueta a un lado (`03-ctl.png` →
  `08-w.png`). Su etiqueta por defecto: `error in (no error)` (control) y
  `error out` (indicador); con varios controles se numeran `... 2`, `... 3`
  (`66.png`).
- **Constante** (Error Cluster Constant): marco oliva fino con `F` (verde), `0`
  (azul) y un campo rosa vacío (`202.png`). Valor por defecto: status FALSE,
  code 0, source vacía.
- Ayuda de elementos (`68.png`): sobre `source` el Context Help dice «source
  describes the origin of the error or warning» y remite a *Explain Error /
  Explain Warning* del menú contextual del control.

## 2. Controles del panel

Se pusieron `Error In 3D.ctl` y `Error Out 3D.ctl` (Quick Drop, Ctrl+Espacio;
Context Help «Error In 3D.ctl» / «Error Out 3D.ctl», `02-qd.png`, `03-ctl.png`).
**No se recorrió Controls ▸ Modern ▸ Array, Matrix & Cluster ni otras paletas:
sin comprobar** si existen más variantes (Classic, Silver, System).

Aspecto (`03-ctl.png`, `18.png`, recorte ×4 `18b-error-out-recorte-x4.png`):

- Gris plano con relieve 3D. Etiqueta arriba a la izquierda del propio control
  («error in (no error)»; «error out» sale con fondo negro mientras se edita).
- Cuerpo del Error Out: **155 × 121 px** (x 735‥889, y 454‥574; la etiqueta
  ocupa 437‥452 encima). Error In: mismo cuerpo, ≈ 152‥155 px de ancho.
- Fila superior: rótulo `status` y, a su derecha, rótulo `code`.
  - `status`: pulsador cuadrado de ~16 px con **✔ verde** cuando es FALSE y
    **✘ rojo** cuando es TRUE (`35.png`, `36-error-in-5000.png`).
  - `code`: campo numérico con prefijo `d` (representación I32) y, en el
    control, botones ▲▼; en el indicador, el campo en gris sin botones.
- Debajo, rótulo `source` y una **caja de texto de ~4 líneas** con barra de
  desplazamiento vertical (clara en el control, gris en el indicador). Admite
  varias líneas y se parte por palabras (`41.png`).
- **Valor por defecto del Error In**: status FALSE (✔), code 0, source vacía; el
  rótulo dice «(no error)» (`03-ctl.png`).
- Editables en el panel con la herramienta automática: un clic en el status
  alterna; doble clic en `code` y teclear; clic en `source` y teclear, Ctrl+Intro
  confirma (`35.png`). **Sin comprobar**: menú contextual del control (Explain
  Error…), tamaños de otras fuentes.

## 3. Paso del error por una función con `error in` / `error out`

Función: **Read from Text File** (File I/O). Terminales (Context Help,
`22.png`): entradas `prompt`, `file (use dialog)`, `count`, `error in`; salidas
`refnum out`, `text`, `cancelled`, `error out`. Con `file` = `C:\Windows\win.ini`:

| error in | resultado | captura |
|----------|-----------|---------|
| (F, 0, «») | **hace su trabajo**: `text` = primera línea del fichero («; for 16-bit app…»), `error out` = (F, 0, «») | `34-baseline-sin-error.png` |
| **(T, 5000, «prueba»)** | **NO hace su trabajo**: `text` sale **vacía**; `error out` = **el mismo error** (T, 5000, «prueba») sin tocarlo; no sale ningún diálogo (error out cableado) | `36-error-in-5000.png` |
| **aviso (F, 5000, «prueba»)** | **sí hace su trabajo** (`text` con la línea del fichero) y `error out` = el mismo aviso (F, 5000, «prueba») | `37-warning-5000.png` |

Es decir: status TRUE ⇒ la función no ejecuta y reenvía el cluster intacto;
status FALSE con code ≠ 0 ⇒ ejecuta y reenvía el aviso.

Cuando la propia función produce el error (path inexistente `C:\noexiste.txt`),
`error out` valió (`41-error-real-7.png`, ampliado en `41b-source-x4.png`):
**status TRUE, code 7, source** =
«Read from Text File in Untitled 4<APPEND>» y, en línea siguiente,
`C:\noexiste.txt` (la caja lo parte en 3 líneas: «Read from Text File in» /
«Untitled 4<APPEND>» / «C:\noexiste.txt»). `text` sale vacía. Formato del
source: `<nombre de la función> in <nombre del VI>` + marcador `<APPEND>` + el
detalle (aquí el path). Si el salto de línea antes del path es `\n` o `\r\n`:
**sin comprobar**.

## 4. Manejo automático de errores

(`42‥47`, `44-dialogo-error-automatico.png`, `44b-dialogo-x3.png`)

- Con `error out` de la función **sin cablear** y un error real (code 7), al
  ejecutar sale un **diálogo modal** *sin texto de título* (barra con el icono de
  LabVIEW y la ✕), con:
  - icono rojo ✘ (círculo) y en **negrita**: «Error 7 occurred at Read from Text
    File in Untitled 4»;
  - en negrita «Possible reason(s):»;
  - «LabVIEW: (Hex 0x7) File not found. The file might be in a different location
    or deleted. Use the command prompt or the file explorer to verify that the
    path is correct.»;
  - línea con el source de detalle: `C:\noexiste.txt`;
  - enlace «Search ni.com for error»;
  - botones **Continue** (por defecto) y **Stop**.
- Durante el diálogo el VI está **en ejecución** (botón Stop rojo activo). Con
  *Continue* el VI termina su ejecución y vuelve a reposo (`45.png`); con *Stop*
  también acaba y queda en reposo (`47.png`). La diferencia (seguir con los
  nodos posteriores frente a abortar) **no se pudo ver** porque el VI de prueba
  tenía un solo nodo: **sin comprobar**.
- Con `error out` **cableado** a un indicador, el mismo error **no saca ningún
  diálogo**: queda en el cluster (`41-error-real-7.png`).
- **Dónde se activa/desactiva**:
  - Por VI: **File ▸ VI Properties** (Ctrl+I) ▸ categoría **Execution** ▸ casilla
    **«Enable automatic error handling»**, marcada por defecto
    (`50-vi-properties-execution.png`). Desmarcada, el mismo VI corre sin diálogo
    (`51.png`, `52-auto-handling-desmarcado.png`). Categorías del selector:
    General, Memory Usage, Documentation, Revision History, Editor Options,
    Protection, Window Appearance, Window Size, Window Run-Time Position,
    Execution, Print Options.
  - Global: **Tools ▸ Options ▸ Block Diagram ▸ Error Handling**
    (`56-options-block-diagram-errores.png`): «Enable automatic error handling in
    new VIs» ☑, «Enable automatic error handling dialogs» ☑, «Log unwired
    errors» ☐ (con «Log file for current session»).
- **Lista de errores** (VI roto): al ejecutar un VI roto se abre la ventana
  **Error list** (`75-lista-de-errores-vi-roto.png`): «Items with errors» (los VIs
  abiertos con ✘), «N errors and warnings» con casilla «Show Warnings», panel
  *Details*, botones Close / Show Error / Help. Ver §8.

## 5. Dialog & User Interface, errores

Subpaleta **Programming ▸ Dialog & User Interface** (`59-paleta-dialog-ui.png`):
**4 columnas**, 23 elementos, en este orden (nombres por tooltip):

1. One Button Dialog · Two Button Dialog · Three Button Dialog.vi · **Simple Error Handler.vi**
2. **General Error Handler.vi** · **Clear Errors.vi** · **Error Ring** · **Merge Errors**
3. **Error Cluster From Error Code.vi** · **Find First Error.vi** · **Error Cluster Constant** · Multiple Errors
4. Prompt User for Input · Display Message to User · Write to System Log.vi · Wait For Front Panel Activity
5. Generate Front Panel Activity · Color Box Constant · Listbox Symbol Ring Constant · Events
6. Menu · Cursor · Help

*Explain Error* no está en la paleta: está en **Help ▸ Explain Error…** (§6;
menú Help en `105-menu-help.png`). Los VIs de error viven en
`vi.lib\Utility\error.llb` (Context Help da la ruta, `85-clear-errors-ayuda.png`,
`60b-simpleerrorhandler-hover.png`).

Terminales (Context Help; `60-ctx-generalerr-clearerrors.png`,
`61-ctx-errorring-merge.png`, `62-ctx-errfromcode-findfirst.png`,
`63-ctx-errconst-multiple.png`):

| Función | Entradas | Salidas |
|---------|----------|---------|
| Simple Error Handler | `error code (no error:0)` I32, `error source (" ")`, `type of dialog (OK msg:1)` U16, `error in (no error)` | `error?`, `code out`, `source out`, `error out`, `message` |
| General Error Handler | `[user-defined descriptions]`, `[user-defined codes]`, `[error code (0)]`, `[error source (" ")]`, `search ni.com link visible?(T)`, `type of dialog (OK msg:1)`, `error in (no error)`, `[exception action] (none:0)`, `[exception code]`, `[exception source]` | `error?`, `code out`, `source out`, `message`, `error out` |
| Clear Errors | `specific error code to clear…`, `error in (no error)` | `specific error cleared?`, `error out` |
| Merge Errors | `error in 0`, `error in 1`, … `error in n-1` (nodo extensible hacia abajo; nace con 2) | `error out` |
| Error Cluster From Error Code | `is warning? (False)`, `show call chain (False)`, `error code (0)`, `error message ("")`, `error in (no error)` | `error out` |
| Find First Error | `error codes`, `error in (no error)`, `source messages` | `error?`, `error out` |

Error Ring: anillo con `?!` (Context Help: «select and pass NI or custom error
codes»). Error Cluster Constant: ver §1. Merge Errors, a escala 1:1, mide
32 × 18 px con 2 entradas (587‥619 × 424‥442, `71.png`).

### Comportamiento comprobado

**Merge Errors** (2 entradas, `error in 0` arriba y `error in 1` abajo; capturas
`80`‥`84`):

| entrada 0 (arriba) | entrada 1 | `error out` |
|--------------------|-----------|-------------|
| aviso (F,100,«w1») | error (T,200,«e2») | **el error** (T,200,«e2») — gana el error aunque esté debajo (`80-merge-aviso-arriba-error-abajo.png`) |
| error (T,100,«w1») | error (T,200,«e2») | **el primero de arriba** (T,100,«w1») (`81-merge-dos-errores.png`) |
| aviso (F,100,«w1») | aviso (F,200,«e2») | **el primer aviso** (F,100,«w1») (`82-merge-dos-avisos.png`) |
| (F,0,«w1») sin error | aviso (F,200,«e2») | **el aviso** (F,200,«e2»): un code 0 con status FALSE no cuenta aunque lleve source (`83-merge-sin-error-arriba.png`) |
| (F,0,«w1») | (F,0,«e2») | (F,0,«w1») — la primera entrada tal cual, con su source (`84-merge-sin-error-ninguno.png`) |

Regla: errores antes que avisos; dentro de cada clase, de arriba abajo. Con 3 o
más entradas la regla no se pudo comprobar (el cableado de 3 entradas salió
roto, `75-lista-de-errores-vi-roto.png`): **sin comprobar** con n ≥ 3, aunque
el orden «de arriba abajo» es el que cabe esperar.

**Clear Errors** (`87-clear-errors-resultado.png`): con error in (T,5000,
«prueba») → `error out` = **(F, 0, «»)**: status a FALSE, code 0, source vacío.
La ayuda lo dice igual (`85-clear-errors-ayuda.png`: «Resets the error status to
no error, code to 0, and source to an empty string… By default, this VI ignores
all errors. Wire an error code value to *specific error code to clear* if you
only want to ignore a specific error»). **Sin comprobar**: el uso de *specific
error code to clear* y el comportamiento con un aviso a la entrada.

**Simple Error Handler** (con 5 indicadores cableados, `96`‥`104`):

- Con error in (T,5000,«prueba») sale un **diálogo modal** *sin título* con el
  texto «**Error 5000 occurred at prueba**» (el source va tal cual, sin «in
  VI») seguido del párrafo de código no definido (§6) y dos botones, **OK**
  (por defecto) y **Why not found?** — sin icono de error
  (`102-simple-error-handler-dialogo-5000.png`, ampliado
  `102b-dialogo-x2.png`). Es un diálogo distinto al del manejo automático (§4):
  allí hay icono ✘, «Possible reason(s):» y *Continue/Stop*.
- Salidas con ese error (`103-simple-error-handler-salidas-5000.png`):
  `error?` = **TRUE**, `code out` = **5000**, `source out` = **«prueba»**,
  `error out` = (T, 5000, «prueba») (el mismo cluster), `message` = texto que
  empieza por «Error 5000 …» (el indicador era estrecho y sólo enseñó esa
  línea; coincide con el diálogo).
- Sin error (F,0,«») **no sale diálogo**; `error?` = FALSE, `code out` = 0,
  `source out` = «», `error out` = (F,0,«»), `message` = «**No Error**»
  (`104-simple-error-handler-sin-error.png`).
- **Sin comprobar**: los demás valores de `type of dialog` (por defecto 1 =
  «OK msg»), General Error Handler (sólo se comprobaron sus terminales) y
  Find First Error.

**Error Cluster From Error Code.vi**: sólo se comprobaron sus terminales y la
ayuda (`62-ctx-errfromcode-findfirst.png`: «Converts an error or warning code to
an error cluster… Passing *error code* 0 means that no error occurred and the VI
does not modify the error cluster»). Qué `source` pone: **sin comprobar**.

## 6. Códigos y textos (Explain Error)

Ventana **Help ▸ Explain Error…** (`106-explain-error-vacio.png`): título
«Explain Error»; a la izquierda un cluster «Error Cluster» editable con `Status`
(arranca TRUE, ✘), `Code` (numérico con ▲▼), `Hex Code` (prefijo `0x`, se
actualiza solo), `Source`; abajo el enlace «Search ni.com for additional
information about this error»; a la derecha el cuadro «Explanation».

Textos obtenidos (capturas `107-explain-*.png`, `108-explain-aviso-7.png`,
`109-explain-source.png`). La primera línea es
«Error N occurred at <source>» y, sin source, **«…at an unidentified location»**;
con status FALSE dice **«Warning N occurred …»**. Luego «**Possible
reason(s):**» y el texto:

| code | texto tras «Possible reason(s):» |
|------|----------------------------------|
| 1 | «LabVIEW: (Hex 0x1) An input parameter is invalid. For example if the input is a path, the path might contain a character not allowed by the OS such as ? or @.» |
| 2 | **dos** razones separadas por una línea de signos `=` (26): «LabVIEW: (Hex 0x2) Memory is full.» / «LabVIEW: (Hex 0x2) ERROR_FILE_NOT_FOUND.» |
| 7 | «LabVIEW: (Hex 0x7) File not found. The file might be in a different location or deleted. Use the command prompt or the file explorer to verify that the path is correct.» |
| 56 | «LabVIEW: (Hex 0x38) The network operation exceeded the user-specified or system time limit.» |
| 5000 (sin definir) | sin «Possible reason(s)»: «This error code is undefined. Undefined errors might occur for a number of reasons. For example, no one has provided a description for the code, or you might have wired a number that is not an error code to the error code input. Additionally, undefined error codes might occur because the error relates to a third-party object, such as the operating system or ActiveX. For these third-party errors, you might be able to obtain a description of the error by searching the Web for the error code (5000) or for its hexadecimal representation (0x00001388).» |

Formato del hex: `0x` + el código en mayúsculas sin ceros a la izquierda en la
ventana (`0x1388` para 5000); en el texto de código no definido, 8 dígitos
(`0x00001388`).

**Origen de los textos**: son **ficheros de LabVIEW**, no código del VI.
Se listaron (por SSH, sólo lectura) en
`C:\Program Files\National Instruments\LabVIEW 2026\resource\errors\English\`:
`LabVIEW-errors.txt` (2529 entradas, 360 kB), `Analysis-errors.txt` (345),
`OS and Network Services-errors.txt` (92), `LabVIEW WSN-errors.txt` (52),
`NI-Reports-errors.txt` (34), `Measure-errors.txt` (5). Son XML:
`<nierror code="7">LabVIEW: (Hex 0x7) File not found. …</nierror>`; un código con
varias entradas (el 2) aparece repetido y Explain Error las une con `=====`.
Los códigos propios del usuario van en `user.lib\errors` (carpeta vacía en esta
instalación). No se consultó ninguna ayuda en línea para esto.

## 7. El error en estructuras

Confirmación (no se ejecutó): un `error` cableado a **Unbundle By Name** muestra
`status`, y la salida booleana se cablea al terminal de condición (stop) de un
While Loop sin romper el VI (`244-while-status-a-stop.png`; terminal de stop = ✱
rojo en cuadro verde, la `i` en azul). El cable booleano de ese tramo es verde
punteado fino. **Sin comprobar**: el túnel con shift register del error, y el OR
con el botón Stop.

## 8. Túneles de Case y Select (encargo adicional)

Todo en el diagrama de un VI nuevo, con `Case Structure` booleana (frames `True`
y `False`; selector sin cablear salvo indicación) y `Select`
(Comparison). Context Help de Select: «Returns the value wired to the t input or
f input, depending on the value of s» (`204.png`); terminales `t`, `s`, `f`,
salida `s? t:f`; icono 26 × 26 aprox.

1. **Cluster en cada marco** (Error Cluster Constant en `True` y en `False`,
   cableadas al borde derecho): el primer cableado crea un túnel de salida
   *hueco* (blanco, `225.png`) que se **rellena** con el color del cluster
   (oliva) en cuanto el otro marco también lo conecta (`226.png`,
   `229-case-tunel-cluster-error.png`). **El túnel es de tipo cluster**: un
   Unbundle By Name cableado al túnel muestra `status`, y el Context Help del
   cable dice «Data type of wire: error constant (cluster of 3 elements)»
   (`230.png`). Se «corrió» sólo en lo del tipo (el selector estaba sin cablear
   y el VI roto por eso); **sin comprobar** la ejecución real con el selector
   cableado.
2. **I32 en un marco y DBL en otro**: el túnel pasa a **DBL** (naranja)
   (`233-case-tunel-i32-dbl-marco-false.png`). En el marco del I32 el cable es
   azul y **el punto de coerción rojo aparece dentro del túnel, en su terminal
   interior, donde entra el cable I32** (`234-case-tunel-i32-dbl-marco-true.png`,
   zoom `234b-tunel-coercion-zoom.png`). El túnel de salida tomó el tipo del DBL
   aunque el I32 se cableó primero (el túnel nació azul/hueco y se volvió
   naranja al cablear el DBL).
3. **Cadena en un marco y número en el otro**: el cable del marco de la cadena
   queda **roto** (línea negra discontinua con ✘ roja entre una punta rosa y una
   naranja, `238-case-tunel-cadena-vs-dbl.png`, `235-…roto.png`); el túnel
   conserva el tipo del otro marco (DBL). En el *Error list* (`239-lista-*.png`,
   `240-lista-tipos-distintos.png`) el mensaje es «**You have connected two
   terminals of different types.**» y el *Details*: «These cannot be wired
   together because their data types (numeric, string, array, cluster, etc.) do
   not match. Show the Context Help window to see what data type is required.
   The type of the source is string. The type of the sink is double [64-bit
   real (~15 digit precision)].» Además salen, por el selector sin cablear,
   «Case Structure: Unwired selector» (Details: «The Case structure must have a
   Boolean, numeric or enumerated input wired to its selector terminal (the
   '?')»), y «<función>: Contains unwired or bad terminal» (Details: «One or more
   required inputs to this function are not wired or are wired incorrectly. Show
   the Context Help window…»). Un cable sin origen da «This wire connects one or
   more data sinks but has no source.» (`237.png`).
4. **Select**:
   - **dos clusters de error** en `t` y `f`: acepta ambos, los cables quedan
     normales (amarillo) y la salida se conecta a un Error Out sin romperse
     (`212-select-clusters.png`). Context Help del terminal: «f (cluster of 3
     elements) status / code / source».
   - **dos cadenas**: funciona; el cable de salida es rosa, hacia un indicador de
     cadena sin romper (`218-select-cadenas.png`).
   - **I32 en `t` y DBL en `f`**: acepta; la **salida es DBL** (cable naranja al
     indicador DBL) y el **punto de coerción rojo está en el terminal `t`** (la
     entrada del I32) del propio Select (`221-select-i32-dbl.png`, zoom
     `221b-select-i32-dbl-recorte.png`).
   - **Sin comprobar**: el valor en ejecución; Select con tipos incompatibles
     (cadena/número); `s` sin cablear en esas pruebas (no marcó VI roto en la de
     clusters, ver `212-…`; no se midió con rigor).

## Reglas que Telekino debería calcar

1. El cluster de error es `{status: bool, code: I32, source: string}` en ese
   orden; wire amarillo con dashes negros, 3 px, borde oliva.
2. Error In: por defecto (FALSE, 0, ""), rótulo «error in (no error)»; Error Out:
   rótulo «error out». Status FALSE = ✔ verde, TRUE = ✘ rojo; `code` I32;
   `source` multilínea con scroll.
3. Una función con `error in`/`error out` **no ejecuta** con status TRUE: sale el
   mismo cluster y las demás salidas a su valor vacío/por defecto; con aviso
   (FALSE, code ≠ 0) **sí ejecuta** y propaga el aviso.
4. El `source` de un error de función = `«<función> in <VI>»` + `<APPEND>` + detalle.
5. Manejo automático de errores: si `error out` de un nodo no está cableado y hay
   error TRUE, diálogo modal («Error N occurred at <función> in <VI>», «Possible
   reason(s):», texto de la tabla, enlace «Search ni.com for error», botones
   **Continue** / **Stop**). Desactivable por VI (VI Properties ▸ Execution ▸
   «Enable automatic error handling», activo por defecto) y por opciones
   (Tools ▸ Options ▸ Block Diagram ▸ Error Handling).
6. Merge Errors: errores antes que avisos; en cada clase, el primero de arriba
   abajo; sin ninguno, la primera entrada tal cual. Un `code` 0 con status FALSE
   no cuenta como aviso.
7. Clear Errors: salida (FALSE, 0, ""). Simple Error Handler: sin error →
   `error?` F, code 0, source "", message «No Error», sin diálogo; con error →
   diálogo «Error N occurred at <source>» + explicación, botones OK / «Why
   not found?» (código no definido), `error?` T y pasa el cluster.
8. Explain Error: cabecera «Error|Warning N occurred at <source|an unidentified
   location>»; «Possible reason(s):» + `LabVIEW: (Hex 0x…) texto`; varias
   razones se separan con `=====`; código no definido → el párrafo «This error
   code is undefined…». La tabla de textos son ficheros XML por familia
   (`<nierror code="N">`), no código.
9. Túnel de salida de Case: tipo del único tipo compatible; I32+DBL → túnel DBL
   con **punto de coerción en el terminal interior del marco del I32**; cadena
   vs número → cable roto con «You have connected two terminals of different
   types.»; clusters iguales → túnel cluster. Select(t,f): salida del tipo
   «mayor» (DBL), punto de coerción en el terminal del I32.
10. Subpaleta Dialog & User Interface: 4 columnas, el orden de la lista de §5.
