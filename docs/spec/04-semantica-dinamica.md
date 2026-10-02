# 04 — Semántica dinámica

> Estado: **BORRADOR** — pendiente de revisión
> Normativo. Define qué **hace** un VI al ejecutarse.
> Requiere [`03-semantica-estatica.md`](03-semantica-estatica.md).

## 1. Modelo de ejecución

Telekino ejecuta por **flujo de datos**:

> **Regla 11.** Un nodo se ejecuta cuando **todos** sus puertos de entrada tienen
> valor, y no antes. Al terminar, sus puertos de salida tienen valor.

Un puerto de entrada tiene valor si tiene un *wire* cuyo origen ya se ejecutó, o
si el catálogo le declara un valor por defecto y no tiene wire.

De ahí sale todo lo demás: no hay orden de sentencias, sólo dependencias.

Comprobado en LabVIEW 2026 Q3 (`capturas-labview/run/`, DT-040):

> **Regla 11b.** Un indicador se escribe **cuando su terminal se ejecuta**, y el
> panel lo enseña en ese momento, con el VI todavía corriendo; no al acabar.

> **Regla 11c.** Un control se lee **cuando su terminal se ejecuta**. Uno sin
> nada antes —fuera de un bucle— se lee al empezar el VI: cambiarlo después no
> cuenta. Dentro de un bucle, se lee en cada vuelta.

> **Regla 11d.** Un Run no borra los indicadores: conservan el valor del Run
> anterior hasta que se les escribe otro.

## 2. El catálogo de bloques

La autoridad es [`../schema/blocks.json`](../schema/blocks.json): 42 bloques
especificados, 2 declarados sin implementar y 1 retirado.

Se extrajo **ejecutando** el registro de la implementación en Red, no
transcribiéndolo. Cada bloque declara categoría, puertos de entrada y salida con
sus tipos y su orden, valores por defecto, y las marcas `side-effect`,
`blocking`, `dynamic-ports` y `capability`.

## 3. Diferencias respecto al registro en Red

*(informativo, pero cada línea es un cambio deliberado)*

### 3.1 Nombres de puerto normalizados

Cuatro puertos tenían nombres que no seguían ninguna convención:

| Bloque | Antes | Ahora | Motivo |
|--------|-------|-------|--------|
| `cluster-control` | `out` | `result` | Todas las salidas simples se llaman `result` |
| `cluster-indicator` | `in` | `value` | Todos los indicadores reciben por `value` |
| `unbundle` | `cluster-in` | `value` | Ídem |
| `waveform-graph` | `array` | `value` | Ídem |

Cambiarlos ahora es gratis —el corpus se reescribe de todas formas— y evita que
cada uno haya que recordarlo por separado.

### 3.2 `iter` desaparece

Era un pseudo-bloque cuya única salida era el contador de iteración. Se sustituye
por el terminal `estructura.i`, que no necesita existir como nodo. Elimina de
paso los pseudo-identificadores negativos que lo referenciaban.

### 3.3 Bloques que ganan variables de tipo

`build-array`, `index-array`, `array-size`, `array-subset`, `arr-indicator`,
`arr-const` y `arr-control` pasan a declararse con variables de tipo, según
[`03-semantica-estatica.md`](03-semantica-estatica.md) §3.6.

### 3.4 Bloques declarados sin implementar

`waveform-chart` y `waveform-graph` figuran en una sección aparte. **No se
especifica su semántica**, porque no la tienen: no declaran emisión y el
compilador genera para ellos un lienzo vacío que nunca se actualiza, pese a estar
marcados como completados. Ver [`../whitelist.md`](../whitelist.md) §9.

## 4. Orden de ejecución

### 4.1 Está deliberadamente sin especificar

> **Regla 12.** El orden relativo de dos nodos **sin dependencia de datos entre
> ellos** no está especificado. Una implementación **PUEDE** ejecutarlos en
> cualquier orden, y **PUEDE** cambiarlo entre ejecuciones o entre versiones.

Es lo que hace LabVIEW, y es lo que permite optimizar y paralelizar.

> **Regla 12b.** Dos nodos sin dependencia de datos entre ellos **corren a la
> vez** cuando alguno tarda: un Wait de 1000 ms y otro de 2000 ms en ramas
> distintas acaban a 1 s y a 2 s, y el VI a los 2 s; un bucle sigue girando
> mientras tanto. Lo que no depende de nada que tarde corre al empezar.

> **Consecuencia verificable.** Como el orden no depende de la posición en el
> lienzo, **mover un nodo no puede cambiar el resultado**. Junto con el invariante
> de presentación de [`02-sintaxis.md`](02-sintaxis.md) §2, esto se comprueba
> compilando el mismo VI con distintos `layout` y comparando los módulos.

### 4.2 Cuando el orden sí importa: efectos laterales

La regla 12 es inofensiva para bloques puros. **No lo es** para los que llevan la
marca `side-effect`: dos `display`, o dos escrituras a un instrumento, producen
resultados distintos según el orden.

> **Regla 13.** Para forzar un orden entre nodos con efecto lateral **DEBE**
> usarse una dependencia de datos explícita o, como en LabVIEW, una estructura
> de secuencia (Flat o Stacked Sequence, M4). *(Enmendada el 2026-10-01: decía
> que Telekino no tendría secuencias; LabVIEW las tiene y se calcan.)*

Los bloques de hardware ya están diseñados para eso: `tcp-write` recibe
`connection-in` y devuelve `connection-out` precisamente para poder encadenarse.

```
tcp-open → tcp-write → tcp-write → tcp-read → tcp-close
           (el refnum encadenado impone el orden)
```

> ⚠️ **`display` no tiene forma de encadenarse.** Dos `display` en el mismo
> diagrama tienen orden indeterminado y no hay manera de fijarlo. Es una
> limitación real que se hereda; queda anotada en §9.

### 4.3 El refnum debe ser un valor de verdad

> **Regla 14.** Un *refnum* **DEBE** identificar el recurso concreto que abrió la
> operación que lo produjo. Dos `tcp-open` en el mismo diagrama **DEBEN** dar dos
> conexiones independientes.

*(En la implementación en Red esto era falso: `tcp` era un singleton global,
`_tcp-read-helper` recibía la conexión y **la ignoraba**, y dos `tcp-open`
compartían socket en silencio. El encadenamiento de refnums del Issue #19 era
decorativo. Ver [`../whitelist.md`](../whitelist.md) §6.1. La tabla de recursos
del host lo arregla de raíz.)*

## 5. Estructuras

### 5.1 While Loop

1. Los túneles de entrada se evalúan **una vez**, antes de la primera iteración.
2. Los shift registers toman su valor `init`.
3. Cada iteración: se ejecuta el cuerpo; `estructura.i` vale 0 en la primera.
4. Al final de la iteración se evalúa `condition`. Si es **cierta**, el bucle
   **termina**.
5. Los túneles de salida y `estructura.sr` entregan el valor de la última
   iteración.

> **Regla 15.** El cuerpo se ejecuta **al menos una vez**: la condición se
> comprueba al final. Es un `do…until`, no un `while`.

*(Coincide con LabVIEW y con la implementación en Red, que emite `until [...]`.)*

### 5.2 For Loop

Igual, salvo que `count` se evalúa **una vez antes de empezar** y determina el
número de iteraciones.

> **Regla 16.** Si `count` es cero o negativo, el cuerpo **NO DEBE** ejecutarse
> ninguna vez. Los túneles de salida entregan entonces el valor por defecto de su
> tipo y los shift registers, el inicial. *(Comprobado en LabVIEW 2026 Q3 el
> 2026-10-01: N = 0 y N = -1 con un túnel de salida de un escalar dan 0; los
> shift registers, sin probar.)*

> **Regla 16b.** Un bucle **cede** mientras gira: cada pocos milisegundos deja
> correr a las demás ramas, al panel y a Abort, aunque su cuerpo no espere nada
> (DT-041). Los indicadores de dentro se pintan en vivo; un control de dentro se
> lee en cada vuelta. El terminal de iteración es un I32 que no pasa de 2³¹ − 1.

### 5.3 Case Structure

1. Se evalúa `selector`.
2. Se ejecuta **exactamente un** marco: el primero cuyo `match` contenga el valor,
   o el marco `default` si ninguno lo contiene.
3. Los marcos no elegidos **NO DEBEN** ejecutarse, ni siquiera sus efectos
   laterales.

> **Regla 17.** Todo túnel de salida de una case structure **DEBE** recibir un
> valor en **todos** los marcos, salvo que tenga **Use Default If Unwired**: un
> marco que no lo cablea da entonces el valor por defecto de su tipo. Sin esa
> opción, un marco que no lo asigna es un error de compilación. *(Enmendada el
> 2026-10-01: LabVIEW tiene esa opción.)*

> **Regla 17b.** El selector es un booleano o un entero; un decimal se redondea
> al entero más cercano, al par en un empate (2,5 → 2). Un selector numérico
> necesita un marco Default; uno booleano, sus marcos True y False. Un valor no
> puede estar en dos marcos. *(Comprobado en LabVIEW 2026 Q3 el 2026-10-01: un DBL al selector se
> coerciona a entero con 2,5 → marco 2, 1,5 → 2 y 0,5 → 0.)*

*(Sin esta regla, el valor de salida dependería de qué marco se ejecutó, y podría
no existir. LabVIEW exige lo mismo.)*

### 5.3b Flat y Stacked Sequence

> **Regla 17c.** Los marcos de una secuencia corren en orden, cada uno cuando
> acaba el anterior, y un marco sólo pasa datos a los de después. En una **Flat
> Sequence**, lo que sale de un marco sale **al acabar ese marco** (comprobado en
> LabVIEW 2026 Q3); en una **Stacked Sequence**, al acabar el último (ayuda de
> NI).

### 5.4 Shift registers y túneles

| Elemento | Cuándo se lee | Cuándo se escribe |
|----------|---------------|-------------------|
| Túnel `in` | Una vez, antes de la primera iteración | — |
| Túnel `out` | — | Al final de cada iteración; vale el de la última |
| `sr.left` | Al principio de cada iteración | — |
| `sr.right` | — | Al final de cada iteración |
| `estructura.sr` | Tras terminar el bucle | — |

## 6. Comportamiento observable en los casos límite

Esta sección existe porque **el corpus dorado compara valores mostrados**, y
estas diferencias cambian esos valores.

### 6.1 Formato de números

> **Regla 18.** La conversión de número a cadena al mostrar un
> indicador **DEBE** producir el mismo texto en toda plataforma y con cualquier
> configuración regional. El separador decimal **DEBE** ser el punto.

*(Dos motivos concretos. Uno: Red produce `"1.0"` para el número 1.0 mientras que
el formateo por defecto de Rust produce `"1"` — si no se fija, medio corpus
dorado falla por una diferencia de formato. Dos: GTK-004 documenta que la
aritmética de coma flotante actual **depende de la configuración regional** sin
`LC_ALL=C`, así que el oráculo heredado tiene una dependencia de entorno no
declarada.)*

**Pendiente:** fijar el formato exacto —cuántos decimales, notación científica a
partir de qué magnitud— como parte de `07-paridad.md`.

### 6.2 Aritmética

> **Regla 19.** La aritmética numérica es IEEE 754 de doble precisión. La
> división por cero **DEBE** producir infinito o NaN según IEEE, **NO DEBE**
> abortar la ejecución.

### 6.3 Índice fuera de rango

`index-array` con un índice negativo o mayor o igual que el tamaño.

> **DECISIÓN PENDIENTE.** Tres opciones, con consecuencias distintas:
>
> 1. **Detener el VI** con un error señalando el nodo. Es lo que hace WebAssembly
>    de forma natural: `array.get` fuera de rango produce un *trap*.
> 2. **Devolver el valor por defecto del tipo** (0, `""`, `false`). Es lo que hace
>    LabVIEW.
> 3. **Que sea comportamiento indefinido.** Descartada: no se especifica un
>    lenguaje con agujeros deliberados.
>
> La implementación en Red hacía `pick`, que devuelve `none` fuera de rango, y la
> operación siguiente fallaba con un error de Red — es decir, algo parecido a (1)
> pero por accidente y con un mensaje inservible.
>
> **Recomendación: (1)**, con un mensaje que nombre el nodo y el índice. Un
> índice fuera de rango casi siempre es un error del programa, y (2) lo esconde.

### 6.3b Funciones de array de una dimensión (M6, 2026-10-02)

Un array de una dimensión es un bloque `[n][relleno][elementos]` en la celda de su nodo (DT-042 d). Estas funciones
sólo valen con elementos de tamaño fijo (números y booleanos); con cadenas o clusters, error de compilación.

> **Regla 21h — Casos límite de las funciones de array.** Medido en LabVIEW 2026 Q3 con `[0, 1, 2]`
> (`capturas-labview/array/res-*.png` y `res2-*.png`):
>
> - **Index Array:** un índice negativo o ≥ n da el valor por defecto del elemento (`-1` y `3` dan 0).
> - **Array Subset:** un `index` negativo cuenta 0 (`(-1, 2)` da `[0, 1]`); con `index` ≥ n, vacío; `length` se acota
>   a lo que queda, y negativo da vacío; sin cablear `length`, el resto (`index 1` da `[1, 2]`).
> - **Replace Array Subset:** con `index` negativo o ≥ n, el array sale igual; un trozo que pasa del final se recorta,
>   el array no crece (`[7, 8, 9]` en 2 da `[0, 1, 7]`).
> - **Insert Into Array:** `index` en [0, n]: en n se añade al final; negativo o > n, el array sale igual. Sin cablear
>   `index`, se añade al final.
> - **Delete From Array:** con `index` negativo o ≥ n, el array sale igual y `deleted portion` vacío; `length` se acota
>   a lo que queda (`(1, 7)` da `[0]` y `[1, 2]`) y negativo no quita nada. Sin cablear `index`, quita los `length`
>   últimos.
> - **Array Max & Min:** el primero en caso de empate; los NaN no cuentan (`[NaN, 1, 3]` da 3 en 2 y 1 en 1); un array
>   vacío da 0 y los índices a −1, también de DBL. Sin comprobar: un array sólo de NaN (aquí, 0 y −1).
> - **Search 1D Array:** un `start index` negativo cuenta 0; ≥ n, −1.
> - **Rotate 1D Array:** con `n` positivo pasa los últimos `n` al principio; negativo, al revés (`-1` da `[1, 2, 0]`);
>   `n` se toma módulo el tamaño (`4` es como `1`).
> - **Split 1D Array:** `index` se acota a [0, n] (`-1` da `[]` y todo; `7`, todo y `[]`).
> - **Sort 1D Array** ordena de menor a mayor; **Increment** y **Decrement Array Element** cambian el elemento de
>   `index` con la vuelta propia del tipo. Sin comprobar: el orden de los booleanos (aquí, FALSE < TRUE) y un `index`
>   fuera de rango en Increment/Decrement (aquí, nada).
> - **Túneles:** en un While, ni el de entrada ni el de salida nacen indexados (Last Value); en un For, los dos.

**Medido en LabVIEW 2026 Q3:** el túnel indexado se dibuja con un corchete.
Un array de una dimensión es un cable de 2 px del color del tipo del elemento.

### 6.4 Funciones de cadena

Medido en LabVIEW 2026 Q3 construyendo cada función con un control por entrada y un
indicador por salida (`capturas-labview/string/prueba-*.png`). Los textos son bytes:
**String Length** cuenta bytes (`"año"` son 4) y **To Upper/Lower Case** sólo cambia
las letras ASCII.

> **Regla 21b — String Subset.** Con `"abcdef"`: (offset 2, length 100) da
> `"cdef"`; offset negativo cuenta 0 (`(-1, 2)` da `"ab"`); length negativo da `""`
> (`(2, -1)`); con offset ≥ longitud, `""`; length 0, `""`. Sin cablear length, el
> resto.

> **Regla 21c — Replace Substring.** Cambia por `substring` los `length` bytes desde
> `offset`, y `replaced substring` es lo que se quitó. Con `"abcdef"` y `"XY"`:
> (2, 2) da `abXYef` y `cd`; (2, 0) inserta (`abXYcdef`); con substring vacío (2, 2)
> borra (`abef`); un `length` mayor que lo que queda cambia lo que queda (`(4, 100)`
> da `abcdXY`); con `offset` negativo (`(-1, 1)`) o mayor que la longitud la cadena
> queda igual y `replaced substring` es `""`. Sin comprobar: offset igual a la
> longitud (aquí, se añade) y length negativo (aquí, 0).

> **Regla 21d — Search and Replace String.** Busca `search string` desde `offset`
> y la cambia por `replace string`: la primera, o todas con `replace all?`; con
> `ignore case?` no distingue mayúsculas. Sale `result string` (lo anterior a
> `offset` se conserva), `number of replacements` y `offset past replacement`, que es
> la posición **en `result string`** tras el último reemplazo (−1 si no hubo).
> Con `"abcABCabc"`, `abc`→`X`: la primera da `XABCabc` (1, 1); todas, `XABCX` (2, 5);
> todas sin distinguir mayúsculas, `XXX` (3, 3); `zz` no cambia nada (0, −1); con
> offset 3 y sin distinguir, `abcXX` (2, 5). Una `search string` vacía coincide en
> cada posición, también la del final: con `replace all?`, 10 reemplazos y
> `XaXbXcXAXBXCXaXbXcX`. Sin hacer: el modo Regular Expression y `multiline?`, que
> sólo vale con él.

> **Regla 21e — Number To … String.** Todas dan al menos `width` caracteres: con
> `width` positivo, relleno a la izquierda (con espacios, y con **ceros** en
> hexadecimal y octal) y, con negativo, a la derecha. Un número de coma flotante se
> redondea a entero **al par en un empate** (2,5 → 2; 3,5 → 4) y se satura en I64 (y
> en el rango de su tipo, si el control lo limita); un hexadecimal negativo es su
> complemento a dos del ancho de su tipo (I32 −1 → `FFFFFFFF`), con A–F en mayúsculas.
>
> - **Fractional** (`precision` 6 sin cablear): `%.{p}f` sobre el **valor exacto** del
>   número, redondeado al par en un empate exacto (2,5 con precisión 0 da `2`;
>   0,0001234 con 2 da `0.00`; 1e20 con 1 da `100000000000000000000.0`;
>   −0,5 con 3, `-0.500`; con precisión 0 no hay punto).
> - **Exponential:** `d.dddE+n`, con el exponente con signo y **sin ceros de
>   relleno** (`3.141590E+0`, `1.20E-4`, `0.000E+0`, `-5E+0`, `1.00E+100`; 9,99999 con
>   2 da `1.00E+1`).
> - **Engineering:** exponente múltiplo de 3 y de 1 a 3 cifras enteras; `precision` son
>   los decimales de la mantisa (`12.346E+3`, `120.00E-6`, `500E-3`, `10.0E+99`,
>   `100.000E+3`; 999999 con 2 da `1.00E+6`).
> - Con `use system decimal point` TRUE el separador es el del sistema (LabVIEW en
>   Windows en español da `3,14`); con FALSE, el punto. Telekino lo toma del idioma
>   de la ventana (`opciones.separador` del ejecutor). Fuera de la regla 18, que
>   fija el punto para *mostrar* un indicador.

> **Regla 21f — … String To Number.** Leen desde `offset`: se saltan los blancos del
> principio y se paran en lo primero que no vale; `offset past number` es dónde. Si no
> hay número, sale `default` y `offset past number` es el offset.
>
> - **Decimal** (`default` I32): `12abc` → 12 (2); `abc` → default (0); `  42` → 42
>   (4); `-5x` → −5; `+7` → 7; `3.9` → 3 (1); `abc12` con offset 3 → 12 (5);
>   `99999999999` → 2147483647 (satura en el tipo de `default`); `1e3` → 1.
> - **Fract/Exp** (`default` DBL): `3.14abc` → 3,14 (4); `1e3` → 1000 (3); `.5` → 0,5;
>   `5.` → 5 (2); `1.5E-2` → 0,015 (6); `1.9e+2x` → 190 (6); `inf` → +Inf (3);
>   `1,5` → 1 (1): al leer el decimal es siempre el punto, también con `use system
>   decimal point` TRUE y la coma como separador del sistema.
> - Hexadecimal y Octal String To Number (`default` U32) leen 0–9, A–F, a–f y 0–7: sin
>   comprobar en LabVIEW si admiten un prefijo.

> **Regla 21g — Sin comprobar en LabVIEW.** Trim Whitespace.vi: el orden de los
> valores de `location` (aquí 0 ambos extremos, 1 principio, 2 final) y qué cuenta
> como blanco (aquí espacio, tabulador, CR y LF, como dice su ayuda). La
> constante End Of Line es CR LF en Windows y LF en el resto; aquí, LF. Trim,
> Rotate y Reverse siguen sus ayudas (`abcd` → `bcda` y `dcba`). Number To
> Decimal/Hexadecimal/Octal String reciben el número como f64: un I64 o U64 de
> más de 53 bits pierde precisión.

## 7. Operaciones bloqueantes

Los bloques marcados `blocking` —hoy sólo `tcp-read`— pueden tardar segundos.

> **Regla 20.** Una operación bloqueante **NO DEBE** congelar la interfaz. El
> usuario **DEBE** poder detener la ejecución mientras una operación bloqueante
> está en curso.

> **Regla 20b.** Todo bloque marcado `blocking` **DEBE** implementarse de forma
> **cancelable**: en tramos acotados que comprueban periódicamente si se ha
> pedido parar, en lugar de una espera indivisible. Con un socket real, eso es
> un tiempo de espera corto y reintento, no un tiempo de espera de 60 s.

> **Regla 20c.** La ejecución de un VI **NO DEBE** ocurrir en el hilo de la
> interfaz.

### 7.1 Verificado — probe T8

Las tres reglas anteriores no son deseos: se comprobaron midiendo. El spike está
en `spikes/t8-io-bloqueante/`, simula un `tcp_read` de 3 s contra un instrumento
que no responde y mide la duración del peor frame de un bucle a 60 fps.

| Caso | Peor frame | El Stop tarda | Resultado |
|------|-----------|---------------|-----------|
| **a** — VI en el hilo de la interfaz, Stop por *epoch* | — | **nunca** | El read corre los 3000 ms enteros. **Epoch NO interrumpe una llamada al host** |
| **b** — VI en hilo trabajador, import no cancelable | **16 ms** | nunca | La interfaz sigue viva, pero la operación no se puede abortar |
| **c** — VI en hilo trabajador, **import cancelable** | **16 ms** | **301 ms** de 3000 | Interfaz viva **y** Stop efectivo |
| **d** — bucle infinito en el módulo compilado, Stop por *epoch* | — | 200 ms | Abortado. **Epoch sigue haciendo falta** |

**Conclusiones, y son tres:**

1. **El modelo que proponía el plan anterior era incorrecto.** Decía que "el
   anfitrión llama a `tick()` desde el bucle de frames": eso es exactamente el
   caso (a), y congela la interfaz durante toda la espera.
2. **Hacen falta dos mecanismos distintos, no uno.** *Epoch* para los bucles del
   módulo compilado (caso d), y cancelación cooperativa para las llamadas al
   anfitrión (caso c). Ninguno cubre el terreno del otro.
3. **No hace falta `async_support` ni fibras de wasmtime.** Un hilo trabajador
   con imports cancelables basta, y es mucho más simple. Era la solución que se
   temía y no se necesita.

*(El problema ya estaba identificado en el proyecto: `docs-old/roadmap-9-10.md`
§4.2, "Timeout y operaciones I/O no bloqueantes", **PRIORIDAD ALTA**, nunca
ejecutada, y su solución propuesta se apoyaba en DT-027, que resultó ser
ficción.)*

> **Resuelto por DT-040.** Si un VI tiene dos ramas y una se queda esperando,
> la otra sigue: la espera es una importación que **suspende** su clump (JSPI) y
> devuelve el control al anfitrión, que corre los demás. Es lo que pide la regla
> 12b y lo que hace LabVIEW.

> **Regla 20d.** Abort **DEBE** parar el VI en el acto, también a mitad de una
> espera. Lo que ya se escribió en los indicadores se queda; lo que faltaba no se
> escribe. Comprobado en LabVIEW 2026 Q3 (`capturas-labview/run/r3.png`).

> **Regla 20e.** Un control con acción mecánica **Latch** vuelve solo a su valor
> por defecto cuando el diagrama lo lee a TRUE. Stop, OK y Cancel nacen con Latch
> When Released (`capturas-labview/run/r2.png`).

## 8. Errores

Los errores viajan por **cables de error**, como en LabVIEW (DT-043; lo medido,
en `referencia/errores-labview.md`). Un error es el cluster `{ status, code,
source }`.

> **Regla 21.** Una función con `error in`/`error out` y `status` TRUE a la
> entrada **NO DEBE** hacer su trabajo: sus salidas dan el valor por defecto de
> su tipo y `error out` es el mismo cluster. Con un aviso (FALSE, `code` ≠ 0) sí
> lo hace, y el aviso sigue.

> **Regla 21a.** Si el `error out` de un nodo queda **sin cablear** y lleva
> `status` TRUE, el VI se detiene ahí y el editor saca el diálogo del manejo
> automático (Continue / Stop), salvo que esté desactivado en el VI. Sin editor
> (la línea de órdenes), el VI se para con el error.

> **Regla 21g.** Merge Errors da el primer error de arriba abajo; si no hay,
> el primer aviso; si tampoco, la primera entrada. Clear Errors da (FALSE, 0, "").

Los textos de los errores son propios de Telekino; los códigos, los de LabVIEW
(DT-043 §5).

## 9. Verificación

| Regla | Mecanismo | Estado |
|-------|-----------|--------|
| 11 flujo de datos | El corpus dorado al completo | Pendiente |
| 12 orden indeterminado | Compilar el mismo VI con distintos `layout` y comparar módulos | Pendiente |
| 13 orden por dependencia | Test: dos `tcp-write` encadenados escriben en orden | Pendiente |
| 14 refnums independientes | Test: dos `tcp-open` dan conexiones distintas | Pendiente |
| 15 el cuerpo se ejecuta una vez | Test: while con condición cierta desde el principio itera 1 vez | Pendiente |
| 16 `count` ≤ 0 no itera | Test | Pendiente |
| 17 todos los marcos asignan | Caso negativo de `check` | Pendiente |
| 18 formato de números | Corpus dorado + test con distintas configuraciones regionales | Pendiente |
| 19 IEEE 754 | Test: división por cero da infinito y no aborta | Pendiente |
| 20, 20b, 20c no congelar la interfaz | **Probe T8** (`spikes/t8-io-bloqueante/`) | ✅ **Verificada** |
| 21 el error nombra el nodo | Test | Pendiente |

## 10. Pendientes

| # | Cuestión | Bloquea |
|---|----------|---------|
| 1 | **Índice fuera de rango** (§6.3) | El compilador. Recomendación: detener el VI |
| 2 | I/O bloqueante (§7) | ✅ **Resuelta** por el probe T8: hilo trabajador + imports cancelables + epoch |
| 3 | Formato exacto de números (§6.1) | `07-paridad.md` |
| 4 | `display` no puede ordenarse (§4.2) | Nada urgente; limitación heredada y anotada |
| 5 | Semántica de `waveform` (§3.4) | Sólo si se decide implementarlo |
