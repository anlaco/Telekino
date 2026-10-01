// Editar el Block Diagram con el ratón y el teclado (spec/05-editor.md §3–§5),
// como en capturas-labview/block-diagram/numeric-cablear.mp4. Sin navegador:
// edicion.mjs son funciones puras.

import assert from "node:assert/strict";
import { test } from "node:test";

import * as D from "../src/diagrama.mjs";
import { MEDIDAS_COMPUESTO, caja, contenido, contexto, extremos, glifosPorBloque, ruta, terminales } from "../src/diagrama.mjs";
import * as ED from "../src/edicion.mjs";
import * as Gr from "../../nucleo/grafo.mjs";
import { tipos } from "../../nucleo/grafo.mjs";
import * as H from "../src/historial.mjs";
import { CAT, INV } from "./comun.mjs";

const CTX = contexto(CAT, glifosPorBloque(INV), ",");
const FONDO = { tipo: "fondo" };

/** El terminal de un nodo, como lo resuelve la ventana, y su punto. */
function terminal(d, id, puerto) {
  const n = d.g.nodos.find((k) => k.id === id);
  const t = terminales(n, CTX).find((k) => k.puerto === puerto);
  return [{ tipo: "terminal", nodo: id, puerto, dir: t.dir }, { x: t.x, y: t.y }];
}

/** Coger un bloque de la paleta y hacer clic en el lienzo. */
function poner(d, bloque, p) {
  d = ED.coger(d, bloque);
  d = ED.moverA(d, CTX, p);
  return ED.pulsar(d, CTX, FONDO, p);
}

/** Arrastrar de un terminal a otro. */
function cablear(d, [t1, p1], [t2, p2]) {
  d = ED.pulsar(d, CTX, t1, p1);
  d = ED.moverA(d, CTX, { x: p2.x, y: p2.y });
  return ED.soltar(d, CTX, t2, p2);
}

const ids = (d) => d.g.nodos.map((n) => n.id);

test("en el lienzo se colocan mueven y cablean los bloques", () => {
  let d = ED.inicial();
  d = poner(d, "num-const", { x: 40, y: 40 });
  d = poner(d, "const", { x: 40, y: 100 });
  d = poner(d, "add", { x: 160, y: 60 });
  const [a, b, add] = ids(d);
  assert.deepEqual(d.seleccion, [add], "lo recién puesto queda seleccionado");

  // Mover: arrastrar el nodo lo desplaza, y sólo cambia su posición.
  const antes = d.g.nodos.find((n) => n.id === add);
  d = ED.pulsar(d, CTX, { tipo: "nodo", id: add }, { x: 170, y: 70 });
  d = ED.moverA(d, CTX, { x: 190, y: 80 });
  d = ED.soltar(d, CTX, { tipo: "nodo", id: add }, { x: 190, y: 80 });
  const despues = d.g.nodos.find((n) => n.id === add);
  assert.deepEqual([despues.x - antes.x, despues.y - antes.y], [20, 10]);

  // Cablear arrastrando, en los dos sentidos.
  d = cablear(d, terminal(d, a, "result"), terminal(d, add, "a"));
  d = cablear(d, terminal(d, add, "b"), terminal(d, b, "result"));
  assert.equal(d.g.cables.length, 2);
  const t = tipos(d.g, CAT);
  assert.equal(t.salidas.get(`${add}.result`), "number");
  assert.equal([...t.cables.values()].filter((c) => c.coercion).length, 1, "el I32 entra con coerción");
});

// En el vídeo, el tramo vertical de un cable nuevo queda pegado a la entrada donde se suelta.
test("un cable nuevo gira junto a la entrada donde se suelta", () => {
  let d = poner(poner(ED.inicial(), "const", { x: 0, y: 0 }), "increment", { x: 200, y: 60 });
  const [c, inc] = ids(d);
  d = cablear(d, terminal(d, c, "result"), terminal(d, inc, "x"));
  const ext = extremos(d.g, CTX);
  const destino = ext.get(`${inc}.x`);
  const [x] = d.g.cables[0].codos;
  assert.ok(destino.x - x > 0 && destino.x - x <= 6, `el codo está a ${destino.x - x} px de la entrada`);
});

test("un cable también se hace con dos clics", () => {
  let d = poner(poner(ED.inicial(), "const", { x: 0, y: 0 }), "increment", { x: 100, y: 0 });
  const [c, inc] = ids(d);
  const [t1, p1] = terminal(d, c, "result");
  const [t2, p2] = terminal(d, inc, "x");
  d = ED.pulsar(d, CTX, t1, p1);
  d = ED.soltar(d, CTX, t1, p1);
  assert.equal(d.accion.tipo, "cablear", "tras un clic el cable sigue al ratón");
  d = ED.moverA(d, CTX, p2);
  d = ED.pulsar(d, CTX, FONDO, { x: 60, y: 60 });
  assert.equal(d.accion.tipo, "cablear", "un clic en el fondo no lo corta");
  d = ED.pulsar(d, CTX, t2, p2);
  assert.equal(d.g.cables.length, 1);
  assert.equal(d.accion, null);
});

// «Reposicionar los cables»: un clic en un tramo lo selecciona y arrastrarlo lo mueve de lado.
test("un tramo de un cable se selecciona y se arrastra", () => {
  let d = poner(poner(ED.inicial(), "const", { x: 0, y: 0 }), "increment", { x: 200, y: 80 });
  const [c, inc] = ids(d);
  d = cablear(d, terminal(d, c, "result"), terminal(d, inc, "x"));
  const cable = d.g.cables[0];
  const x0 = cable.codos[0];
  d = ED.pulsar(d, CTX, { tipo: "tramo", cable: cable.id, k: 1 }, { x: x0, y: 40 });
  assert.deepEqual(d.seleccion, [`${cable.id}#1`], "sólo ese tramo");
  d = ED.moverA(d, CTX, { x: x0 - 60, y: 45 });
  d = ED.soltar(d, CTX, FONDO, { x: x0 - 60, y: 45 });
  assert.equal(d.g.cables[0].codos[0], x0 - 60, "el vertical se mueve de lado, no de arriba abajo");
  // Mover el nodo de destino conserva el codo.
  d = ED.pulsar(d, CTX, { tipo: "nodo", id: inc }, { x: 210, y: 90 });
  d = ED.moverA(d, CTX, { x: 230, y: 120 });
  d = ED.soltar(d, CTX, { tipo: "nodo", id: inc }, { x: 230, y: 120 });
  assert.equal(d.g.cables[0].codos[0], x0 - 60);
});

test("mover el primer tramo de un cable le añade un codo", () => {
  let d = poner(poner(ED.inicial(), "const", { x: 0, y: 0 }), "increment", { x: 200, y: 0 });
  const [c, inc] = ids(d);
  d = cablear(d, terminal(d, c, "result"), terminal(d, inc, "x"));
  const cable = d.g.cables[0];
  d = ED.pulsar(d, CTX, { tipo: "tramo", cable: cable.id, k: 0 }, { x: 20, y: 9 });
  d = ED.moverA(d, CTX, { x: 20, y: 39 });
  const r = ruta(...["de", "a"].map((l) => extremos(d.g, CTX).get(`${d.g.cables[0][l].nodo}.${d.g.cables[0][l].puerto}`)), d.g.cables[0].codos);
  assert.equal(d.g.cables[0].codos.length, 3);
  assert.ok(r.some(([, y]) => Math.abs(y - (r[0][1] + 30)) < 0.01), "hay un tramo 30 px más abajo");
  assert.deepEqual(d.seleccion, [`${cable.id}#2`], "sigue seleccionado el tramo que se arrastra");
});

// Lo que se ve en el vídeo: 43,3 en una constante I32 la vuelve DBL, naranja.
test("una constante se edita y escribir un decimal la vuelve dbl", () => {
  let d = poner(ED.inicial(), "num-const", { x: 0, y: 0 });
  const [c] = ids(d);
  d = ED.editar(d, CTX, c);
  assert.deepEqual(d.edicion, { nodo: c, texto: "0", todo: true }, "el texto entra seleccionado");
  for (const k of "32") d = ED.teclear(d, k);
  d = ED.confirmar(d, CTX);
  let n = d.g.nodos[0];
  assert.deepEqual([n.config.value, n.config.type], [32, "i32"], "un entero la deja I32");
  d = ED.editar(d, CTX, c);
  for (const k of "43,3") d = ED.teclear(d, k);
  d = ED.teclear(d, "Backspace");
  d = ED.teclear(d, "3");
  d = ED.pulsar(d, CTX, FONDO, { x: 300, y: 300 });
  n = d.g.nodos[0];
  assert.equal(d.edicion, null, "un clic fuera confirma");
  assert.deepEqual([n.config.value, n.config.type], [43.3, "number"]);
  assert.equal(tipos(d.g, CAT).salidas.get(`${c}.result`), "number");
  d = ED.editar(d, CTX, c);
  assert.equal(d.edicion.texto, "43,3", "con el separador decimal del sistema");
  d = ED.escape(ED.teclear(d, "x"));
  assert.equal(d.g.nodos[0].config.value, 43.3, "Esc no cambia nada");
});

test("lo que no es un número deja la constante como estaba", () => {
  let d = poner(ED.inicial(), "const", { x: 0, y: 0 });
  d = ED.editar(d, CTX, ids(d)[0]);
  for (const k of "abc") d = ED.teclear(d, k);
  d = ED.confirmar(d, CTX);
  assert.equal(d.g.nodos[0].config.value, 0);
});

test("el menú de una función enseña sus terminales", () => {
  let d = poner(ED.inicial(), "add", { x: 0, y: 0 });
  const [add] = ids(d);
  d = ED.abrirMenu(d, "context.function", add, 50, 50);
  d = ED.sobreMenu(d, "context.function.visible-items", true);
  assert.equal(d.menu.abierto, "context.function.visible-items");
  d = ED.orden(d, "context.function.visible-items.terminals");
  assert.equal(d.menu, null, "la orden cierra el menú");
  assert.equal(d.g.nodos[0].vista.terminales, true);
  d = ED.abrirMenu(d, "context.function", add, 50, 50);
  assert.ok(ED.marcados(d).has("context.function.visible-items.terminals"), "la fila lleva la marca");
});

// Los menús de clic derecho de Comparison, capturados en LabVIEW 2026 Q3
// (block-diagram/comparison-menu-*.png): cada familia tiene el suyo.
test("el menú de una función de comparison enseña sus terminales", async () => {
  const { menuContextual, menuDe } = await import("../src/diagrama.mjs");
  const filas = (raiz) => [...menuContextual(INV, { raiz, x: 0, y: 0 }).matchAll(/data-id="([^"]+)"/g)].map((m) => m[1].slice(raiz.length + 1));
  assert.deepEqual(filas("context.comparison-function"), [
    "visible-items", "help", "examples", "description-and-tip", "add-breakpoint", "comparison-palette", "boolean-palette", "create",
    "replace", "replace-comparison", "comparison-mode", "remove-and-rewire", "properties",
  ]);
  assert.ok(!filas("context.select").includes("comparison-mode"), "Select no tiene Comparison Mode");
  assert.ok(filas("context.max-and-min").includes("numeric-palette"), "Max & Min viene también de Numeric");
  assert.deepEqual(filas("context.in-range-and-coerce").slice(9), ["comparison-mode", "include-upper-limit", "include-lower-limit", "remove-and-rewire", "properties"]);
  assert.deepEqual(INV.hijos("context.comparison-function.comparison-mode").map((e) => e.etiqueta), ["Compare Elements", "Compare Aggregates"]);

  let d = poner(ED.inicial(), "equal", { x: 0, y: 0 });
  const [igual] = ids(d);
  assert.equal(menuDe(d.g.nodos[0]), "context.comparison-function");
  d = ED.abrirMenu(d, menuDe(d.g.nodos[0]), igual, 50, 50);
  d = ED.orden(d, "context.comparison-function.visible-items.terminals");
  assert.equal(d.g.nodos[0].vista.terminales, true);
  for (const [bloque, menu] of Object.entries({
    "equal-to-0": "context.comparison-with-zero", select: "context.select", "max-and-min": "context.max-and-min", "in-range-and-coerce": "context.in-range-and-coerce",
  })) assert.equal(menuDe({ tipo: bloque }), menu);
});

// In Range and Coerce: de fábrica se incluye el límite inferior y no el superior
// (comprobado en LabVIEW: el menú sale con sólo «Include lower limit» marcado).
test("include upper limit e include lower limit alternan los extremos de in range and coerce", () => {
  let d = poner(ED.inicial(), "in-range-and-coerce", { x: 0, y: 0 });
  const [nodo] = ids(d);
  const R = "context.in-range-and-coerce";
  d = ED.abrirMenu(d, R, nodo, 50, 50);
  assert.deepEqual([...ED.marcados(d)].filter((m) => m.includes("limit")), [`${R}.include-lower-limit`]);
  d = ED.orden(d, `${R}.include-upper-limit`);
  assert.equal(d.g.nodos[0].config["include-upper-limit"], true);
  d = ED.abrirMenu(d, R, nodo, 50, 50);
  d = ED.orden(d, `${R}.include-lower-limit`);
  assert.equal(d.g.nodos[0].config["include-lower-limit"], false);
  d = ED.abrirMenu(d, R, nodo, 50, 50);
  assert.deepEqual([...ED.marcados(d)].filter((m) => m.includes("limit")), [`${R}.include-upper-limit`]);
});

test("las pistas de los terminales siguen al ratón", () => {
  let d = poner(ED.inicial(), "add", { x: 0, y: 0 });
  const [add] = ids(d);
  d = ED.sobrevolar(d, { tipo: "nodo", id: add });
  assert.deepEqual(d.sobre, { nodo: add });
  assert.equal(ED.sobrevolar(d, { tipo: "nodo", id: add }), d, "sin cambios no hay estado nuevo");
  d = ED.sobrevolar(d, { tipo: "terminal", nodo: add, puerto: "a", dir: "in" });
  assert.deepEqual(d.sobre, { nodo: add, puerto: "a" });
  assert.equal(ED.sobrevolar(d, FONDO).sobre, null);
});

test("deshacer vuelve atrás un gesto entero", () => {
  let d = ED.inicial();
  let h = H.nuevo(d.g);
  d = poner(d, "add", { x: 0, y: 0 });
  h = H.registrar(h, d.g);
  const puesto = d.g;
  d = ED.pulsar(d, CTX, { tipo: "nodo", id: ids(d)[0] }, { x: 10, y: 10 });
  for (const x of [20, 30, 40]) d = ED.moverA(d, CTX, { x, y: 10 });
  d = ED.soltar(d, CTX, FONDO, { x: 40, y: 10 });
  h = H.registrar(h, d.g);
  let r = H.deshacer(h);
  assert.equal(r.g, puesto, "un arrastre es un solo paso");
  r = H.deshacer(r.h);
  assert.equal(r.g.nodos.length, 0);
  assert.equal(H.deshacer(r.h), null);
  assert.equal(H.rehacer(r.h).g, puesto);
});

test("unir dos salidas no crea nada y dice por qué", () => {
  let d = poner(poner(ED.inicial(), "const", { x: 0, y: 0 }), "const", { x: 0, y: 50 });
  const [a, b] = ids(d);
  d = cablear(d, terminal(d, a, "result"), terminal(d, b, "result"));
  assert.equal(d.g.cables.length, 0);
  assert.match(d.aviso.texto, /salidas/);
  assert.equal(ED.escape(d).aviso, null, "Esc lo quita");
});

test("la selección se mueve con las flechas y se borra con sus cables", () => {
  let d = poner(poner(ED.inicial(), "const", { x: 0, y: 0 }), "negate", { x: 100, y: 0 });
  const [c, neg] = ids(d);
  d = cablear(d, terminal(d, c, "result"), terminal(d, neg, "x"));
  d = ED.pulsar(d, CTX, { tipo: "nodo", id: neg }, { x: 110, y: 10 });
  d = ED.soltar(d, CTX, { tipo: "nodo", id: neg }, { x: 110, y: 10 });
  const x0 = d.g.nodos[1].x;
  d = ED.flecha(d, "ArrowRight", false);
  d = ED.flecha(d, "ArrowRight", true);
  assert.equal(d.g.nodos[1].x, x0 + 9);
  d = ED.borrarSeleccion(d);
  assert.deepEqual(ids(d), [c]);
  assert.equal(d.g.cables.length, 0);
});

test("un tramo seleccionado borra su cable", () => {
  let d = poner(poner(ED.inicial(), "const", { x: 0, y: 0 }), "negate", { x: 100, y: 0 });
  const [c, neg] = ids(d);
  d = cablear(d, terminal(d, c, "result"), terminal(d, neg, "x"));
  d = ED.pulsar(d, CTX, { tipo: "tramo", cable: d.g.cables[0].id, k: 1 }, { x: 90, y: 5 });
  d = ED.borrarSeleccion(ED.soltar(d, CTX, FONDO, { x: 90, y: 5 }));
  assert.equal(d.g.cables.length, 0);
  assert.equal(d.g.nodos.length, 2);
});

test("arrastrar por el fondo selecciona lo que toca y Shift suma", () => {
  let d = poner(poner(poner(ED.inicial(), "const", { x: 0, y: 0 }), "const", { x: 0, y: 100 }), "add", { x: 200, y: 0 });
  const [a, b, add] = ids(d);
  d = ED.pulsar(d, CTX, FONDO, { x: -10, y: -10 });
  d = ED.moverA(d, CTX, { x: 60, y: 130 });
  d = ED.soltar(d, CTX, FONDO, { x: 60, y: 130 });
  assert.deepEqual(d.seleccion.sort(), [a, b].sort());
  d = ED.pulsar(d, CTX, { tipo: "nodo", id: add }, { x: 205, y: 5 }, true);
  assert.deepEqual(d.seleccion.sort(), [a, b, add].sort());
  d = ED.pulsar(d, CTX, FONDO, { x: 500, y: 500 });
  d = ED.soltar(d, CTX, FONDO, { x: 500, y: 500 });
  assert.deepEqual(d.seleccion, [], "un clic en el fondo vacía la selección");
});

test("un bloque cogido de la paleta se suelta arrastrando", () => {
  let d = ED.coger(ED.inicial(), "sign");
  d = ED.moverA(d, CTX, { x: 50, y: 60 });
  d = ED.soltar(d, CTX, FONDO, { x: 50, y: 60 });
  assert.equal(d.g.nodos.length, 1);
  assert.equal(d.g.nodos[0].tipo, "sign");
  assert.equal(ED.soltar(ED.coger(ED.inicial(), "sign"), CTX, null, { x: 0, y: 0 }).g.nodos.length, 0, "fuera del lienzo no se suelta");
});

// ——— Compound Arithmetic (capturas-labview/block-diagram/compound-*) ———

const CA = "compound-arithmetic";
const menuCA = (d, id, puerto) => ED.abrirMenu(d, puerto ? "context.compound-arithmetic-input" : "context.compound-arithmetic", id, 0, 0, puerto);

test("compound arithmetic cambia de modo y con and su salida es entera", () => {
  let d = poner(poner(poner(ED.inicial(), "const", { x: 0, y: 0 }), "const", { x: 0, y: 40 }), CA, { x: 80, y: 10 });
  const [a, b, ca] = ids(d);
  d = cablear(d, terminal(d, a, "result"), terminal(d, ca, "value-0"));
  d = cablear(d, terminal(d, b, "result"), terminal(d, ca, "value-1"));
  let t = tipos(d.g, CAT);
  assert.equal(t.salidas.get(`${ca}.result`), "number", "en Add, dos DBL dan DBL");
  assert.ok([...t.cables.values()].every((c) => !c.coercion));
  d = ED.orden(menuCA(d, ca), "context.compound-arithmetic.change-mode.and", CTX);
  assert.equal(d.g.nodos[2].config.mode, "and");
  t = tipos(d.g, CAT);
  assert.equal(t.salidas.get(`${ca}.result`), "i64", "en AND la operación es entera: la salida sale azul");
  assert.ok([...t.cables.values()].every((c) => c.coercion), "y las DBL entran con coerción, como en compound-and.png");
  assert.ok(ED.marcados(menuCA(d, ca)).has("context.compound-arithmetic.change-mode.and"), "el modo actual lleva la marca");
});

test("invertir y añadir o quitar entradas conserva los cables", () => {
  let d = poner(poner(ED.inicial(), "const", { x: 0, y: 0 }), CA, { x: 80, y: 0 });
  const [c, ca] = ids(d);
  d = cablear(d, terminal(d, c, "result"), terminal(d, ca, "value-1"));
  d = ED.orden(menuCA(d, ca, "value-0"), "context.compound-arithmetic-input.add-input", CTX);
  assert.equal(CAT.puertos(d.g.nodos[1]).in.length, 3);
  assert.equal(d.g.cables[0].a.puerto, "value-2", "la nueva va debajo de la pulsada y el cable sigue a la suya");
  d = ED.orden(menuCA(d, ca, "value-2"), "context.compound-arithmetic-input.invert", CTX);
  assert.deepEqual(d.g.nodos[1].config.inverted, ["value-2"]);
  d = ED.orden(menuCA(d, ca, "value-0"), "context.compound-arithmetic-input.remove-input", CTX);
  assert.equal(d.g.cables[0].a.puerto, "value-1");
  assert.deepEqual(d.g.nodos[1].config.inverted, ["value-1"], "la marca de invertida también");
  d = ED.orden(menuCA(d, ca, "value-1"), "context.compound-arithmetic-input.remove-input", CTX);
  assert.equal(CAT.puertos(d.g.nodos[1]).in.length, 2, "no baja de dos entradas");
  d = ED.orden(menuCA(d, ca), "context.compound-arithmetic.invert", CTX);
  assert.ok(d.g.nodos[1].config.inverted.includes("result"), "Invert en el nodo invierte la salida");
});

test("create constant crea la constante cableada y lista para escribir", () => {
  let d = poner(ED.inicial(), CA, { x: 100, y: 40 });
  const [ca] = ids(d);
  d = ED.orden(menuCA(d, ca, "value-1"), "context.compound-arithmetic-input.create.constant", CTX);
  const c = d.g.nodos[1];
  assert.equal(c.tipo, "const", "del tipo de la entrada: DBL");
  assert.equal(d.g.cables.length, 1);
  assert.deepEqual([d.g.cables[0].de.nodo, d.g.cables[0].a.puerto], [c.id, "value-1"]);
  const [, pe] = terminal(d, ca, "value-1");
  const [, pc] = terminal(d, c.id, "result");
  assert.ok(Math.abs(pe.y - pc.y) < 0.6, "a la altura de la entrada");
  assert.ok(pe.x - pc.x > 0 && pe.x - pc.x < 10, "justo a su izquierda");
  assert.deepEqual(d.edicion, { nodo: c.id, texto: "0", todo: true }, "con el texto seleccionado");
});

test("estirar compound arithmetic por sus asas añade y quita entradas", () => {
  let d = poner(poner(ED.inicial(), "const", { x: 0, y: 0 }), CA, { x: 80, y: 0 });
  const [c, ca] = ids(d);
  d = cablear(d, terminal(d, c, "result"), terminal(d, ca, "value-0"));
  const celda = MEDIDAS_COMPUESTO.celda;
  const y0 = d.g.nodos[1].y;
  d = ED.pulsar(d, CTX, { tipo: "asa", nodo: ca, lado: "abajo" }, { x: 90, y: 20 });
  d = ED.moverA(d, CTX, { x: 90, y: 20 + 3 * celda });
  d = ED.soltar(d, CTX, FONDO, { x: 90, y: 20 + 3 * celda });
  assert.equal(CAT.puertos(d.g.nodos[1]).in.length, 5, "tres celdas más");
  d = ED.pulsar(d, CTX, { tipo: "asa", nodo: ca, lado: "arriba" }, { x: 90, y: 0 });
  d = ED.moverA(d, CTX, { x: 90, y: -celda });
  d = ED.soltar(d, CTX, FONDO, { x: 90, y: -celda });
  assert.equal(CAT.puertos(d.g.nodos[1]).in.length, 6);
  assert.ok(Math.abs(d.g.nodos[1].y - (y0 - celda)) < 0.01, "por arriba el nodo crece hacia arriba");
  assert.equal(d.g.cables[0].a.puerto, "value-1", "y el cable sigue en su celda");
  d = ED.pulsar(d, CTX, { tipo: "asa", nodo: ca, lado: "abajo" }, { x: 90, y: 60 });
  d = ED.moverA(d, CTX, { x: 90, y: -200 });
  assert.equal(CAT.puertos(d.g.nodos[1]).in.length, 2, "nunca menos de dos");
});

// El usuario, contra LabVIEW: Compound Arithmetic es un píxel más ancho que Add.
test("compound arithmetic es un pixel mas ancho que add", () => {
  const d = poner(poner(ED.inicial(), "add", { x: 0, y: 0 }), CA, { x: 60, y: 0 });
  const [add, ca] = d.g.nodos.map((n) => caja(n, CTX).ancho);
  assert.ok(Math.abs(ca - add - 1) < 0.01, `Add ${add}, Compound Arithmetic ${ca}`);
});

// En LabVIEW, un clic en la constante booleana la cambia de TRUE a FALSE; y de
// la paleta Boolean, True Constant sale en TRUE y Compound Arithmetic en AND.
test("la constante booleana cambia con un clic y se mueve arrastrándola", () => {
  let d = ED.coger(ED.inicial(), "bool-const", { value: true });
  d = ED.moverA(d, CTX, { x: 100, y: 100 });
  d = ED.pulsar(d, CTX, FONDO, { x: 100, y: 100 });
  const id = d.g.nodos[0].id;
  assert.equal(d.g.nodos[0].config.value, true);
  const k = caja(d.g.nodos[0], CTX);
  const cuerpo = { x: k.x + 2, y: k.y + k.alto / 2 };
  d = ED.soltar(ED.pulsar(d, CTX, { tipo: "nodo", id }, cuerpo), CTX, { tipo: "nodo", id }, cuerpo);
  assert.equal(d.g.nodos[0].config.value, false, "un clic la cambia");
  d = ED.pulsar(d, CTX, { tipo: "nodo", id }, cuerpo);
  d = ED.moverA(d, CTX, { x: cuerpo.x + 30, y: cuerpo.y });
  d = ED.soltar(d, CTX, FONDO, { x: cuerpo.x + 30, y: cuerpo.y });
  assert.equal(d.g.nodos[0].config.value, false, "arrastrarla no la cambia");
  assert.equal(d.g.nodos[0].x, k.x + 30);

  let e = ED.coger(ED.inicial(), "compound-arithmetic", { mode: "and" });
  e = ED.pulsar(ED.moverA(e, CTX, { x: 50, y: 50 }), CTX, FONDO, { x: 50, y: 50 });
  assert.equal(e.g.nodos[0].config.mode, "and");
});

// En LabVIEW 2026 Q3: un cable que se tira desde una entrada y se suelta en otro
// cable sale de él, con un punto de unión, y baja 12 px antes de la entrada.
test("un cable que acaba en otro cable sale de él como una rama", () => {
  let d = ED.inicial();
  d = poner(d, "const", { x: 20, y: 40 });
  d = poner(d, "add", { x: 200, y: 100 });
  const [k, add] = ids(d);
  d = cablear(d, terminal(d, k, "result"), terminal(d, add, "a"));
  const padre = d.g.cables[0];
  const [tb, pb] = terminal(d, add, "b");
  // Clic en la entrada b y clic en el primer tramo del cable.
  d = ED.pulsar(d, CTX, tb, pb);
  d = ED.soltar(d, CTX, tb, pb);
  const r = ruta(...[`${k}.result`, `${add}.a`].map((t) => extremos(d.g, CTX).get(t)), padre.codos);
  d = ED.pulsar(d, CTX, { tipo: "tramo", cable: padre.id, k: 0 }, { x: r[0][0] + 5, y: r[0][1] });
  assert.equal(d.g.cables.length, 2);
  const nueva = d.g.cables[1];
  assert.deepEqual([nueva.de, nueva.a], [padre.de, { nodo: add, puerto: "b" }], "lleva el mismo dato que el cable del que sale");
  assert.equal(nueva.union[1], r[0][1], "la unión está en el tramo pinchado");
  assert.equal(nueva.union[0], Math.min(pb.x - 12, r[1][0]), "tan cerca del destino como deja el tramo");
  assert.equal(tipos(d.g, CAT).cables.get(nueva.id).roto, null);
  assert.match(D_contenido(d), /class="union"/);

  // Desde una salida, no: ese cable ya tiene fuente.
  d = poner(d, "const", { x: 20, y: 200 });
  const k2 = ids(d)[2];
  const [ts, ps] = terminal(d, k2, "result");
  d = ED.soltar(ED.pulsar(d, CTX, ts, ps), CTX, ts, ps);
  d = ED.pulsar(d, CTX, { tipo: "tramo", cable: padre.id, k: 0 }, { x: r[0][0] + 5, y: r[0][1] });
  assert.equal(d.g.cables.length, 2);
  assert.match(d.aviso.texto, /ya tiene una fuente/);
});

function D_contenido(d) {
  return contenido(d, CTX, tipos(d.g, CAT));
}

// numeric-menu-constante-representacion.png y numeric-menu-control-
// representacion.png: la rejilla de Representation cambia el tipo del objeto.
test("representation cambia el tipo de una constante, un control y un indicador", () => {
  let d = poner(poner(ED.inicial(), "const", { x: 0, y: 0 }), "control", { x: 100, y: 0 });
  d = poner(d, "indicator", { x: 200, y: 0 });
  const [c, k, i] = ids(d);
  const cambiar = (d, id, raiz, abrev) => ED.orden(ED.abrirMenu(d, raiz, id, 0, 0), `${raiz}.representation.${abrev}`, CTX);

  // Una constante DBL con 3,7 pasa a I32 y el valor se lleva a su tipo.
  d = { ...d, g: Gr.fijarValor(d.g, c, 3.7) };
  d = cambiar(d, c, "context.numeric-constant", "i32");
  const k0 = d.g.nodos.find((n) => n.id === c);
  assert.deepEqual([k0.tipo, k0.config.type, k0.config.value], ["num-const", "i32", 4], "la DBL de la paleta pasa a la numérica general");
  assert.ok(ED.marcados(ED.abrirMenu(d, "context.numeric-constant", c, 0, 0)).has("context.numeric-constant.representation.i32"));
  d = cambiar(d, c, "context.numeric-constant", "dbl");
  assert.equal(d.g.nodos.find((n) => n.id === c).config.type, "number");

  // Un control y un indicador cambian el tipo del terminal y del cable.
  d = cambiar(d, k, "context.numeric-control", "u8");
  d = cambiar(d, i, "context.numeric-indicator", "i16");
  d = { ...d, g: Gr.conectar(d.g, CAT, { nodo: k, puerto: "result", dir: "out" }, { nodo: i, puerto: "value", dir: "in" }).g };
  const t = tipos(d.g, CAT);
  assert.equal(t.salidas.get(`${k}.result`), "u8");
  assert.equal(t.entradas.get(`${i}.value`), "i16");
  assert.equal(t.cables.values().next().value.coercion, true, "U8 a I16 lleva punto de coerción");
  assert.match(D_contenido(d), />U8</);
  assert.ok(ED.marcados(ED.abrirMenu(d, "context.numeric-control", k, 0, 0)).has("context.numeric-control.representation.u8"));
  assert.ok(!ED.marcados(ED.abrirMenu(d, "context.numeric-control", k, 0, 0)).has("context.numeric-control.representation.dbl"));

  // Lo que LabVIEW tiene y Telekino no (EXT, FXP y los complejos) no actúa.
  const antes = d.g;
  d = ED.orden(ED.abrirMenu(d, "context.numeric-control", k, 0, 0), "context.numeric-control.representation.csg", CTX);
  assert.equal(d.g, antes);
});

// Expression Node: la expresión se escribe dentro del propio nodo, que se ensancha
// con el texto (block-diagram/numeric-expression-node.png).
test("el texto de un expression node se edita en su sitio y el nodo se ensancha", () => {
  let d = poner(ED.inicial(), "expression-node", { x: 100, y: 100 });
  const [id] = ids(d);
  const ancho0 = caja(d.g.nodos[0], CTX).ancho;
  assert.ok(Math.abs(ancho0 - 24) < 2, `con «x» mide 24 px en LabVIEW; aquí ${ancho0}`);
  d = ED.editar(d, CTX, id);
  assert.deepEqual(d.edicion, { nodo: id, texto: "x", todo: true });
  for (const t of "x*2+sqrt(x)") d = ED.teclear(d, t);
  assert.ok(caja(d.g.nodos[0], CTX, d.edicion).ancho > ancho0 + 30, "crece mientras se escribe");
  d = ED.confirmar(d, CTX);
  assert.equal(d.g.nodos[0].config.expression, "x*2+sqrt(x)");
  assert.match(D_contenido(d), /class="texto-expresion"><span>x\*2\+sqrt\(x\)<\/span>/);
});

// ——— While Loop y For Loop (M4): lo que hace LabVIEW 2026 Q3 en capturas-labview/structures/ ———

import { idsPintados } from "../src/vista.mjs";

/** Coger una estructura de la paleta y soltarla con dos clics: la esquina y la opuesta. */
function colocarBucle(d, tipo, p0, p1) {
  d = ED.moverA(ED.coger(d, tipo), CTX, p0);
  d = ED.pulsar(d, CTX, FONDO, p0);
  d = ED.soltar(d, CTX, FONDO, p0);
  d = ED.moverA(d, CTX, p1);
  return ED.pulsar(d, CTX, FONDO, p1);
}
const nodoDe = (d, id) => d.g.nodos.find((n) => n.id === id);
const hijo = (d, id, tipo) => d.g.nodos.find((n) => n.dentro === id && n.tipo === tipo);
const cajaDe = (d, id) => caja(nodoDe(d, id), CTX);
/** Arrastrar un nodo (o una estructura por su borde) de un punto a otro. */
function arrastrar(d, id, p0, p1) {
  d = ED.pulsar(d, CTX, { tipo: "nodo", id }, p0);
  d = ED.moverA(d, CTX, p1);
  return ED.soltar(d, CTX, { tipo: "nodo", id }, p1);
}
/** Estirar una estructura por una de sus asas, que sólo existen con la estructura seleccionada. */
function estirar(d, id, lado, p0, p1) {
  d = { ...d, seleccion: [id] };
  d = ED.pulsar(d, CTX, { tipo: "asa", nodo: id, lado }, p0);
  d = ED.moverA(d, CTX, p1);
  return ED.soltar(d, CTX, FONDO, p1);
}

// while-loop.png y minimo-*.png: el primer clic fija una esquina, y el segundo,
// o soltar tras arrastrar, la opuesta; un clic sin mover deja 48 × 48 centrado.
test("una estructura se coloca con dos clics o arrastrando un rectángulo", () => {
  // Dos clics.
  let d = ED.moverA(ED.coger(ED.inicial(), "while-loop"), CTX, { x: 800, y: 400 });
  d = ED.pulsar(d, CTX, FONDO, { x: 800, y: 400 });
  assert.deepEqual(d.accion.esquina, { x: 800, y: 400 }, "el primer clic fija la esquina");
  assert.equal(d.g.nodos.length, 0, "y todavía no pone nada");
  d = ED.moverA(ED.soltar(d, CTX, FONDO, { x: 800, y: 400 }), CTX, { x: 1000, y: 600 });
  assert.match(contenido(d, CTX, tipos(d.g, CAT)), /class="rectangulo-estructura" style="left:800px;top:400px;width:200px;height:200px"/, "el rectángulo sigue al cursor");
  d = ED.pulsar(d, CTX, FONDO, { x: 1000, y: 600 });
  const w = d.g.nodos.find((n) => n.tipo === "while-loop");
  assert.deepEqual([w.x, w.y, w.tam.ancho, w.tam.alto], [800, 400, 200, 200]);
  assert.deepEqual(d.seleccion, [], "una estructura recién puesta no queda seleccionada");
  assert.equal(d.accion, null);
  assert.deepEqual(cajaDe(d, hijo(d, w.id, "loop-iteration").id).x, 810, "con sus terminales ya en su sitio");

  // Arrastrando: pulsar, mover y soltar en la esquina opuesta; el rectángulo puede ir en cualquier dirección.
  d = ED.moverA(ED.coger(d, "for-loop"), CTX, { x: 1400, y: 600 });
  d = ED.pulsar(d, CTX, FONDO, { x: 1400, y: 600 });
  d = ED.moverA(d, CTX, { x: 1100, y: 400 });
  d = ED.soltar(d, CTX, FONDO, { x: 1100, y: 400 });
  const f = d.g.nodos.find((n) => n.tipo === "for-loop");
  assert.deepEqual([f.x, f.y, f.tam.ancho, f.tam.alto], [1100, 400, 300, 200]);
  assert.ok(hijo(d, f.id, "loop-count") && hijo(d, f.id, "loop-iteration"));

  // Un clic sin arrastrar: el tamaño mínimo, centrado en el clic.
  d = colocarBucle(d, "while-loop", { x: 700, y: 700 }, { x: 700, y: 700 });
  const mini = d.g.nodos.filter((n) => n.tipo === "while-loop").at(-1);
  assert.deepEqual([mini.x, mini.y, mini.tam.ancho, mini.tam.alto], [676, 676, 48, 48]);
  // Un rectángulo más pequeño que el mínimo también se queda en 48.
  d = colocarBucle(d, "for-loop", { x: 300, y: 700 }, { x: 320, y: 710 });
  const chico = d.g.nodos.filter((n) => n.tipo === "for-loop").at(-1);
  assert.deepEqual([chico.tam.ancho, chico.tam.alto], [48, 48]);
  // Esc suelta la estructura que se llevaba.
  assert.equal(ED.escape(ED.coger(ED.inicial(), "while-loop")).accion, null);
});

test("soltar un nodo dentro de un bucle lo mete y fuera lo saca", () => {
  let d = colocarBucle(ED.inicial(), "while-loop", { x: 100, y: 100 }, { x: 400, y: 300 });
  const w = d.g.nodos.find((n) => n.tipo === "while-loop").id;
  d = poner(d, "add", { x: 200, y: 150 });
  const [add] = d.seleccion;
  assert.equal(nodoDe(d, add).dentro, w, "puesto dentro del bucle, es del bucle");
  d = poner(d, "const", { x: 600, y: 150 });
  const [c] = d.seleccion;
  assert.equal(nodoDe(d, c).dentro, undefined, "puesto fuera, es del diagrama");

  // Un cable de fuera a dentro pasa por un túnel; meter la constante lo deja sin túnel.
  d = cablear(d, terminal(d, c, "result"), terminal(d, add, "a"));
  assert.equal(d.g.nodos.filter((n) => n.tipo === "tunnel-in").length, 1);
  assert.equal(d.g.cables.length, 2);
  d = arrastrar(d, c, { x: 600, y: 150 }, { x: 250, y: 250 });
  assert.equal(nodoDe(d, c).dentro, w, "arrastrada hasta dentro, entra");
  assert.equal(d.g.nodos.filter((n) => n.tipo === "tunnel-in").length, 0, "el túnel ya no hace falta");
  assert.deepEqual(d.g.cables.map((k) => [k.de.nodo, k.a.nodo]), [[c, add]], "el cable va directo");

  // Y sacarla vuelve a pedirlo.
  d = arrastrar(d, c, { x: 250, y: 250 }, { x: 600, y: 150 });
  assert.equal(nodoDe(d, c).dentro, undefined);
  assert.equal(d.g.nodos.filter((n) => n.tipo === "tunnel-in").length, 1);
  assert.equal(d.g.cables.length, 2);
  const t = d.g.nodos.find((n) => n.tipo === "tunnel-in");
  assert.equal(cajaDe(d, t.id).x, 100, "el túnel, en el borde izquierdo");
  const aT = terminales(nodoDe(d, add), CTX).find((k) => k.puerto === "a");
  assert.equal(cajaDe(d, t.id).y + 4.5, Math.round(aT.y - 4.5) + 4.5, "a la altura del terminal de dentro");

  // Soltar una estructura alrededor de nodos ya puestos los mete, con sus túneles (structures/rodear-nodo.png).
  let e = poner(poner(ED.inicial(), "const", { x: 20, y: 200 }), "increment", { x: 300, y: 200 });
  const [c2, inc] = e.g.nodos.map((n) => n.id);
  e = cablear(e, terminal(e, c2, "result"), terminal(e, inc, "x"));
  e = colocarBucle(e, "while-loop", { x: 250, y: 150 }, { x: 400, y: 260 });
  const w2 = e.g.nodos.find((n) => n.tipo === "while-loop").id;
  assert.equal(nodoDe(e, inc).dentro, w2, "lo rodeado entra");
  assert.equal(nodoDe(e, c2).dentro, undefined, "y lo que queda fuera, no");
  assert.equal(e.g.nodos.filter((n) => n.tipo === "tunnel-in").length, 1, "con el túnel donde cruza el cable");
  // Un bucle dentro de otro: lo que se suelta en el interior es del bucle interior.
  e = colocarBucle(e, "for-loop", { x: 270, y: 160 }, { x: 330, y: 250 });
  assert.equal(e.g.nodos.find((n) => n.tipo === "for-loop").dentro, w2, "una estructura dentro de otra");
});

// seleccion.png y rs*.png: el borde se agarra para mover, y las asas, para estirar.
test("mover y estirar un bucle lleva su contenido y deja los túneles en el borde", () => {
  let d = colocarBucle(ED.inicial(), "while-loop", { x: 100, y: 100 }, { x: 300, y: 300 });
  const w = d.g.nodos.find((n) => n.tipo === "while-loop").id;
  d = poner(d, "add", { x: 150, y: 150 });
  const [add] = d.seleccion;
  d = ED.orden(ED.abrirMenu(d, "context.while-loop", w, 0, 0, null, { x: 100, y: 200 }), "context.while-loop.add-shift-register", CTX);
  const izq = d.g.nodos.find((n) => n.tipo === "shift-register-left");
  const der = d.g.nodos.find((n) => n.tipo === "shift-register-right");
  d = poner(d, "const", { x: 20, y: 150 });
  d = cablear(d, terminal(d, d.g.nodos.at(-1).id, "result"), terminal(d, add, "a"));
  const t = d.g.nodos.find((n) => n.tipo === "tunnel-in").id;

  // Mover el bucle por su borde se lleva el add, los terminales, el shift register y el túnel.
  const antes = ["x", "y"].map((k) => [nodoDe(d, add)[k], nodoDe(d, t)[k], nodoDe(d, izq.id)[k]]);
  d = arrastrar(d, w, { x: 100, y: 200 }, { x: 130, y: 220 });
  assert.deepEqual(["x", "y"].map((k, i) => [nodoDe(d, add)[k], nodoDe(d, t)[k], nodoDe(d, izq.id)[k]].map((v, j) => v - antes[i][j])), [[30, 30, 30], [20, 20, 20]]);
  assert.deepEqual([nodoDe(d, w).x, nodoDe(d, w).y], [130, 120]);

  // Estirar por la esquina sudeste: los de la derecha y los de abajo la siguen; lo de la izquierda, no.
  d = estirar(d, w, "se", { x: 330, y: 320 }, { x: 390, y: 360 });
  assert.deepEqual([nodoDe(d, w).tam.ancho, nodoDe(d, w).tam.alto], [260, 240]);
  assert.equal(cajaDe(d, der.id).x, 130 + 260 - 16, "el shift register de la derecha, pegado al nuevo lado");
  assert.equal(cajaDe(d, hijo(d, w, "loop-condition").id).x, 130 + 260 - 26);
  assert.equal(cajaDe(d, hijo(d, w, "loop-iteration").id).y, 120 + 240 - 26);
  assert.equal(cajaDe(d, t).x, 130, "el túnel de la izquierda se queda");
  assert.equal(cajaDe(d, izq.id).y, nodoDe(d, izq.id).y, "los shift registers conservan su altura");
  // Por el noroeste: el lado de arriba y el izquierdo se mueven, y lo de dentro no.
  const posAdd = [nodoDe(d, add).x, nodoDe(d, add).y];
  d = estirar(d, w, "nw", { x: 129, y: 119 }, { x: 109, y: 99 });
  assert.deepEqual([nodoDe(d, w).x, nodoDe(d, w).y, nodoDe(d, w).tam.ancho, nodoDe(d, w).tam.alto], [110, 100, 280, 260]);
  assert.deepEqual([nodoDe(d, add).x, nodoDe(d, add).y], posAdd, "estirar no mueve lo de dentro");
  assert.equal(cajaDe(d, t).x, 110, "pero el túnel sigue al borde");
  // Nunca por debajo de 48 × 48.
  d = estirar(d, w, "se", { x: 389, y: 359 }, { x: 0, y: 0 });
  assert.deepEqual([nodoDe(d, w).tam.ancho, nodoDe(d, w).tam.alto], [48, 48]);
  assert.equal(cajaDe(d, hijo(d, w, "loop-condition").id).x, 110 + 48 - 26);

  // Un túnel resbala por su borde sin salirse de él; con el shift register, su pareja lo sigue.
  d = estirar(d, w, "se", { x: 158, y: 148 }, { x: 358, y: 348 });
  const y0 = nodoDe(d, t).y;
  d = arrastrar(d, t, { x: 114, y: y0 + 4 }, { x: 200, y: y0 + 44 });
  assert.deepEqual([cajaDe(d, t).x, cajaDe(d, t).y], [110, y0 + 40], "sólo cambia su altura");
  const yr = nodoDe(d, izq.id).y;
  d = arrastrar(d, izq.id, { x: 114, y: yr + 4 }, { x: 114, y: yr - 10 });
  assert.equal(nodoDe(d, der.id).y, nodoDe(d, izq.id).y, "las dos flechas, a la misma altura");
  assert.equal(nodoDe(d, izq.id).y, yr - 14, "arrastrado de yr + 4 a yr - 10");
  d = arrastrar(d, izq.id, { x: 114, y: yr - 6 }, { x: 114, y: -500 });
  assert.equal(nodoDe(d, izq.id).y, nodoDe(d, w).y + 6, "sin salirse del marco");
  // Los terminales del bucle no se mueven.
  const i0 = [nodoDe(d, hijo(d, w, "loop-iteration").id).x, nodoDe(d, hijo(d, w, "loop-iteration").id).y];
  d = arrastrar(d, hijo(d, w, "loop-iteration").id, { x: 120, y: 330 }, { x: 200, y: 200 });
  assert.deepEqual([nodoDe(d, hijo(d, w, "loop-iteration").id).x, nodoDe(d, hijo(d, w, "loop-iteration").id).y], i0);

  // Borrar un shift register se lleva a su pareja; los terminales del bucle no se borran; el bucle se va con todo lo suyo.
  d = ED.borrarSeleccion({ ...d, seleccion: [izq.id, hijo(d, w, "loop-iteration").id] });
  assert.ok(!d.g.nodos.some((n) => n.tipo.startsWith("shift-register")), "se van los dos");
  assert.ok(hijo(d, w, "loop-iteration"), "pero «i» se queda");
  d = ED.borrarSeleccion({ ...d, seleccion: [w] });
  assert.deepEqual(d.g.nodos.map((n) => n.tipo), ["const"], "el bucle se va con todo lo suyo y sólo queda lo de fuera");
});

// tunel-entrada.png y tunel-salida.png: un cable de un ámbito a otro lleva un
// túnel donde cruza el borde, a la altura del terminal de dentro.
test("cablear a través del borde crea el túnel", () => {
  let d = colocarBucle(ED.inicial(), "while-loop", { x: 100, y: 100 }, { x: 400, y: 300 });
  const w = d.g.nodos.find((n) => n.tipo === "while-loop").id;
  d = poner(d, "increment", { x: 200, y: 150 });
  const [inc] = d.seleccion;
  d = poner(d, "const", { x: 20, y: 200 });
  const [k] = d.seleccion;
  d = poner(d, "increment", { x: 480, y: 220 });
  const [fuera] = d.seleccion;

  // Entrar: de una salida de fuera a una entrada de dentro.
  d = cablear(d, terminal(d, k, "result"), terminal(d, inc, "x"));
  assert.equal(d.aviso, null);
  const tin = d.g.nodos.find((n) => n.tipo === "tunnel-in");
  assert.equal(tin.dentro, w);
  assert.deepEqual(d.g.cables.map((c) => [c.de.nodo, c.a.nodo]), [[k, tin.id], [tin.id, inc]]);
  const [xi, yi] = [terminal(d, inc, "x")[1].y, cajaDe(d, tin.id)];
  assert.equal(yi.y + 4.5, Math.round(xi - 4.5) + 4.5, "el túnel, a la altura de la entrada a la que va");
  assert.equal(yi.x, 100, "pegado al lado izquierdo");

  // Salir, arrastrando desde la entrada de fuera hacia la salida de dentro: el túnel de salida.
  d = cablear(d, terminal(d, fuera, "x"), terminal(d, inc, "result"));
  const tout = d.g.nodos.find((n) => n.tipo === "tunnel-out");
  assert.equal(tout.dentro, w);
  assert.equal(cajaDe(d, tout.id).x, 400 - 9, "pegado al lado derecho");
  assert.equal(d.g.cables.length, 4);
  assert.equal(tipos(d.g, CAT).salidas.get(`${tin.id}.y`), "number", "el tipo pasa por los túneles");

  // Entre dos bucles, uno dentro de otro: un túnel en cada borde que cruza.
  d = colocarBucle(d, "for-loop", { x: 150, y: 210 }, { x: 260, y: 290 });
  const f = d.g.nodos.find((n) => n.tipo === "for-loop").id;
  d = poner(d, "increment", { x: 180, y: 240 });
  const [nieto] = d.seleccion;
  assert.equal(nodoDe(d, nieto).dentro, f);
  d = cablear(d, terminal(d, k, "result"), terminal(d, nieto, "x"));
  assert.equal(d.g.nodos.filter((n) => n.tipo === "tunnel-in").length, 3, "uno en cada borde: el While, y el For, más el de antes");
  assert.equal(d.aviso, null);
  // Un cable entre dos terminales del mismo bucle no necesita túnel.
  const antes = d.g.nodos.length;
  d = poner(d, "increment", { x: 330, y: 150 });
  d = cablear(d, terminal(d, inc, "result"), terminal(d, d.seleccion[0], "x"));
  assert.equal(d.g.nodos.length, antes + 1, "sólo el nodo nuevo");
});

// menu-while-loop.png, menu-for-loop.png, menu-condicion.png y shift-register.png.
test("los menús de un bucle añaden un shift register y cambian la condición", () => {
  let d = colocarBucle(ED.inicial(), "while-loop", { x: 800, y: 400 }, { x: 1000, y: 600 });
  const w = d.g.nodos.find((n) => n.tipo === "while-loop");
  assert.equal(D.menuDe(w), "context.while-loop");
  d = ED.abrirMenu(d, "context.while-loop", w.id, 803, 500, null, { x: 803, y: 500 });
  const html = D.menuContextual(INV, d.menu, ED.marcados(d));
  assert.deepEqual(idsPintados(html).map((id) => id.slice("context.while-loop.".length)).filter((id) => !id.startsWith("context.")), [
    "visible-items", "help", "examples", "description-and-tip", "add-breakpoint", "structures-palette", "auto-grow", "exclude-from-diagram-cleanup",
    "replace-with-for-loop", "replace-with-timed-loop", "remove-while-loop", "add-shift-register", "stop-if-true", "continue-if-true", "remove-and-rewire", "properties",
  ]);
  assert.equal((html.match(/separador-menu/g) ?? []).length, 6, "los separadores de la captura");
  assert.match(html, /class="item-menu hueco marcado" data-id="context\.while-loop\.auto-grow"/, "Auto Grow, marcado de fábrica");
  assert.match(html, /class="item-menu marcado" data-id="context\.while-loop\.stop-if-true"/, "Stop if True, marcado de fábrica");
  assert.match(html, /class="item-menu hueco" data-id="context\.while-loop\.replace-with-for-loop"/);
  // Visible Items: Label, Subdiagram Label y, tras un separador, Iteration Terminal con su marca.
  const sub = D.menuContextual(INV, ED.sobreMenu(d, "context.while-loop.visible-items", true).menu, ED.marcados(d));
  assert.match(sub, /data-id="context\.while-loop\.visible-items\.subdiagram-label"/);
  assert.match(sub, /class="item-menu hueco marcado" data-id="context\.while-loop\.visible-items\.iteration-terminal"/);

  // Add Shift Register: el par, a la altura del clic, uno en cada lado (shift-register.png: y = 494 con el clic en 500).
  d = ED.orden(d, "context.while-loop.add-shift-register", CTX);
  assert.equal(d.menu, null);
  const izq = d.g.nodos.find((n) => n.tipo === "shift-register-left");
  const der = d.g.nodos.find((n) => n.tipo === "shift-register-right");
  assert.deepEqual([cajaDe(d, izq.id).x, cajaDe(d, izq.id).y, cajaDe(d, der.id).x, cajaDe(d, der.id).y], [800, 494, 984, 494]);
  assert.equal(izq.config.par, der.id);

  // Continue if True, desde el borde del bucle y desde el terminal de condición.
  d = ED.orden(ED.abrirMenu(d, "context.while-loop", w.id, 0, 0), "context.while-loop.continue-if-true", CTX);
  const cond = hijo(d, w.id, "loop-condition");
  assert.equal(cond.config.mode, "continue-if-true");
  d = ED.abrirMenu(d, "context.loop-condition", cond.id, 0, 0);
  assert.ok(ED.marcados(d).has("context.loop-condition.continue-if-true") && !ED.marcados(d).has("context.loop-condition.stop-if-true"));
  d = ED.orden(d, "context.loop-condition.stop-if-true", CTX);
  assert.equal(hijo(d, w.id, "loop-condition").config.mode, "stop-if-true");
  assert.equal(D.menuDe(cond), "context.loop-condition");

  // El For Loop tiene su propio menú, con Add Shift Register y sin Stop if True.
  let e = colocarBucle(ED.inicial(), "for-loop", { x: 100, y: 100 }, { x: 400, y: 300 });
  const f = e.g.nodos.find((n) => n.tipo === "for-loop");
  e = ED.abrirMenu(e, D.menuDe(f), f.id, 0, 0);
  const fh = D.menuContextual(INV, e.menu, ED.marcados(e));
  assert.match(fh, /data-id="context\.for-loop\.configure-iteration-parallelism"/);
  assert.ok(!fh.includes("stop-if-true"));
  assert.equal((fh.match(/separador-menu/g) ?? []).length, 5);
  e = ED.orden(e, "context.for-loop.add-shift-register", CTX);
  assert.ok(e.g.nodos.some((n) => n.tipo === "shift-register-left"), "el For también");
  assert.equal(cajaDe(e, e.g.nodos.find((n) => n.tipo === "shift-register-left").id).y, nodoDe(e, f.id).y + 100 - 6, "sin punto de clic, en medio del bucle");
});

test("el menú de cada nodo del borde de un bucle enseña sus filas", () => {
  let d = colocarBucle(ED.inicial(), "for-loop", { x: 100, y: 100 }, { x: 400, y: 300 });
  const f = d.g.nodos.find((n) => n.tipo === "for-loop").id;
  d = ED.orden(ED.abrirMenu(d, "context.for-loop", f, 0, 0), "context.for-loop.add-shift-register", CTX);
  d = poner(d, "increment", { x: 200, y: 150 });
  const [inc] = d.seleccion;
  d = poner(d, "const", { x: 20, y: 200 });
  d = cablear(d, terminal(d, d.g.nodos.at(-1).id, "result"), terminal(d, inc, "x"));
  d = poner(d, "increment", { x: 480, y: 200 });
  d = cablear(d, terminal(d, inc, "result"), terminal(d, d.seleccion[0], "x"));
  const esperado = {
    "tunnel-in": ["enable-indexing", "replace-with-shift-register", "numeric-palette", "create", "remove-and-rewire", "properties"],
    "tunnel-out": ["tunnel-mode", "replace-with-shift-register", "numeric-palette", "create", "remove-and-rewire", "properties"],
    "loop-iteration": ["create-constant", "create-control", "create-indicator", "create-channel-writer", "numeric-palette", "properties"],
    "loop-count": ["create-constant", "create-control", "create-indicator", "numeric-palette", "remove-and-rewire", "properties"],
    "shift-register-left": ["help", "add-element", "remove-element", "remove-all", "replace-with-tunnels", "replace-with-feedback-node", "numeric-palette", "create", "remove-and-rewire", "properties"],
    "shift-register-right": ["help", "add-element", "remove-element", "remove-all", "replace-with-tunnels", "replace-with-feedback-node", "numeric-palette", "create", "remove-and-rewire", "properties"],
  };
  for (const [tipo, filas] of Object.entries(esperado)) {
    const n = d.g.nodos.find((k) => k.tipo === tipo);
    assert.ok(n, tipo);
    const raiz = D.menuDe(n);
    const abierto = ED.abrirMenu(d, raiz, n.id, 0, 0);
    assert.deepEqual(idsPintados(D.menuContextual(INV, abierto.menu, ED.marcados(abierto))).map((id) => id.slice(raiz.length + 1)), filas, tipo);
  }
  assert.equal(D.menuDe(d.g.nodos.find((n) => n.tipo === "shift-register-left")), "context.shift-register");
});

// menu-tunel-salida.png y menu-tunel-modo.png: Tunnel Mode, con Last Value marcado.
test("el menú de un túnel de salida marca last value", () => {
  let d = colocarBucle(ED.inicial(), "while-loop", { x: 100, y: 100 }, { x: 400, y: 300 });
  const w = d.g.nodos.find((n) => n.tipo === "while-loop").id;
  d = poner(d, "increment", { x: 200, y: 150 });
  const [inc] = d.seleccion;
  d = poner(d, "increment", { x: 480, y: 200 });
  d = cablear(d, terminal(d, inc, "result"), terminal(d, d.seleccion[0], "x"));
  const t = d.g.nodos.find((n) => n.tipo === "tunnel-out");
  assert.equal(t.dentro, w);
  d = ED.abrirMenu(d, D.menuDe(t), t.id, 0, 0);
  assert.ok(ED.marcados(d).has("context.loop-tunnel-output.tunnel-mode.last-value"));
  const html = D.menuContextual(INV, ED.sobreMenu(d, "context.loop-tunnel-output.tunnel-mode", true).menu, ED.marcados(d));
  assert.match(html, /class="item-menu marcado" data-id="context\.loop-tunnel-output\.tunnel-mode\.last-value"/);
  assert.match(html, /class="item-menu hueco" data-id="context\.loop-tunnel-output\.tunnel-mode\.indexing"/);
  assert.match(html, /class="item-menu hueco" data-id="context\.loop-tunnel-output\.tunnel-mode\.concatenating"/);
  assert.match(html, /class="item-menu hueco" data-id="context\.loop-tunnel-output\.tunnel-mode\.conditional"/);
  // Last Value es lo único que hace el compilador; elegirlo no cambia nada.
  const antes = d.g;
  assert.equal(ED.orden(d, "context.loop-tunnel-output.tunnel-mode.last-value", CTX).g, antes);
});

import { compilar } from "../../nucleo/compilador.mjs";
import { ejecutar } from "../../nucleo/ejecutar.mjs";

// Lo hecho con el ratón es el mismo grafo que compila y ejecuta el núcleo: un
// For de 5 vueltas con un shift register que parte de 7 suma 0 + 1 + 2 + 3 + 4.
test("un bucle hecho con el ratón se compila y se ejecuta", async () => {
  let d = colocarBucle(ED.inicial(), "for-loop", { x: 200, y: 100 }, { x: 500, y: 300 });
  const f = d.g.nodos.find((n) => n.tipo === "for-loop").id;
  d = ED.orden(ED.abrirMenu(d, "context.for-loop", f, 0, 0, null, { x: 200, y: 200 }), "context.for-loop.add-shift-register", CTX);
  const [izq, der] = [d.g.nodos.find((n) => n.tipo === "shift-register-left").id, d.g.nodos.find((n) => n.tipo === "shift-register-right").id];
  const nuevo = (bloque, p) => {
    d = poner(d, bloque, p);
    return d.seleccion[0];
  };
  const cinco = nuevo("const", { x: 40, y: 100 });
  d = { ...d, g: Gr.fijarValor(d.g, cinco, 5) };
  const siete = nuevo("const", { x: 40, y: 200 });
  d = { ...d, g: Gr.fijarValor(d.g, siete, 7) };
  const suma = nuevo("add", { x: 300, y: 160 });
  const acum = nuevo("indicator", { x: 600, y: 200 });
  assert.equal(nodoDe(d, suma).dentro, f);
  d = cablear(d, terminal(d, cinco, "result"), terminal(d, hijo(d, f, "loop-count").id, "count"));
  d = cablear(d, terminal(d, siete, "result"), terminal(d, izq, "init"));
  d = cablear(d, terminal(d, izq, "value"), terminal(d, suma, "a"));
  d = cablear(d, terminal(d, hijo(d, f, "loop-iteration").id, "i"), terminal(d, suma, "b"));
  d = cablear(d, terminal(d, suma, "result"), terminal(d, der, "value"));
  d = cablear(d, terminal(d, der, "result"), terminal(d, acum, "value"));
  assert.equal(d.aviso, null);
  assert.ok(!d.g.nodos.some((n) => n.tipo.startsWith("tunnel")), "todos los cables cruzan por shift register o por los terminales: sin túneles");
  const c = compilar(d.g, CAT);
  assert.ok(!c.errores, JSON.stringify(c.errores));
  const escritos = await ejecutar(c, {});
  assert.equal(escritos[acum], 7 + 0 + 1 + 2 + 3 + 4);
});
