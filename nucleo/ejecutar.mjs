// Ejecutar un VI compilado (compilador.mjs): instanciar su módulo WebAssembly y
// correr sus clumps por flujo de datos (DT-040).
//
// Es el anfitrión del módulo: le da los valores de los controles cuando los lee
// y recoge los de los indicadores cuando los escribe, en ese momento. Le da
// también el tiempo: el reloj de milisegundos y las esperas, que suspenden el
// clump que las llama (JSPI) y dejan correr a los demás. No le da nada más: un
// VI no tiene más puertas que las que se le importan (DT-039, decisión 4). Lo
// usan igual el worker del editor y la línea de órdenes, en Node.

import { NUMERICOS, representacion } from "./tipos.mjs";
import { FUNCIONES } from "./expresion.mjs";
import { tipoWasm } from "./compilador.mjs";

/** El valor de un control, en la forma que espera el módulo. */
function aWasm(v, tipo) {
  if (tipo === "boolean") return v ? 1 : 0;
  const vt = tipoWasm(tipo);
  if (vt === "i64") return BigInt(Math.round(Number(v ?? 0)));
  if (vt === "i32") return Math.round(Number(v ?? 0)) | 0;
  return Number(v ?? 0);
}

/** Lo que escribe el módulo en un indicador, como número de JavaScript o booleano. */
function deWasm(v, tipo) {
  if (tipo === "boolean") return v !== 0;
  const r = representacion(tipo);
  if (typeof v === "bigint") return Number(r === "u64" ? BigInt.asUintN(64, v) : v);
  if (r === "u32") return v >>> 0;
  return NUMERICOS[r]?.entero ? v | 0 : v;
}

/** Las funciones del Expression Node que el compilador importa. */
const funcionesMath = Object.fromEntries(
  Object.entries(FUNCIONES)
    .filter(([, f]) => f.js)
    .map(([n, f]) => [`fn_${n}`, f.js]),
);

/** ¿Trae este motor JSPI, para suspender un clump mientras espera? */
export const conJSPI = typeof WebAssembly.Suspending === "function" && typeof WebAssembly.promising === "function";

/** El error con que acaba un VI abortado: no es un fallo del VI. */
export const abortado = () => Object.assign(new Error("El VI se abortó."), { abortado: true });

/** El reloj de milisegundos de LabVIEW: un U32 que da la vuelta, con el cero sin definir. */
const reloj = () => Math.floor(performance.now()) >>> 0;

/**
 * Corre los clumps por flujo de datos: cada uno en cuanto han acabado todos de
 * los que depende, y a la vez los que no dependen entre sí. `correr(i)` lanza
 * el clump i y devuelve una promesa si tarda. Acaba cuando acaban todos; el
 * primer error (o el Abort) lo para todo.
 */
export function planificar(clumps, correr, senal) {
  return new Promise((ok, mal) => {
    const faltan = clumps.map((k) => k.deps.length);
    const siguen = clumps.map(() => []);
    clumps.forEach((k, i) => k.deps.forEach((d) => siguen[d].push(i)));
    let hechos = 0;
    let roto = false;
    const fallo = (e) => {
      if (!roto) {
        roto = true;
        mal(e);
      }
    };
    const acabar = (i) => {
      if (roto) return;
      hechos++;
      for (const s of siguen[i]) if (--faltan[s] === 0) lanzar(s);
      if (hechos === clumps.length) ok();
    };
    const lanzar = (i) => {
      if (roto) return;
      if (senal?.aborted) return fallo(abortado());
      let r;
      try {
        r = correr(i);
      } catch (e) {
        return fallo(e);
      }
      if (r && typeof r.then === "function") r.then(() => acabar(i), fallo);
      else acabar(i);
    };
    if (!clumps.length) return ok();
    senal?.addEventListener("abort", () => fallo(abortado()), { once: true });
    clumps.forEach((k, i) => {
      if (!k.deps.length) lanzar(i);
    });
  });
}

/**
 * Ejecuta el VI compilado. `valores` da el valor de cada control por su id de
 * nodo, y se lee cada vez que el diagrama lee el control: quien llama puede
 * cambiarlo mientras el VI corre. Devuelve el valor de cada indicador escrito,
 * por id. `opciones`:
 * - `alEscribir(nodo, valor)`: cada escritura en un indicador, en el momento.
 * - `alSoltar(nodo)`: un control Latch que el diagrama ha leído a TRUE y que
 *   vuelve solo a FALSE (comprobado en LabVIEW con el botón Stop).
 * - `senal`: un AbortSignal; el Abort para el VI aunque esté esperando, y la
 *   promesa se rechaza con un error `abortado`.
 */
export async function ejecutar(compilado, valores = {}, opciones = {}) {
  const { bytes, controles, indicadores, clumps } = compilado;
  const { alEscribir, alSoltar, senal } = opciones;
  if (clumps.some((k) => k.largo) && !conJSPI)
    throw new Error("Este VI espera (Wait…) y este motor de JavaScript no trae JSPI. En Node: node --experimental-wasm-jspi.");
  const escritos = {};
  const leer = (i) => {
    const { nodo, tipo, mecanica } = controles[i];
    const v = valores[nodo];
    if (v && mecanica?.startsWith("latch")) {
      valores[nodo] = false;
      alSoltar?.(nodo);
    }
    return aWasm(v, tipo);
  };
  const escribir = (i, v) => {
    const { nodo, tipo } = indicadores[i];
    escritos[nodo] = deWasm(v, tipo);
    alEscribir?.(nodo, escritos[nodo]);
  };
  const panel = {};
  for (const vt of ["i32", "i64", "f32", "f64"]) {
    panel[`leer_${vt}`] = leer;
    panel[`escribir_${vt}`] = escribir;
  }
  const dormir = (ms) =>
    new Promise((ok, mal) => {
      if (senal?.aborted) return mal(abortado());
      const fuera = () => {
        clearTimeout(t);
        mal(abortado());
      };
      const t = setTimeout(() => {
        senal?.removeEventListener("abort", fuera);
        ok();
      }, ms);
      senal?.addEventListener("abort", fuera, { once: true });
    });
  const suspendible = (f) => (conJSPI ? new WebAssembly.Suspending(f) : f);
  // Ceder en un bucle (DT-041): el bucle llama cuando agota su presupuesto de
  // vueltas; aquí se ajusta para que llame cada ~1 ms, y cada ~8 ms se suspende
  // de verdad para que corran los demás clumps, el panel y Abort. En un worker se
  // suspende por un MessageChannel, que es inmediato (setTimeout(0) tarda hasta 4
  // ms); en Node, por setImmediate.
  let canalCeder = null;
  const ceder1 = () =>
    new Promise((ok) => {
      // En Node, setImmediate deja correr a los temporizadores; un MessageChannel no.
      if (typeof setImmediate === "function") return setImmediate(ok);
      if (!canalCeder) {
        canalCeder = new MessageChannel();
        canalCeder.port1.unref?.();
      }
      canalCeder.port1.onmessage = ok;
      canalCeder.port2.postMessage(0);
    });
  let presupuesto = 1;
  let ultimaLlamada = performance.now();
  let ultimaCesion = ultimaLlamada;
  const ceder = suspendible(() => {
    if (senal?.aborted) throw abortado();
    const ahora = performance.now();
    const pasado = Math.max(ahora - ultimaLlamada, 0.001);
    presupuesto = Math.max(1, Math.min(1 << 24, Math.round((presupuesto * 1) / pasado)));
    if (ahora - ultimaCesion < 8) {
      ultimaLlamada = ahora;
      return presupuesto;
    }
    return ceder1().then(() => {
      if (senal?.aborted) throw abortado();
      ultimaLlamada = ultimaCesion = performance.now();
      return presupuesto;
    });
  });
  // Un subplan: los clumps de un cuerpo con varios nodos largos, a la vez (DT-041).
  let correrClump = null;
  const correr_plan = suspendible(async (p) => {
    await planificar(compilado.planes[p], (i) => correrClump(`p${p}c${i}`, compilado.planes[p][i].largo), senal);
    return 0;
  });
  const tiempo = {
    reloj,
    ceder,
    correr_plan,
    esperar: suspendible(async (ms) => {
      await dormir(ms);
      return reloj();
    }),
    esperar_multiplo: suspendible(async (m) => {
      await dormir(m > 0 ? m - (reloj() % m) : 0);
      return reloj();
    }),
  };
  const { instance } = await WebAssembly.instantiate(bytes, { panel, tiempo, math: { random: Math.random, pow: Math.pow, ...funcionesMath } });
  const ex = instance.exports;
  const prometidas = new Map();
  correrClump = (nombre, largo) => {
    if (!largo) return ex[nombre]();
    if (!prometidas.has(nombre)) prometidas.set(nombre, WebAssembly.promising(ex[nombre]));
    return prometidas.get(nombre)();
  };
  if (clumps.some((k) => k.largo) || compilado.planes?.length) {
    if (!conJSPI) throw new Error("Este VI espera (Wait…) y este motor de JavaScript no trae JSPI. En Node: node --experimental-wasm-jspi.");
  }
  try {
    await planificar(clumps, (i) => correrClump(`c${i}`, clumps[i].largo), senal);
  } finally {
    canalCeder?.port1.close();
  }
  return escritos;
}
