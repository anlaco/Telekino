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
