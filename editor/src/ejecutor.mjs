// El worker donde corre un VI (DT-039, decisión 3; DT-040): fuera del hilo de
// la página, para que la interfaz no se congele mientras el VI trabaja.
//
// Recibe:
//   { orden: "run", compilado, valores, separador }  el módulo, el valor de los controles y el separador decimal del sistema
//   { orden: "control", nodo, valor }      un control cambiado mientras corre
//   { orden: "abort" }                     Abort
// Manda:
//   { escritos: { nodo: valor } }           lo que llega a los indicadores, en vivo
//   { soltar: nodo }                         un Latch leído, que vuelve a FALSE
//   { fin: true, error?, abortado? }         el VI ha acabado
//
// Las escrituras se juntan y salen cuando el VI cede (una espera) o acaba: un
// bucle que escribe miles de veces por segundo no inunda la página, y el panel
// enseña el último valor, como LabVIEW.

import { ejecutar } from "../../nucleo/ejecutar.mjs";

let valores = null;
let parar = null;
let pendientes = {};
let programado = false;

function vaciar() {
  programado = false;
  if (!Object.keys(pendientes).length) return;
  postMessage({ escritos: pendientes });
  pendientes = {};
}

onmessage = async ({ data }) => {
  if (data.orden === "control") {
    if (valores) valores[data.nodo] = data.valor;
    return;
  }
  if (data.orden === "abort") return parar?.abort();
  if (data.orden !== "run") return;
  valores = { ...data.valores };
  parar = new AbortController();
  const opciones = {
    senal: parar.signal,
    separador: data.separador,
    alEscribir: (nodo, v) => {
      pendientes[nodo] = v;
      if (!programado) {
        programado = true;
        setTimeout(vaciar);
      }
    },
    alSoltar: (nodo) => postMessage({ soltar: nodo }),
  };
  try {
    await ejecutar(data.compilado, valores, opciones);
    vaciar();
    postMessage({ fin: true });
  } catch (e) {
    vaciar();
    postMessage(e.abortado ? { fin: true, abortado: true } : { fin: true, error: e.message });
  } finally {
    valores = null;
    parar = null;
  }
};
