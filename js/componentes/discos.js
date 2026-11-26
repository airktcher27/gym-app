// Calculadora de discos: qué poner en la mancuerna para el peso de hoy, con los discos que tienes.
import { $, estado, escapar, numero, kg, decimal } from "../nucleo.js";
import { discosPara, pesosPosibles } from "../calculos.js";

let carga = "dos";
let alUsar = null;
let elegido = null;

export const opcionesDiscos = () => {
  const a = estado.datos.ajustes;
  return { barra: a.barra || 0, discos: a.discos || [], maxPorLado: a.maxPorLado || 5 };
};

function disco(k) {
  // El alto del disco crece con su peso: así se ve como en la barrita.
  const alto = Math.round(26 + Math.min(k, 5) * 7);
  return `<span class="disco" style="height:${alto}px" title="${decimal(k, 2)} kg">${decimal(k, 2)}</span>`;
}

function pintar() {
  const op = { ...opcionesDiscos(), carga };
  const v = numero($("#discos-objetivo").value);
  for (const b of $("#discos-carga").children) b.setAttribute("aria-pressed", String(b.dataset.carga === carga));
  const res = $("#discos-resultado");
  elegido = null;
  if (!op.discos.length) {
    res.innerHTML = `<p class="aviso-chico">Agrega tus discos en Ajustes → Mancuernas y discos.</p>`;
  } else if (v === null || Number.isNaN(v) || v <= 0) {
    res.innerHTML = `<p class="aviso-chico">Escribe el peso de una mancuerna.</p>`;
  } else {
    const r = discosPara(v, op);
    if (r.exacto) {
      elegido = r.peso;
      const enDiscos = r.porLado.reduce((a, b) => a + b, 0) * 2;
      res.innerHTML = `
        <div class="discos-visual">
          <div class="mancuerna">${[...r.porLado].reverse().map(disco).join("")}<span class="mango"></span>${r.porLado.map(disco).join("")}</div>
          <p><b>A cada lado${carga === "dos" ? " de cada mancuerna" : ""}:</b> ${r.porLado.length ? r.porLado.map((k) => `${decimal(k, 2)} kg`).join(" + ") : "nada"}</p>
          <p class="ayuda-chica">Total: ${kg(r.peso)} por mancuerna = barrita ${kg(op.barra)} + ${kg(enDiscos)} en discos.</p>
        </div>`;
    } else {
      const boton = (c) => (c ? `<button type="button" class="boton" data-peso="${c.peso}">${kg(c.peso)}</button>` : "");
      res.innerHTML = `<p class="aviso-chico">${kg(v)} no se puede armar con tus discos. Lo más cercano:</p>
        <div class="botones-fila">${boton(r.abajo)}${boton(r.arriba)}</div>`;
    }
  }
  const posibles = op.discos.length ? pesosPosibles(op) : [];
  $("#discos-posibles").innerHTML = posibles
    .map((p) => `<button type="button" class="chip ${elegido !== null && Math.abs(p - elegido) < 1e-6 ? "activo" : ""}" data-peso="${p}">${decimal(p, 2)}</button>`)
    .join("");
  $("#discos-info").textContent = op.discos.length
    ? `Con ${carga === "dos" ? "las dos mancuernas cargadas igual" : "una sola mancuerna"}, barrita de ${kg(op.barra)} y hasta ${op.maxPorLado} discos por lado.`
    : "";
  $("#discos-usar").classList.toggle("oculto", !alUsar || elegido === null);
}

export function abrirDiscos({ peso = null, cargaInicial = "dos", usar = null } = {}) {
  carga = cargaInicial === "una" ? "una" : "dos";
  alUsar = usar;
  $("#discos-objetivo").value = peso ? decimal(peso, 2) : "";
  pintar();
  $("#dialogo-discos").showModal();
}

export function iniciarDiscos() {
  $("#discos-objetivo").addEventListener("input", pintar);
  $("#discos-carga").addEventListener("click", (e) => {
    const b = e.target.closest("[data-carga]");
    if (!b) return;
    carga = b.dataset.carga;
    pintar();
  });
  $("#dialogo-discos").addEventListener("click", (e) => {
    const b = e.target.closest("[data-peso]");
    if (!b) return;
    $("#discos-objetivo").value = decimal(Number(b.dataset.peso), 2);
    pintar();
  });
  $("#discos-usar").addEventListener("click", () => {
    if (alUsar && elegido !== null) alUsar(elegido);
    $("#dialogo-discos").close();
  });
}
