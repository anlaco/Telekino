// Lo que el diagrama pinta: rutas de los cables, la vista de terminales, las
// pistas y los menús de clic derecho, contra el vídeo de LabVIEW
// (capturas-labview/block-diagram/numeric-*). Sin navegador: diagrama.mjs
// devuelve HTML.

import assert from "node:assert/strict";
import { test } from "node:test";

import { COLORES } from "../../nucleo/tipos.mjs";
import * as D from "../src/diagrama.mjs";
import * as ED from "../src/edicion.mjs";
import * as Gr from "../../nucleo/grafo.mjs";
import { conectar, crearNodo, nuevo, tipos } from "../../nucleo/grafo.mjs";
import { idsPintados } from "../src/vista.mjs";
import { CAT, INV } from "./comun.mjs";

const CTX = D.contexto(CAT, D.glifosPorBloque(INV), ",");

function con(...bloques) {
  let g = nuevo();
  const ids = [];
  for (const b of bloques) {
    const r = crearNodo(g, CAT, b, 60 * ids.length, 0);
    g = r.g;
    ids.push(r.id);
  }
  return { g, ids };
}

test("un cable sale y entra en horizontal y gira en sus codos", () => {
  const a = { x: 0, y: 10 };
  const b = { x: 100, y: 50 };
  assert.deepEqual(D.ruta(a, b, [60]), [[0, 10], [60, 10], [60, 50], [100, 50]]);
  assert.deepEqual(D.ruta(a, b, [30, 80, 70]), [[0, 10], [30, 10], [30, 80], [70, 80], [70, 50], [100, 50]]);
  assert.equal(D.codosPorDefecto(a, b).length, 1);
  assert.equal(D.codosPorDefecto(b, a).length, 3, "si la entrada queda detrás, rodea");
});

// Vista de terminales, de numeric-vista-terminales.png: la x naranja (DBL), la
// y azul porque le llega un I32, y la salida naranja.
test("la vista de terminales colorea cada terminal con su tipo", () => {
  let { g, ids } = con("const", "num-const", "add");
  const [dbl, i32, add] = ids;
  g = conectar(g, CAT, { nodo: dbl, puerto: "result", dir: "out" }, { nodo: add, puerto: "a", dir: "in" }).g;
  g = conectar(g, CAT, { nodo: i32, puerto: "result", dir: "out" }, { nodo: add, puerto: "b", dir: "in" }).g;
  let d = { ...ED.inicial(), g };
  const sin = D.contenido(d, CTX, tipos(g, CAT));
  assert.doesNotMatch(sin, /vista-terminales/);
  d = ED.orden(ED.abrirMenu(d, "context.function", add, 0, 0), "context.function.visible-items.terminals");
  const html = D.contenido(d, CTX, tipos(d.g, CAT));
  const vista = html.match(/<svg class="vista-terminales"[\s\S]*?<\/svg>/)[0];
  const colores = [...vista.matchAll(/<rect [^>]*fill="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(colores, [COLORES.flotante, COLORES.entero, COLORES.flotante], "x, y y x+y");
  assert.match(vista, /clipPath[\s\S]*polygon points="0,0 /, "recortada con la forma del triángulo");
  assert.match(html, /class="coercion"/, "la y lleva su cuña de coerción");
});

test("las pistas enseñan los terminales sin cablear y el que está bajo el ratón", () => {
  let { g, ids } = con("const", "add");
  g = conectar(g, CAT, { nodo: ids[0], puerto: "result", dir: "out" }, { nodo: ids[1], puerto: "a", dir: "in" }).g;
  const pistas = (sobre) => (D.contenido({ ...ED.inicial(), g, sobre }, CTX, tipos(g, CAT)).match(/class="pista"/g) ?? []).length;
  assert.equal(pistas({ nodo: ids[1] }), 2, "y y x+y; x ya tiene cable");
  assert.equal(pistas({ nodo: ids[1], puerto: "a" }), 3, "el terminal bajo el ratón, aunque esté cableado");
  assert.equal(pistas(null), 0);
});

test("el cable que se tira va punteado en horizontal y luego en vertical", () => {
  const { g, ids } = con("const");
  const d = { ...ED.inicial(), g, accion: { tipo: "cablear", desde: { nodo: ids[0], puerto: "result", dir: "out" }, x: 120, y: 80 } };
  const html = D.contenido(d, CTX, tipos(g, CAT));
  const [, pts] = html.match(/class="cable-tirando" points="([^"]+)"/);
  const p = pts.split(" ").map((s) => s.split(",").map(Number));
  assert.equal(p.length, 3);
  assert.equal(p[0][1], p[1][1], "primero en horizontal");
  assert.deepEqual(p[2], [120, 80], "y acaba en el ratón");
});

test("una constante crece con su texto", () => {
  const { g, ids } = con("num-const");
  const n = g.nodos[0];
  const corto = D.caja(n, CTX).ancho;
  const largo = D.caja(n, CTX, { nodo: ids[0], texto: "43,3" }).ancho;
  assert.ok(largo > corto);
  assert.ok(Math.abs(largo - 26) <= 3, `«43,3» mide ${largo}; en el vídeo, 26`);
});

test("el menú de una función pinta lo declarado en su orden", () => {
  const html = D.menuContextual(INV, { raiz: "context.function", x: 0, y: 0, abierto: "context.function.visible-items" });
  const pintados = idsPintados(html);
  const esperado = [...INV.hijos("context.function"), ...INV.hijos("context.function.visible-items")].map((e) => e.id);
  assert.deepEqual([...pintados].sort(), [...esperado].sort());
  assert.deepEqual(pintados.slice(0, INV.hijos("context.function").length), INV.hijos("context.function").map((e) => e.id));
  assert.equal((html.match(/separador-menu/g) ?? []).length, 5, "los separadores de numeric-menu-funcion.png");
  assert.match(html, /class="item-menu" data-id="context\.function\.visible-items\.terminals"/, "Terminals está hecho");
  assert.match(html, /class="item-menu hueco" data-id="context\.function\.visible-items\.label"/);
});

// numeric-menu-constante.png: el menú de la constante es más ancho que el de
// Add (334 px del vídeo frente a 246) porque «Change to Shared Variable Node»
// es más largo; el texto no se sale.
test("un menú se ajusta a su texto más largo", () => {
  const ancho = (raiz) => Number(D.menuContextual(INV, { raiz, x: 0, y: 0 }).match(/width:([\d.]+)px/)[1]);
  const [funcion, constante] = [ancho("context.function"), ancho("context.numeric-constant")];
  assert.ok(Math.abs(funcion - 246 / 1.5) <= 8, `el de Add mide ${funcion}; en el vídeo, 164`);
  assert.ok(Math.abs(constante - 334 / 1.5) <= 10, `el de la constante mide ${constante}; en el vídeo, 223`);
});

// numeric-terminales-icono.png y numeric-terminales.png (medidas a 1:1 en
// boolean-terminales-icono.png: 38 × 38, y boolean-terminal-compacto.png:
// 32 × 16): con View As Icon, el
// terminal enseña el control en pequeño; sin ella, una caja compacta con DBL.
// El cable entra o sale por la flecha. numeric-menu-control.png y
// numeric-menu-indicador.png: sus menús, con View As Icon marcada.
test("los terminales del panel se ven como icono o compactos", () => {
  const { g, ids } = con("control", "indicator");
  const [control, indicador] = g.nodos;
  assert.deepEqual([D.caja(control, CTX).ancho, D.caja(control, CTX).alto], [38, 38]);
  const t = D.terminales(control, CTX).find((k) => k.puerto === "result");
  assert.deepEqual([t.dir, t.x, t.y], ["out", control.x + 38, control.y + 19.5]);
  assert.equal(D.terminales(indicador, CTX).find((k) => k.puerto === "value").x, indicador.x, "el indicador recibe por la izquierda");
  assert.match(D.contenido({ ...ED.inicial(), g }, CTX, tipos(g, CAT)), />DBL</);

  assert.equal(D.menuDe(control), "context.numeric-control");
  assert.equal(D.menuDe(indicador), "context.numeric-indicator");
  let d = ED.abrirMenu({ ...ED.inicial(), g }, "context.numeric-control", ids[0], 0, 0);
  assert.ok(ED.marcados(d).has("context.numeric-control.view-as-icon"));
  const html = D.menuContextual(INV, d.menu, ED.marcados(d));
  assert.match(html, /class="item-menu marcado" data-id="context\.numeric-control\.view-as-icon"/, "View As Icon está hecha y marcada");
  assert.match(html, /class="item-menu hueco" data-id="context\.numeric-control\.change-to-indicator"/);
  assert.equal((html.match(/separador-menu/g) ?? []).length, 6, "los separadores de numeric-menu-control.png");

  d = ED.orden(d, "context.numeric-control.view-as-icon", CTX);
  const compacto = d.g.nodos[0];
  assert.deepEqual([D.caja(compacto, CTX).ancho, D.caja(compacto, CTX).alto], [32, 16]);
  assert.equal(D.terminales(compacto, CTX)[0].y, compacto.y + 8.5);
  assert.ok(!ED.marcados(ED.abrirMenu(d, "context.numeric-control", ids[0], 0, 0)).has("context.numeric-control.view-as-icon"));
});

// numeric-menu-control-representacion.png y numeric-menu-constante-
// representacion.png: no es una lista sino una rejilla de 4 columnas con los
// iconos de EXT a CSG; la representación actual lleva un marco azul.
test("representation se abre como una rejilla de iconos con la actual marcada", () => {
  const { g, ids } = con("control");
  let d = ED.abrirMenu({ ...ED.inicial(), g }, "context.numeric-control", ids[0], 0, 0);
  d = ED.sobreMenu(d, "context.numeric-control.representation", true);
  const html = D.menuContextual(INV, d.menu, ED.marcados(d));
  assert.match(html, /<div class="menu-contextual rejilla" data-menu="context\.numeric-control\.representation"/);
  const celdas = [...html.matchAll(/class="item-menu celda-rep([^"]*)" data-id="context\.numeric-control\.representation\.(\w+)" style="left:([\d.]+)px;top:([\d.]+)px"/g)];
  assert.deepEqual(celdas.map((c) => c[2]), ["ext", "dbl", "sgl", "fxp", "i64", "i32", "i16", "i8", "u64", "u32", "u16", "u8", "cxt", "cdb", "csg"], "el orden de LabVIEW");
  const R = D.MEDIDAS_REJILLA;
  assert.deepEqual(celdas.slice(0, 5).map((c) => [Number(c[3]), Number(c[4])]), [[10, 25], [58, 25], [106, 25], [154, 25], [10, 73]], "cuatro columnas, a 48 px");
  assert.deepEqual(celdas.filter((c) => c[1].includes("hueco")).map((c) => c[2]), ["ext", "fxp", "cxt", "cdb", "csg"], "lo que Telekino no tiene va en gris");
  assert.deepEqual(celdas.filter((c) => c[1].includes("marcado")).map((c) => c[2]), ["dbl"]);
  assert.equal(html.slice(html.indexOf("menu-contextual rejilla")).match(/<svg/g).length, 15, "un icono por celda");
  assert.equal(R.caja, 32);
});

// boolean-terminales-icono.png, boolean-terminal-compacto.png y
// boolean-menu-control.png (diagrama): el terminal de un control booleano es
// verde, lleva «TF» y el dibujo del control; su menú tiene la rejilla de
// Mechanical Action y View As Icon.
test("el terminal de un control booleano se ve como icono o compacto y su menú cambia la acción mecánica", () => {
  let { g, ids } = con("bool-control", "bool-indicator");
  g = Gr.fijarConfig(g, ids[0], { style: "stop-button", mechanical: "latch-when-released" });
  g = Gr.fijarConfig(g, ids[1], { style: "square-led" });
  const [control, indicador] = g.nodos;
  const verde = `stroke="${COLORES.booleano}"`;
  let html = D.contenido({ ...ED.inicial(), g }, CTX, tipos(g, CAT));
  assert.equal((html.match(/>TF</g) ?? []).length, 2);
  assert.ok(html.includes(verde));
  assert.ok(html.includes(">STOP<"), "el terminal enseña el control en pequeño");
  assert.deepEqual([D.caja(control, CTX).ancho, D.caja(control, CTX).alto], [38, 38], "como el numérico");
  assert.equal(D.terminales(control, CTX).find((k) => k.puerto === "result").dir, "out");
  assert.equal(D.terminales(indicador, CTX).find((k) => k.puerto === "value").dir, "in");

  assert.equal(D.menuDe(control), "context.boolean-control-terminal");
  let d = ED.abrirMenu({ ...ED.inicial(), g }, "context.boolean-control-terminal", ids[0], 0, 0);
  assert.ok(ED.marcados(d).has("context.boolean-control-terminal.view-as-icon"));
  assert.ok(ED.marcados(d).has("context.boolean-control-terminal.mechanical-action.latch-when-released"));
  const lista = D.menuContextual(INV, d.menu, ED.marcados(d));
  assert.match(lista, /class="item-menu marcado" data-id="context\.boolean-control-terminal\.view-as-icon"/);
  assert.match(lista, /class="item-menu hueco" data-id="context\.boolean-control-terminal\.change-to-constant"/);
  assert.equal((lista.match(/separador-menu/g) ?? []).length, 5, "los separadores de boolean-menu-control.png");

  // La acción mecánica se cambia también desde aquí.
  d = ED.orden(d, "context.boolean-control-terminal.mechanical-action.switch-when-pressed", CTX);
  assert.equal(d.g.nodos[0].config.mechanical, "switch-when-pressed");

  // Sin View As Icon, la caja compacta con TF.
  d = ED.orden(ED.abrirMenu(d, "context.boolean-control-terminal", ids[0], 0, 0), "context.boolean-control-terminal.view-as-icon", CTX);
  html = D.contenido(d, CTX, tipos(d.g, CAT));
  assert.deepEqual([D.caja(d.g.nodos[0], CTX).ancho, D.caja(d.g.nodos[0], CTX).alto], [32, 16]);
  assert.ok(!html.includes(">STOP<") && html.includes(">TF<"));
});

// ——— While Loop y For Loop (M4): medidas de capturas-labview/structures/ ———

const bucle = (tipo, x, y, ancho, alto) => {
  const r = Gr.crearEstructura(Gr.nuevo(), CAT, tipo, x, y, ancho, alto);
  return { g: ED.fijarBordes(r.g, CAT), id: r.id };
};
const hijoDe = (g, id, tipo) => g.nodos.find((n) => n.dentro === id && n.tipo === tipo);
const rect = (g, id) => {
  const k = D.caja(g.nodos.find((n) => n.id === id), CTX);
  return [k.x, k.y, k.ancho, k.alto];
};

// while-loop.png: 200 × 200 en (800, 400) con «i» en (810, 574) y la condición
// en (974, 574), cada una de 16 × 16; borde de 6 px #7f7f7f con las esquinas
// redondeadas y la marca de estirar abajo a la derecha.
test("un while loop se dibuja con las medidas de LabVIEW", () => {
  const { g, id } = bucle("while-loop", 800, 400, 200, 200);
  assert.deepEqual(rect(g, id), [800, 400, 200, 200]);
  assert.deepEqual(rect(g, hijoDe(g, id, "loop-iteration").id), [810, 574, 16, 16]);
  assert.deepEqual(rect(g, hijoDe(g, id, "loop-condition").id), [974, 574, 16, 16]);
  assert.equal(hijoDe(g, id, "loop-count"), undefined, "el While no tiene cuenta");
  const html = D.contenido({ ...ED.inicial(), g }, CTX, tipos(g, CAT));
  assert.match(html, /class="nodo estructura estructura-while"/);
  assert.match(html, /<svg class="marco-bucle" viewBox="0 0 200 200" width="200" height="200"/);
  assert.match(html, /M5,0 H196 V1 H197 V2 H199 V5 H200/, "la esquina redondeada, fila a fila");
  assert.match(html, /#7f7f7f/);
  // El interior no recibe el ratón: sólo las cuatro bandas del marco, de 6 px.
  assert.equal((html.match(/class="banda-estructura/g) ?? []).length, 4);
  assert.ok(!html.includes('data-asa="se"'), "sin seleccionar no hay asas");
  // «i» y la condición con su glifo; Continue if True cambia el de la condición.
  assert.match(html, /stroke="#0000ff" stroke-width="2"/);
  assert.match(html, /stroke="#007f00" stroke-width="1"/);
  assert.match(html, /fill="#ff0000"/, "Stop if True: el disco rojo");
  const continuar = Gr.fijarConfig(g, hijoDe(g, id, "loop-condition").id, { mode: "continue-if-true" });
  const html2 = D.contenido({ ...ED.inicial(), g: continuar }, CTX, tipos(continuar, CAT));
  assert.ok(!html2.includes('fill="#ff0000"') && html2.includes("M6,3h1v1h-1z"), "Continue if True: la flecha circular verde");
  // Con un clic, el tamaño mínimo (48 × 48): «i» y la condición se solapan 4 px (minimo-while.png).
  const mini = bucle("while-loop", 676, 676, 48, 48);
  const [i, c] = [rect(mini.g, hijoDe(mini.g, mini.id, "loop-iteration").id), rect(mini.g, hijoDe(mini.g, mini.id, "loop-condition").id)];
  assert.equal(i[0] + 16 - c[0], 4);
});

// for-loop.png: 300 × 200 en (1100, 400), con las tres hojas dentro de la caja,
// la «N» en la esquina y la «i» a 10 px de la izquierda y 26 del pie.
test("un for loop se dibuja en tres hojas con su cuenta", () => {
  const { g, id } = bucle("for-loop", 1100, 400, 300, 200);
  assert.deepEqual(rect(g, id), [1100, 400, 300, 200]);
  assert.deepEqual(rect(g, hijoDe(g, id, "loop-count").id), [1100, 400, 16, 16]);
  assert.deepEqual(rect(g, hijoDe(g, id, "loop-iteration").id), [1110, 574, 16, 16]);
  assert.equal(hijoDe(g, id, "loop-condition"), undefined, "el For no tiene condición");
  const html = D.contenido({ ...ED.inicial(), g }, CTX, tipos(g, CAT));
  assert.match(html, /class="nodo estructura estructura-for"/);
  assert.equal((html.match(/<rect x="[0-9.]+" y="[0-9.]+" width="295" height="195" fill="#fff" stroke="#000"/g) ?? []).length, 2, "dos hojas detrás");
  assert.match(html, /M0\.5,0\.5 H295\.5 V188\.5 L288\.5,195\.5 H0\.5 Z/, "la delantera, con el doblez");
  assert.equal(D.menuDe(g.nodos.find((n) => n.id === id)), "context.for-loop");
});

// shift-register.png y tunel-*.png: 16 × 12 pegados a los lados con las flechas
// ▼ y ▲, y túneles de 9 × 9 del color de su tipo, del ancho del borde.
test("los túneles y los shift registers se dibujan en el borde con el color de su tipo", () => {
  let { g, id } = bucle("while-loop", 800, 400, 200, 200);
  const sr = Gr.crearRegistro(g, CAT, id, 494);
  g = ED.fijarBordes(sr.g, CAT);
  assert.deepEqual(rect(g, sr.izquierdo), [800, 494, 16, 12]);
  assert.deepEqual(rect(g, sr.derecho), [984, 494, 16, 12]);
  // Un I32 de fuera a un Add de dentro pasa por un túnel de entrada azul; el Add, a otro de salida.
  const k = Gr.crearNodo(g, CAT, "num-const", 700, 440);
  const a = Gr.crearNodo(k.g, CAT, "add", 880, 440);
  g = Gr.meter(a.g, CAT, [a.id], id);
  g = Gr.fijarValor(g, k.id, 3, "i32");
  const c1 = Gr.conectarCruzando(g, CAT, { nodo: k.id, puerto: "result", dir: "out" }, { nodo: a.id, puerto: "a", dir: "in" });
  assert.ok(!c1.motivo, c1.motivo);
  g = ED.fijarBordes(c1.g, CAT);
  const t = g.nodos.find((n) => n.tipo === "tunnel-in");
  assert.deepEqual([rect(g, t.id)[0], rect(g, t.id)[2], rect(g, t.id)[3]], [800, 9, 9], "el de entrada, pegado al lado izquierdo");
  const salida = Gr.crearTunel(g, CAT, id, "out", 446);
  g = ED.fijarBordes(salida.g, CAT);
  assert.deepEqual(rect(g, salida.id).slice(0, 1), [991], "el de salida, a 9 px del lado derecho");
  const html = D.contenido({ ...ED.inicial(), g }, CTX, tipos(g, CAT));
  assert.ok(html.includes(`width="9" height="9"`) && html.includes(`fill="${COLORES.entero}" stroke="#4c4c3d"`), "el túnel lleva el color del I32");
  assert.match(html, /points="2\.5,4 13\.5,4 8,9\.5"/, "la flecha ▼ del shift register de la izquierda");
  assert.match(html, /points="2\.5,8 13\.5,8 8,2\.5"/, "la flecha ▲ del de la derecha");
  // Un túnel tiene un puerto a cada lado del borde: entra por la izquierda y sale por la derecha.
  const ts = D.terminales(t, CTX);
  assert.deepEqual(ts.map((p) => [p.puerto, p.dir]), [["x", "in"], ["y", "out"]]);
  assert.ok(ts[0].x < ts[1].x);
});

// seleccion.png: el tinte f5f5fc, el contorno de trazos y ocho asas de 6 × 6.
test("una estructura seleccionada enseña sus ocho asas", () => {
  const { g, id } = bucle("while-loop", 800, 400, 200, 200);
  const html = D.contenido({ ...ED.inicial(), g, seleccion: [id] }, CTX, tipos(g, CAT));
  assert.deepEqual([...html.matchAll(/data-asa="(\w+)"/g)].map((m) => m[1]), D.ASAS);
  assert.match(html, /class="tinte-estructura"/);
  const k = D.caja(g.nodos.find((n) => n.id === id), CTX);
  assert.deepEqual(D.cajaAsa("nw", k), { x: 0, y: 0, ancho: 6, alto: 6 });
  assert.deepEqual(D.cajaAsa("se", k), { x: 194, y: 194, ancho: 6, alto: 6 });
  assert.deepEqual(D.cajaAsa("n", k), { x: 97, y: 0, ancho: 6, alto: 6 });
  // Rodear la estructura con un rectángulo la elige; tocar sólo su interior, no.
  assert.deepEqual(D.dentroDe(g, CTX, { x0: 790, y0: 390, x1: 1010, y1: 610 }).includes(id), true);
  assert.equal(D.dentroDe(g, CTX, { x0: 850, y0: 450, x1: 900, y1: 500 }).includes(id), false);
});
