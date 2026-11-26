// Gráfica de línea en SVG (sin librerías). Eje X por fecha real, toque o pase el mouse para ver cada punto.
import { escapar, fechaCorta, deISO } from "../nucleo.js";

let ANCHO = 640;
let ALTO = 220;
const M = { izq: 44, der: 14, arr: 14, aba: 28 };

function pasoBonito(rango, partes = 4) {
  const bruto = rango / partes || 1;
  const pot = 10 ** Math.floor(Math.log10(bruto));
  const n = bruto / pot;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * pot;
}

// puntos: [{ fecha, valor }]. opciones: { suave: [{fecha, valor}], formato, etiquetaSuave, etiqueta }
export function montarGrafica(caja, puntos, { suave = null, formato = (v) => String(v), etiqueta = "", etiquetaSuave = "" } = {}) {
  if (!puntos.length) {
    caja.innerHTML = `<div class="grafica-vacia">Todavía no hay datos para graficar.</div>`;
    return;
  }
  // El dibujo usa el ancho real de la caja: así el texto de los ejes no se encoge en el celular.
  ANCHO = Math.max(300, Math.round((caja.clientWidth || 664) - 24));
  ALTO = ANCHO < 520 ? 190 : 220;
  const todos = [...puntos, ...(suave || [])];
  const t = (p) => deISO(p.fecha).getTime();
  let t0 = Math.min(...todos.map(t));
  let t1 = Math.max(...todos.map(t));
  if (t0 === t1) { t0 -= 3 * 864e5; t1 += 3 * 864e5; }
  let v0 = Math.min(...todos.map((p) => p.valor));
  let v1 = Math.max(...todos.map((p) => p.valor));
  if (v0 === v1) { v0 -= 1; v1 += 1; }
  const paso = pasoBonito(v1 - v0);
  v0 = Math.floor(v0 / paso) * paso;
  v1 = Math.ceil(v1 / paso) * paso;

  const x = (p) => M.izq + ((t(p) - t0) / (t1 - t0)) * (ANCHO - M.izq - M.der);
  const y = (v) => M.arr + (1 - (v - v0) / (v1 - v0)) * (ALTO - M.arr - M.aba);

  const grilla = [];
  for (let v = v0; v <= v1 + paso / 2; v += paso) {
    grilla.push(`<line class="g-grilla" x1="${M.izq}" x2="${ANCHO - M.der}" y1="${y(v)}" y2="${y(v)}"/>
      <text class="g-eje" x="${M.izq - 6}" y="${y(v) + 4}" text-anchor="end">${escapar(formato(Math.round(v * 100) / 100))}</text>`);
  }
  const fechasEje = [...new Set([puntos[0].fecha, puntos[Math.floor((puntos.length - 1) / 2)].fecha, puntos[puntos.length - 1].fecha])];
  const ejeX = fechasEje.map((f, i) => {
    const anchor = fechasEje.length > 1 && i === 0 ? "start" : i === fechasEje.length - 1 && fechasEje.length > 1 ? "end" : "middle";
    return `<text class="g-eje" x="${x({ fecha: f })}" y="${ALTO - 8}" text-anchor="${anchor}">${escapar(fechaCorta(f))}</text>`;
  });
  const camino = (lista) => lista.map((p, i) => `${i ? "L" : "M"}${x(p).toFixed(1)},${y(p.valor).toFixed(1)}`).join(" ");
  const linea2 = suave?.length > 1 ? `<path class="g-linea-suave" d="${camino(suave)}"/>` : "";
  const linea = puntos.length > 1 ? `<path class="g-linea" d="${camino(puntos)}"/>` : "";
  const marcas = puntos.map((p, i) => `<circle class="g-punto" data-i="${i}" cx="${x(p)}" cy="${y(p.valor)}" r="${puntos.length > 40 ? 2.5 : 4}"/>`).join("");

  caja.innerHTML = `
    ${etiquetaSuave ? `<div class="g-leyenda"><span><i class="l-punto"></i>${escapar(etiqueta)}</span><span><i class="l-suave"></i>${escapar(etiquetaSuave)}</span></div>` : ""}
    <div class="g-contenedor">
      <svg viewBox="0 0 ${ANCHO} ${ALTO}" role="img" aria-label="${escapar(etiqueta)}">${grilla.join("")}${ejeX.join("")}${linea2}${linea}${marcas}
        <line class="g-guia oculto" y1="${M.arr}" y2="${ALTO - M.aba}"/></svg>
      <div class="g-tooltip oculto"></div>
    </div>`;

  const svg = caja.querySelector("svg");
  const tip = caja.querySelector(".g-tooltip");
  const guia = caja.querySelector(".g-guia");
  const mostrar = (ev) => {
    const r = svg.getBoundingClientRect();
    const px = ((ev.clientX - r.left) / r.width) * ANCHO;
    let mejor = 0;
    puntos.forEach((p, i) => { if (Math.abs(x(p) - px) < Math.abs(x(puntos[mejor]) - px)) mejor = i; });
    const p = puntos[mejor];
    const s = suave?.find((q) => q.fecha === p.fecha);
    tip.innerHTML = `<span class="sutil">${escapar(fechaCorta(p.fecha))}</span><b>${escapar(formato(p.valor))}</b>${s ? `<span class="sutil">${escapar(etiquetaSuave)}: ${escapar(formato(s.valor))}</span>` : ""}`;
    tip.classList.remove("oculto");
    const izq = (x(p) / ANCHO) * r.width;
    tip.style.left = `${Math.min(Math.max(izq - tip.offsetWidth / 2, 0), r.width - tip.offsetWidth)}px`;
    guia.setAttribute("x1", x(p));
    guia.setAttribute("x2", x(p));
    guia.classList.remove("oculto");
    svg.querySelectorAll(".g-punto").forEach((c) => c.classList.toggle("activo", Number(c.dataset.i) === mejor));
  };
  const ocultar = () => { tip.classList.add("oculto"); guia.classList.add("oculto"); };
  svg.addEventListener("pointermove", mostrar);
  svg.addEventListener("pointerdown", mostrar);
  svg.addEventListener("pointerleave", ocultar);
}
