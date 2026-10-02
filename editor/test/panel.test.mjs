// El Front Panel (spec/05-editor.md §7) y las etiquetas, como en
// capturas-labview/front-panel/numeric-colocar-etiquetas.mp4. Sin navegador:
// panel.mjs y etiquetas.mjs son funciones puras.

import assert from "node:assert/strict";
import { test } from "node:test";

import * as D from "../src/diagrama.mjs";
import * as ED from "../src/edicion.mjs";
import * as Et from "../src/etiquetas.mjs";
import * as G from "../src/glifos.mjs";
import * as Gr from "../../nucleo/grafo.mjs";
import { COLORES, esError } from "../../nucleo/tipos.mjs";
import * as P from "../src/panel.mjs";
import { CAT, INV } from "./comun.mjs";

const CTX = D.contexto(CAT, D.glifosPorBloque(INV), ",");
const FONDO = { tipo: "fondo" };

/** Coger un control de la paleta, llevarlo al panel y hacer clic. */
function poner(p, bloque, pt, config) {
  p = P.coger(p, bloque, config);
  p = P.moverA(p, CTX, pt);
  return P.pulsar(p, CTX, FONDO, pt);
}

/** Poner un control y confirmar su etiqueta tal como sale. */
const ponerYConfirmar = (p, bloque, pt, config) => P.confirmar(poner(p, bloque, pt, config));

// Regla 38, y las dos capturas: front-panel/numeric-control-indicador.png y
// block-diagram/numeric-terminales-icono.png.
test("un control y un indicador numéricos se ponen en el panel con su terminal en el diagrama", () => {
  let p = ponerYConfirmar(P.inicial(), "control", { x: 100, y: 100 });
  p = ponerYConfirmar(p, "indicator", { x: 400, y: 100 });
  const [control, indicador] = p.g.nodos;
  assert.deepEqual([control.tipo, indicador.tipo], ["control", "indicator"]);
  assert.deepEqual([control.label.text, indicador.label.text], ["Numeric", "Numeric 2"], "LabVIEW numera las etiquetas repetidas");
  assert.ok(control.panel && indicador.panel, "cada uno tiene su sitio en el panel");

  const html = P.contenido(p, CTX);
  assert.equal((html.match(/class="objeto-panel/g) ?? []).length, 2);
  assert.match(html, /class="incrementador"/, "el control lleva incrementador");
  assert.equal((html.match(/class="casilla indicador"/g) ?? []).length, 1, "el indicador, la casilla gris");
  assert.match(html, />Numeric 2</);

  // En el diagrama: el terminal del control da el dato y el del indicador lo recibe.
  const d = { ...ED.inicial(), g: p.g };
  const ts = D.extremos(p.g, CTX);
  assert.equal(ts.get(`${control.id}.result`).dir, "out");
  assert.equal(ts.get(`${indicador.id}.value`).dir, "in");
  const bd = D.contenido(d, CTX, Gr.tipos(p.g, CAT));
  assert.equal((bd.match(/class="glifo-terminal-panel"/g) ?? []).length, 2);
  assert.match(bd, /data-etiqueta="n2"[^>]*>Numeric 2</, "la etiqueta se ve también en el diagrama");

  // Un indicador sin cablear no rompe el VI, como en LabVIEW (spec/03 regla 10).
  assert.ok(Gr.ejecutable(p.g, CAT, Gr.tipos(p.g, CAT)), "la flecha de Run no se rompe");
  // Se cablean y el VI sigue listo.
  const g = Gr.conectar(p.g, CAT, { nodo: control.id, puerto: "result", dir: "out" }, { nodo: indicador.id, puerto: "value", dir: "in" }).g;
  assert.ok(Gr.ejecutable(g, CAT, Gr.tipos(g, CAT)));

  // Regla 39: borrar el control en el panel se lleva su terminal y su cable.
  const sinControl = P.borrarSeleccion({ ...p, g, seleccion: [control.id] });
  assert.deepEqual(sinControl.g.nodos.map((n) => n.id), [indicador.id]);
  assert.equal(sinControl.g.cables.length, 0);
});

// En el vídeo: al soltar el control, su etiqueta sale en negro, seleccionada;
// lo que se escribe la sustituye, Intro baja de línea y un clic fuera confirma.
test("al soltar un control su etiqueta se edita y enter añade una línea", () => {
  let p = poner(P.inicial(), "control", { x: 100, y: 100 });
  assert.equal(p.edicion.texto, "Numeric");
  assert.equal(p.edicion.todo, true, "todo el texto está seleccionado");
  assert.match(P.contenido(p, CTX), /<span class="texto-elegido">Numeric<\/span>/);
  for (const t of ["i", "n", "Enter", "x"]) p = P.teclear(p, t);
  assert.equal(p.edicion.texto, "in\nx");
  assert.match(P.contenido(p, CTX), /in<br>x<span class="caret">/, "cada línea en su renglón");
  p = P.teclear(p, "Backspace");
  p = P.teclear(p, "Backspace");
  p = P.pulsar(p, CTX, FONDO, { x: 300, y: 300 });
  assert.equal(p.edicion, null);
  assert.equal(p.g.nodos[0].label.text, "in", "el clic fuera confirma");

  // Doble clic sobre la etiqueta: se vuelve a escribir en ella. Esc la deja como estaba.
  p = P.editar(p, p.g.nodos[0].id);
  p = P.teclear(p, "o");
  assert.equal(P.escape(p).g.nodos[0].label.text, "in");
  p = P.confirmar(P.teclear(P.teclear(p, "u"), "t"));
  assert.equal(p.g.nodos[0].label.text, "out");

  // La misma etiqueta se escribe desde el diagrama, e Intro también baja de línea.
  let d = ED.editarEtiqueta({ ...ED.inicial(), g: p.g }, p.g.nodos[0].id);
  for (const t of ["O", "u", "t"]) d = ED.teclear(d, t);
  d = ED.confirmar(d, CTX);
  assert.equal(d.g.nodos[0].label.text, "Out");
});

// En el vídeo, la etiqueta se arrastra sola, en cada lienzo por su lado.
test("la etiqueta se mueve sola y en cada lienzo por separado", () => {
  let p = ponerYConfirmar(P.inicial(), "indicator", { x: 200, y: 200 });
  const n = p.g.nodos[0];
  const antes = P.cajaEtiqueta(n, CTX.medir);
  const objeto = P.caja(n);
  assert.equal(antes.x, objeto.x, "encima de la casilla, alineada con ella");
  assert.ok(antes.y + antes.alto <= objeto.y, "y sin pisarla");

  p = P.pulsar(p, CTX, { tipo: "etiqueta", id: n.id }, { x: antes.x + 2, y: antes.y + 2 });
  p = P.moverA(p, CTX, { x: antes.x + 22, y: antes.y - 38 });
  p = P.soltar(p, CTX, FONDO, { x: antes.x + 22, y: antes.y - 38 });
  const movida = P.cajaEtiqueta(p.g.nodos[0], CTX.medir);
  assert.deepEqual([movida.x - antes.x, movida.y - antes.y], [20, -40]);
  assert.deepEqual(P.caja(p.g.nodos[0]), objeto, "el objeto no se mueve");
  assert.deepEqual(D.cajaEtiqueta(p.g.nodos[0], CTX), D.cajaEtiqueta(n, CTX), "en el diagrama sigue donde estaba");

  // Mover el objeto se lleva su etiqueta.
  p = P.pulsar(p, CTX, { tipo: "objeto", id: n.id }, { x: objeto.x + 5, y: objeto.y + 5 });
  p = P.moverA(p, CTX, { x: objeto.x + 15, y: objeto.y + 5 });
  p = P.soltar(p, CTX, FONDO, { x: objeto.x + 15, y: objeto.y + 5 });
  assert.equal(P.cajaEtiqueta(p.g.nodos[0], CTX.medir).x, movida.x + 10);

  // En el diagrama, la etiqueta del indicador va a su derecha y también se mueve sola.
  let d = { ...ED.inicial(), g: p.g };
  const k = D.caja(d.g.nodos[0], CTX);
  const e0 = D.cajaEtiqueta(d.g.nodos[0], CTX);
  assert.ok(e0.x > k.x + k.ancho, "a la derecha del terminal");
  d = ED.pulsar(d, CTX, { tipo: "etiqueta", id: n.id }, { x: e0.x + 1, y: e0.y + 1 });
  d = ED.moverA(d, CTX, { x: e0.x + 1, y: e0.y + 21 });
  d = ED.soltar(d, CTX, FONDO, { x: e0.x + 1, y: e0.y + 21 });
  assert.equal(D.cajaEtiqueta(d.g.nodos[0], CTX).y, e0.y + 20);
  assert.deepEqual(D.caja(d.g.nodos[0], CTX), k, "el terminal no se mueve");
  assert.deepEqual(ED.borrarSeleccion(d).g, d.g, "una etiqueta sola no se borra");
});

test("mientras se arrastra desde la paleta se ve el contorno del control", () => {
  let p = P.coger(P.inicial(), "control");
  p = P.moverA(p, CTX, { x: 120, y: 80 });
  assert.equal(p.accion.arrastrado, true);
  assert.equal((P.contenido(p, CTX).match(/class="contorno-colocar/g) ?? []).length, 2, "el del objeto y el de su etiqueta");
  // Soltar fuera del lienzo no pone nada; soltar dentro, sí.
  assert.equal(P.soltar(p, CTX, null, { x: 0, y: 0 }).g.nodos.length, 0);
  assert.equal(P.soltar(p, CTX, FONDO, { x: 120, y: 80 }).g.nodos.length, 1);
});

test("la otra ventana recibe el vi y olvida lo que ya no existe", () => {
  const p = ponerYConfirmar(P.inicial(), "control", { x: 50, y: 50 });
  const elegido = { ...p, seleccion: [p.g.nodos[0].id, P.idEtiqueta(p.g.nodos[0].id)] };
  assert.deepEqual(P.recibir(elegido, Gr.nuevo()).seleccion, []);
  const d = ED.recibir({ ...ED.inicial(), seleccion: ["n1", "n1#etiqueta"] }, p.g);
  assert.deepEqual(d.seleccion, ["n1", "n1#etiqueta"]);
  assert.equal(d.g, p.g);
});

test("las etiquetas miden su línea más ancha", () => {
  const medir = (t) => t.length * 5;
  assert.deepEqual(Et.tamano("abc\nabcdef", medir), { ancho: 32, alto: 2 * Et.ALTO_LINEA });
  assert.equal(Gr.etiquetaLibre(Gr.nuevo(), "Numeric"), "Numeric");
});

// En LabVIEW 2026 Q3: cada clic en una flecha del incrementador suma o resta 1;
// un clic en la casilla escribe en ella con el cursor al final, Intro confirma
// y lo que no es un número deja el valor como estaba.
test("el valor de un control se escribe en su casilla y cambia con las flechas", () => {
  let p = ponerYConfirmar(P.inicial(), "control", { x: 100, y: 100 });
  const id = p.g.nodos[0].id;
  for (const paso of [1, 1, 1, -1]) p = P.pulsar(p, CTX, { tipo: "paso", id, paso }, { x: 0, y: 0 });
  assert.equal(p.g.nodos[0].config.value, 2);
  assert.match(P.contenido(p, CTX), /<span class="valor"><span>2<\/span>/);

  p = P.pulsar(p, CTX, { tipo: "casilla", id }, { x: 0, y: 0 });
  assert.deepEqual(p.edicion, { nodo: id, valor: true, texto: "2", todo: false });
  assert.match(P.contenido(p, CTX), /editando-valor/, "el control se enmarca mientras se escribe");
  for (const t of ["5", ",", "5"]) p = P.teclear(p, t);
  p = P.teclear(p, "Enter");
  assert.equal(p.edicion, null);
  assert.equal(p.g.nodos[0].config.value, 25.5);

  p = P.editarValor(p, CTX, id, true);
  p = P.confirmar(P.teclear(p, "x"));
  assert.equal(p.g.nodos[0].config.value, 25.5, "lo que no es un número no cambia el valor");

  // En un indicador no se escribe: su casilla sólo lo selecciona.
  p = ponerYConfirmar(p, "indicator", { x: 400, y: 100 });
  const ind = p.g.nodos[1].id;
  p = P.pulsar(p, CTX, { tipo: "casilla", id: ind }, { x: 400, y: 100 });
  assert.equal(p.edicion, null);
  assert.deepEqual(p.seleccion, [ind]);
});

// Un control con otra representación enseña y acepta valores de su tipo: en
// LabVIEW lo escrito se redondea y se satura, sin cambiar el tipo del control.
test("un control entero redondea y satura lo que se le escribe", () => {
  let p = ponerYConfirmar(P.inicial(), "control", { x: 100, y: 100 });
  const id = p.g.nodos[0].id;
  p = { ...p, g: Gr.fijarRepresentacion(p.g, id, "u8") };
  p = P.editarValor(p, CTX, id, true);
  for (const t of ["3", ",", "7"]) p = P.teclear(p, t);
  p = P.confirmar(P.teclear(p, "Enter"));
  assert.equal(p.g.nodos[0].config.value, 4);
  assert.equal(p.g.nodos[0].config.type, "u8", "el tipo no cambia");
  assert.match(P.contenido(p, CTX), /<span class="valor"><span>4<\/span>/);
  p = P.editarValor(p, CTX, id, true);
  for (const t of ["3", "0", "0"]) p = P.teclear(p, t);
  p = P.confirmar(P.teclear(p, "Enter"));
  assert.equal(p.g.nodos[0].config.value, 255, "satura en el rango de U8");
  p = P.pulsar(p, CTX, { tipo: "paso", id, paso: 1 }, { x: 0, y: 0 });
  assert.equal(p.g.nodos[0].config.value, 255, "y la flecha no pasa de ahí");
});

// paletas/controls-boolean.png y front-panel/boolean-todos-apagados.png: cada
// control de la subpaleta se pone con su clase, su etiqueta y su acción
// mecánica de fábrica, y su terminal verde («TF») sale en el diagrama
// (block-diagram/boolean-terminales-icono.png).
test("los controles booleanos de la paleta se ponen en el panel con su terminal en el diagrama", () => {
  const hechos = INV.hijos("palette.controls.modern.boolean").filter((e) => e.estado === "built");
  assert.equal(hechos.length, 10);
  let p = P.inicial();
  hechos.forEach((e, i) => {
    p = poner(p, e.bloque, { x: 100 + 90 * (i % 5), y: 100 + 90 * Math.floor(i / 5) }, e.config);
    const n = p.g.nodos.at(-1);
    const estilo = e.id.slice(e.id.lastIndexOf(".") + 1);
    assert.equal(n.tipo, e.bloque);
    assert.equal(n.config.style, estilo);
    assert.equal(n.config.value, false, "nace apagado");
    assert.ok(p.edicion.texto.startsWith(G.BOOLEANOS[estilo].etiqueta), "la etiqueta de su clase");
    assert.equal(!!G.BOOLEANOS[estilo].indicador, e.bloque === "bool-indicator", "LabVIEW pone los LED como indicadores");
    if (e.bloque === "bool-control") assert.equal(n.config.mechanical, G.BOOLEANOS[estilo].mecanica, "la acción mecánica que se leyó en LabVIEW");
    const k = P.caja(n);
    assert.deepEqual([k.ancho, k.alto], [G.BOOLEANOS[estilo].ancho, G.BOOLEANOS[estilo].alto], "mide lo que en LabVIEW");
    p = P.confirmar(p);
  });
  assert.deepEqual(
    p.g.nodos.map((n) => n.label.text),
    ["Boolean", "Boolean 2", "Boolean 3", "Boolean 4", "Boolean 5", "Boolean 6", "Boolean 7", "OK Button", "Cancel Button", "stop"],
    "LabVIEW numera las repetidas",
  );

  // Cada uno se dibuja en el panel con su clase y, en el diagrama, es un terminal verde con «TF».
  const html = P.contenido(p, CTX);
  assert.equal((html.match(/class="objeto-panel booleano/g) ?? []).length, 10);
  assert.match(html, /data-estilo="stop-button"/);
  const ts = D.extremos(p.g, CTX);
  for (const n of p.g.nodos) {
    assert.equal(ts.get(`${n.id}.${n.tipo === "bool-control" ? "result" : "value"}`).dir, n.tipo === "bool-control" ? "out" : "in");
  }
  const bd = D.contenido({ ...ED.inicial(), g: p.g }, CTX, Gr.tipos(p.g, CAT));
  assert.equal((bd.match(/class="glifo-terminal-panel"/g) ?? []).length, 10);
  assert.ok((bd.match(/>TF</g) ?? []).length >= 10, "cada terminal lleva TF");
  assert.ok(bd.includes(`stroke="${COLORES.booleano}"`), "el borde es verde");
  assert.ok(!bd.includes(">DBL<"), "ninguno es numérico");

  // Se cablean a las funciones de Boolean: Push Button → Not → Round LED, y el VI sigue listo.
  const [boton, led] = p.g.nodos;
  let g = p.g;
  const no = Gr.crearNodo(g, CAT, "not-op", 300, 300);
  g = Gr.conectar(no.g, CAT, { nodo: boton.id, puerto: "result", dir: "out" }, { nodo: no.id, puerto: "x", dir: "in" }).g;
  g = Gr.conectar(g, CAT, { nodo: no.id, puerto: "result", dir: "out" }, { nodo: led.id, puerto: "value", dir: "in" }).g;
  assert.equal(g.cables.length, 2);
  assert.ok(Gr.ejecutable(g, CAT, Gr.tipos(g, CAT)));
  // Un número no entra en un indicador booleano.
  const num = Gr.crearEnPanel(g, CAT, "control", 0, 0, "Numeric");
  const malo = Gr.conectar(num.g, CAT, { nodo: num.id, puerto: "result", dir: "out" }, { nodo: led.id, puerto: "value", dir: "in" });
  const rotos = [...Gr.tipos(malo.g, CAT).cables.values()].filter((c) => c.roto);
  assert.equal(rotos.length, 1, "el cable se crea, roto, como en LabVIEW");
  assert.ok(!Gr.ejecutable(malo.g, CAT, Gr.tipos(malo.g, CAT)), "y el VI no se puede ejecutar");
  // Borrar un control en el panel se lleva su terminal.
  const sin = P.borrarSeleccion({ ...p, seleccion: [boton.id] });
  assert.equal(sin.g.nodos.length, 9);
});

// Un clic sobre un control booleano lo cambia (Switch When Pressed, la acción
// mecánica de fábrica de los interruptores); arrastrarlo lo mueve y no lo
// cambia, y un indicador no se pulsa. En LabVIEW el clic en modo edición sólo
// selecciona: mientras el panel no tenga modo Run, el clic cambia el valor.
test("un clic en un control booleano cambia su valor y arrastrarlo no", () => {
  let p = ponerYConfirmar(P.inicial(), "bool-control", { x: 150, y: 150 }, { style: "horizontal-toggle-switch", mechanical: "switch-when-pressed" });
  p = ponerYConfirmar(p, "bool-indicator", { x: 350, y: 150 }, { style: "round-led" });
  const [interruptor, led] = p.g.nodos;
  const clic = (p, n, destino) => {
    const k = P.caja(n);
    const pt = { x: k.x + 5, y: k.y + 5 };
    p = P.pulsar(p, CTX, { tipo: "objeto", id: n.id }, pt);
    if (destino) p = P.moverA(p, CTX, destino);
    return P.soltar(p, CTX, { tipo: "fondo" }, destino ?? pt);
  };
  assert.match(P.contenido(p, CTX), /data-estilo="horizontal-toggle-switch"/);
  p = clic(p, interruptor);
  assert.equal(p.g.nodos[0].config.value, true, "un clic lo enciende");
  assert.notEqual(G.dibujoBooleano("horizontal-toggle-switch", true), G.dibujoBooleano("horizontal-toggle-switch", false), "y se ve distinto");
  p = clic(p, p.g.nodos[0]);
  assert.equal(p.g.nodos[0].config.value, false, "otro lo apaga");
  const antes = P.caja(p.g.nodos[0]);
  p = clic(p, p.g.nodos[0], { x: 200, y: 260 });
  assert.equal(p.g.nodos[0].config.value, false, "arrastrar no lo cambia");
  assert.notEqual(P.caja(p.g.nodos[0]).y, antes.y, "lo mueve");
  p = clic(p, led);
  assert.equal(p.g.nodos[1].config.value, false, "un indicador no se pulsa");
  assert.deepEqual(p.seleccion, [led.id], "pero se selecciona");
  // Run deja su valor en el LED, que lo enseña encendido.
  const apagado = P.contenido(p, CTX);
  const encendido = P.contenido({ ...p, valores: { [led.id]: true } }, CTX);
  assert.notEqual(apagado, encendido);
});

// front-panel/boolean-menu-control.png y boolean-menu-mechanical-action.png: el
// clic derecho sobre un control booleano abre su menú; Mechanical Action es una
// rejilla de seis iconos y sólo Switch When Pressed está hecha.
test("el menú de un control booleano cambia su acción mecánica", () => {
  let p = ponerYConfirmar(P.inicial(), "bool-control", { x: 150, y: 150 }, { style: "stop-button", mechanical: "latch-when-released" });
  const n = p.g.nodos[0];
  assert.equal(P.menuDe(n), "context.boolean-control");
  assert.equal(P.menuDe({ tipo: "bool-indicator" }), "context.boolean-indicator");
  assert.equal(P.menuDe({ tipo: "control" }), null, "el de los numéricos aún no está capturado");
  p = ED.abrirMenu(p, "context.boolean-control", n.id, 0, 0);
  const lista = D.menuContextual(INV, p.menu, ED.marcados(p));
  const filas = [...lista.matchAll(/class="item-menu[^"]*" data-id="context\.boolean-control\.([\w-]+)"[^>]*><span class="texto-menu"[^>]*>([^<]+)/g)].map((m) => m[2]);
  assert.deepEqual(filas.slice(0, 4), ["Visible Items", "Find Terminal", "Change to Indicator", "Change to Array"], "el orden de LabVIEW");
  assert.ok(filas.includes("Mechanical Action") && filas.at(-1) === "Properties");
  assert.equal((lista.match(/separador-menu/g) ?? []).length, 5, "los separadores de la captura");

  p = ED.sobreMenu(p, "context.boolean-control.mechanical-action", true);
  const rejilla = D.menuContextual(INV, p.menu, ED.marcados(p));
  assert.match(rejilla, /menu-contextual rejilla" data-menu="context\.boolean-control\.mechanical-action"/);
  const celdas = [...rejilla.matchAll(/class="item-menu celda-rep([^"]*)" data-id="context\.boolean-control\.mechanical-action\.([\w-]+)"/g)];
  assert.deepEqual(celdas.map((c) => c[2]), ["switch-when-pressed", "switch-when-released", "switch-until-released", "latch-when-pressed", "latch-when-released", "latch-until-released"], "el orden de LabVIEW");
  // Hechas: Switch When Pressed y Latch When Released, la del Stop (DT-040).
  assert.deepEqual(celdas.filter((c) => c[1].includes("hueco")).map((c) => c[2]), ["switch-when-released", "switch-until-released", "latch-when-pressed", "latch-until-released"], "las otras cuatro, en gris");
  assert.deepEqual(celdas.filter((c) => c[1].includes("marcado")).map((c) => c[2]), ["latch-when-released"], "la actual lleva el marco");
  assert.equal(rejilla.slice(rejilla.indexOf("menu-contextual rejilla")).match(/<svg/g).length, 6, "un icono por celda");

  // Elegir la hecha cambia la acción mecánica del control.
  p = ED.orden(p, "context.boolean-control.mechanical-action.switch-when-pressed", CTX);
  assert.equal(p.g.nodos[0].config.mechanical, "switch-when-pressed");
  assert.equal(p.menu, null);
  p = ED.abrirMenu(p, "context.boolean-control", n.id, 0, 0);
  assert.ok(ED.marcados(p).has("context.boolean-control.mechanical-action.switch-when-pressed"));
  // Esc cierra el menú.
  assert.equal(P.escape(p).menu, null);
});

// Las cajas de los diez controles booleanos hechos, medidas a 1:1 en
// front-panel/boolean-todos-apagados.png y boolean-todos-tras-clic.png (el
// Push Button también, con la herramienta de selección: 50 × 22), y la
// etiqueta a 4 px del dibujo.
test("los controles booleanos miden lo que en LabVIEW y su etiqueta queda a 4 px", () => {
  const cajas = {
    "push-button": [50, 22], "round-led": [18, 18], "horizontal-toggle-switch": [38, 20], "vertical-toggle-switch": [20, 38],
    "square-led": [30, 14], "slide-switch": [44, 14], "vertical-slide-switch": [16, 46],
    "ok-button": [39, 20], "cancel-button": [47, 20], "stop-button": [39, 20],
  };
  for (const [estilo, medida] of Object.entries(cajas)) {
    const b = G.BOOLEANOS[estilo];
    assert.deepEqual([b.ancho, b.alto], medida, estilo);
    for (const e of [false, true]) assert.match(G.dibujoBooleano(estilo, e), /^<svg viewBox="0 0 \d+ \d+"/);
  }
  const k = P.cajaObjeto("bool-control", 100, 100, { style: "push-button" });
  assert.equal(k.separacion, 4);
  const n = { id: "n1", tipo: "bool-control", config: { style: "push-button" }, panel: { x: 100, y: 100 }, label: { text: "Boolean" } };
  const e = P.cajaEtiqueta(n, CTX.medir, null);
  assert.equal(e.y + e.alto + 4, 100, "el pie de la etiqueta, a 4 px del control");
});

// Controls ▸ Modern ▸ String & Path, de capturas-labview/string/controls-string-path.png y
// panel-string-editando.png: un control y un indicador de cadena, de 100 × 24 px, con su
// terminal rosa en el diagrama; se escribe en el control con Intro como salto de línea y se
// confirma con Enter Text o con un clic fuera.
test("un control y un indicador de cadena se ponen en el panel con su terminal en el diagrama", () => {
  let p = ponerYConfirmar(P.inicial(), "str-control", { x: 100, y: 100 });
  p = ponerYConfirmar(p, "str-indicator", { x: 400, y: 100 });
  const [control, indicador] = p.g.nodos;
  assert.deepEqual([control.tipo, indicador.tipo], ["str-control", "str-indicator"]);
  assert.deepEqual([control.label.text, indicador.label.text], ["String", "String 2"], "LabVIEW numera las etiquetas repetidas");
  const k = P.caja(control);
  assert.deepEqual([k.ancho, k.alto], [100, 24], "la casilla de una cadena mide 100 × 24 px");
  const html = P.contenido(p, CTX);
  assert.equal((html.match(/class="casilla cadena"/g) ?? []).length, 1, "el control, la casilla blanca");
  assert.equal((html.match(/class="casilla indicador cadena"/g) ?? []).length, 1, "el indicador, la gris");
  assert.doesNotMatch(html, /incrementador/);
  // Los terminales del diagrama, de color rosa y con «abc».
  const bd = D.contenido({ ...ED.inicial(), g: p.g }, CTX, Gr.tipos(p.g, CAT));
  assert.equal((bd.match(/class="glifo-terminal-panel"/g) ?? []).length, 2);
  assert.match(bd, new RegExp(COLORES.cadena), "el color de una cadena");
  assert.match(bd, />abc</);
  assert.ok(Gr.ejecutable(p.g, CAT, Gr.tipos(p.g, CAT)));

  // Escribir en el control: un clic pone el cursor al final; Intro baja de línea y no confirma.
  p = P.pulsar(p, CTX, { tipo: "casilla", id: control.id }, { x: 120, y: 112 });
  assert.equal(p.edicion.cadena, true);
  for (const t of ["h", "o", "l", "a", "Enter", "x"]) p = P.teclear(p, t);
  assert.equal(p.edicion.texto, "hola\nx", "Intro es un salto de línea");
  assert.ok(P.contenido(p, CTX).includes(`class="caret"`), "mientras se escribe, el cursor");
  p = P.confirmar(p);
  assert.equal(p.g.nodos[0].config.value, "hola\nx", "se guarda tal cual, con su salto de línea");
  assert.equal(p.edicion, null);
  // Un doble clic selecciona todo y lo escrito lo sustituye.
  p = P.editarValor(p, CTX, control.id, true);
  p = P.confirmar(P.teclear(p, "z"));
  assert.equal(p.g.nodos[0].config.value, "z");
  // El indicador enseña lo que le llega del VI en ejecución, no su valor.
  const conValor = { ...p, valores: { [indicador.id]: "resultado" } };
  assert.match(P.contenido(conValor, CTX), />resultado</);
  // En un indicador un clic no escribe.
  assert.equal(P.pulsar(p, CTX, { tipo: "casilla", id: indicador.id }, { x: 420, y: 112 }).edicion, null);
  // Borrar el control en el panel borra su terminal.
  const q = P.borrarSeleccion({ ...p, seleccion: [control.id] });
  assert.deepEqual(q.g.nodos.map((n) => n.tipo), ["str-indicator"]);
});

// Controls ▸ Modern ▸ Data Containers ▸ Error In y Error Out (DT-043), de
// capturas-labview/errores/301-panel-error-out-1a1.png a 1:1: 155 × 121 px, con status, code y
// source; en el diagrama, un terminal con el marco oliva del cable de error.
test("los controles Error In y Error Out se ponen en el panel con su terminal en el diagrama", () => {
  const pal = (nombre) => INV.entrada(`palette.controls.modern.data-containers.${nombre}`);
  const [eIn, eOut] = [pal("error-in"), pal("error-out")];
  assert.deepEqual([eIn.bloque, eOut.bloque], ["cluster-control", "cluster-indicator"]);
  let p = ponerYConfirmar(P.inicial(), eIn.bloque, { x: 100, y: 100 }, eIn.config);
  p = ponerYConfirmar(p, eOut.bloque, { x: 400, y: 100 }, eOut.config);
  const [control, indicador] = p.g.nodos;
  assert.deepEqual([control.label.text, indicador.label.text], ["error in (no error)", "error out"]);
  const k = P.caja(control);
  assert.deepEqual([k.ancho, k.alto], [155, 121]);
  const html = P.contenido(p, CTX);
  assert.equal((html.match(/class="objeto-panel error-cluster control"/g) ?? []).length, 1);
  assert.equal((html.match(/class="objeto-panel error-cluster indicador"/g) ?? []).length, 1);
  assert.match(html, />status</);
  assert.match(html, />source</);
  // Status FALSE es ✔ verde y TRUE, ✘ rojo.
  assert.match(html, /#12e012/);
  assert.doesNotMatch(html, /#e8101c/);
  const rojo = P.pulsar(p, CTX, { tipo: "campo", id: control.id, campo: "status" }, { x: 120, y: 130 });
  assert.deepEqual(rojo.g.nodos[0].config.value, { status: true, code: 0, source: "" }, "un clic en el status lo alterna");
  assert.match(P.contenido(rojo, CTX), /#e8101c/);
  // Los terminales del diagrama: el cable de error pasa por ellos y el tipo es el cluster de error.
  const resueltos = Gr.tipos(p.g, CAT);
  assert.ok(esError(resueltos.salidas.get(`${control.id}.result`)));
  assert.ok(esError(resueltos.entradas.get(`${indicador.id}.value`)));
  const bd = D.contenido({ ...ED.inicial(), g: p.g }, CTX, resueltos);
  assert.equal((bd.match(/class="glifo-terminal-panel"/g) ?? []).length, 2);
  assert.match(bd, new RegExp(COLORES.error));

  // Escribir en code y en source del control.
  let q = P.pulsar(p, CTX, { tipo: "campo", id: control.id, campo: "code" }, { x: 160, y: 125 });
  assert.equal(q.edicion.campo, "code");
  for (const t of ["5", "0", "0", "0", "Enter"]) q = P.teclear(q, t);
  assert.equal(q.edicion, null, "Intro confirma el code");
  assert.equal(q.g.nodos[0].config.value.code, 5000);
  q = P.pulsar(q, CTX, { tipo: "campo", id: control.id, campo: "source" }, { x: 120, y: 175 });
  assert.equal(q.edicion.cadena, true);
  for (const t of ["p", "r", "Enter", "x"]) q = P.teclear(q, t);
  assert.equal(q.edicion.texto, "pr\nx", "en source Intro baja de línea");
  q = P.confirmar(q);
  assert.deepEqual(q.g.nodos[0].config.value, { status: false, code: 5000, source: "pr\nx" });
  // Un code fuera de rango se satura en I32, y lo que no es un número lo deja como estaba.
  let r = P.pulsar(q, CTX, { tipo: "campo", id: control.id, campo: "code" }, { x: 160, y: 125 });
  for (const t of ["9", "9", "9", "9", "9", "9", "9", "9", "9", "9", "9", "9"]) r = P.teclear(r, t);
  assert.equal(P.confirmar({ ...r, edicion: { ...r.edicion, todo: false } }).g.nodos[0].config.value.code, 2147483647);
  // En el indicador un clic no escribe, y enseña lo que le llega del VI.
  assert.equal(P.pulsar(p, CTX, { tipo: "campo", id: indicador.id, campo: "code" }, { x: 460, y: 125 }).edicion, null);
  const conValor = { ...p, valores: { [indicador.id]: { status: true, code: 7, source: "algo" } } };
  const html2 = P.contenido(conValor, CTX);
  assert.match(html2, />7</);
  assert.match(html2, />algo</);
  assert.ok(Gr.ejecutable(p.g, CAT, resueltos));
  // Borrar el control en el panel borra su terminal.
  assert.deepEqual(P.borrarSeleccion({ ...p, seleccion: [control.id] }).g.nodos.map((n) => n.tipo), ["cluster-indicator"]);
});

// array/panel-array-1a1.png y array-indicador-terminal.png: un array con un elemento numérico mide 114 × 36 px (el
// índice, de 41 × 26, y la caja de 72 × 33 a su derecha); su terminal en el diagrama es de color del tipo del
// elemento. Se escribe en los elementos, el índice los recorre y se estira para ver más.
test("un control y un indicador de array se ponen en el panel con su terminal en el diagrama", () => {
  const cfg = { type: { array: "number" }, value: [] };
  let p = ponerYConfirmar(P.inicial(), "arr-control", { x: 150, y: 100 }, cfg);
  p = ponerYConfirmar(p, "arr-indicator", { x: 450, y: 100 }, cfg);
  const [control, indicador] = p.g.nodos;
  assert.deepEqual([control.tipo, indicador.tipo], ["arr-control", "arr-indicator"]);
  assert.deepEqual([control.label.text, indicador.label.text], ["Array", "Array 2"]);
  const k = P.caja(control);
  assert.deepEqual([k.ancho, k.alto], [41 + 67 + 6, 36]);
  let html = P.contenido(p, CTX);
  assert.equal((html.match(/class="elem-array/g) ?? []).length, 2);
  assert.equal((html.match(/class="arr-indice"/g) ?? []).length, 2);
  // El terminal del diagrama es el de un array de DBL: borde naranja y el dibujo de los índices.
  const bd = D.contenido({ ...ED.inicial(), g: p.g }, CTX, Gr.tipos(p.g, CAT));
  assert.equal((bd.match(/class="glifo-terminal-panel"/g) ?? []).length, 2);
  assert.match(bd, new RegExp(COLORES.flotante));
  assert.match(bd, />123</);
  assert.ok(Gr.ejecutable(p.g, CAT, Gr.tipos(p.g, CAT)));

  // Escribir en el elemento 2 (más allá del final): lo que falta se rellena con ceros.
  p = P.pulsar(p, CTX, { tipo: "elem", id: control.id, k: 2 }, { x: 200, y: 112 });
  assert.equal(p.edicion.elem, 2);
  for (const t of ["7", ",", "5"]) p = P.teclear(p, t);
  p = P.teclear(p, "Enter");
  assert.deepEqual(p.g.nodos[0].config.value, [0, 0, 7.5]);
  // El índice se mueve con sus flechas, sin pasar de 0, y los elementos que se ven empiezan en él.
  p = P.pulsar(p, CTX, { tipo: "paso", id: control.id, paso: 1 }, { x: 160, y: 110 });
  p = P.pulsar(p, CTX, { tipo: "paso", id: control.id, paso: 1 }, { x: 160, y: 110 });
  assert.equal(p.g.nodos[0].config.indice, 2);
  assert.match(P.contenido(p, CTX), /data-k="2"[^>]*>.*?7,5/s);
  p = P.pulsar(P.pulsar(P.pulsar(p, CTX, { tipo: "paso", id: control.id, paso: -1 }, { x: 160, y: 120 }), CTX, { tipo: "paso", id: control.id, paso: -1 }, { x: 160, y: 120 }), CTX, { tipo: "paso", id: control.id, paso: -1 }, { x: 160, y: 120 });
  assert.equal(p.g.nodos[0].config.indice, 0);
  // Estirar la caja por su asa enseña un elemento más por cada 67 px.
  p = { ...p, seleccion: [control.id] };
  assert.match(P.contenido(p, CTX), /class="asa-array"/);
  p = P.pulsar(p, CTX, { tipo: "asa-array", id: control.id }, { x: 260, y: 112 });
  p = P.moverA(p, CTX, { x: 260 + 2 * 67, y: 112 });
  p = P.soltar(p, CTX, FONDO, { x: 394, y: 112 });
  assert.equal(p.g.nodos[0].config.visibles, 3);
  assert.equal((P.contenido(p, CTX).match(/class="elem-array/g) ?? []).length, 4, "tres en el control y uno en el indicador");
  assert.equal(P.caja(p.g.nodos[0]).ancho, 41 + 3 * 67 + 6);
  // Un array de cadenas y uno de booleanos.
  let q = ponerYConfirmar(P.inicial(), "arr-control", { x: 150, y: 100 }, { type: { array: "string" }, value: ["a"] });
  assert.equal(P.caja(q.g.nodos[0]).ancho, 41 + 100 + 6);
  q = P.pulsar(q, CTX, { tipo: "elem", id: q.g.nodos[0].id, k: 0 }, { x: 200, y: 112 });
  q = P.confirmar(P.teclear(q, "b"));
  assert.deepEqual(q.g.nodos[0].config.value, ["ab"]);
  let b = ponerYConfirmar(P.inicial(), "arr-control", { x: 150, y: 100 }, { type: { array: "boolean" }, value: [] });
  b = P.pulsar(b, CTX, { tipo: "elem", id: b.g.nodos[0].id, k: 0 }, { x: 200, y: 112 });
  assert.deepEqual(b.g.nodos[0].config.value, [true], "un booleano se alterna con el clic");
});
