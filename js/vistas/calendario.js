// Pestaña Calendario: qué días entrenaste, veces por semana, racha y qué día te saltas más.
import { $, estado, escapar, hoyISO, deISO, fechaCorta, MESES_LARGOS, buscarDia, decimal, duracion } from "../nucleo.js";
import { constancia, diasSaltados, lunesDe, sumarDias, resumenSesion, seriesHechas } from "../calculos.js";
import { abrirSesion } from "./entrenar.js";

let mes = hoyISO().slice(0, 7); // "2026-11"
let diaElegido = null;

const validas = () => estado.datos.sesiones.filter((s) => s.ejercicios.some((e) => seriesHechas(e).length));

const lista = (n) => (n.length < 2 ? n.join("") : `${n.slice(0, -1).join(", ")} y ${n.at(-1)}`);

function tile(titulo, valor, detalle) {
  return `<div class="tarjeta-dato"><span class="titulo">${escapar(titulo)}</span><span class="valor">${valor}</span><span class="detalle">${detalle}</span></div>`;
}

function pintarMes(sesiones) {
  const [y, m] = mes.split("-").map(Number);
  const primero = `${mes}-01`;
  const inicio = lunesDe(primero);
  const hoy = hoyISO();
  const porFecha = new Map();
  for (const s of sesiones) {
    if (!porFecha.has(s.fecha)) porFecha.set(s.fecha, []);
    porFecha.get(s.fecha).push(s);
  }
  const celdas = [];
  let f = inicio;
  for (let i = 0; i < 42; i++) {
    const delMes = f.slice(0, 7) === mes;
    if (i > 0 && i % 7 === 0 && f.slice(0, 7) > mes) break; // semana que ya es del mes siguiente
    const ses = porFecha.get(f) || [];
    celdas.push(`<button type="button" class="celda ${delMes ? "" : "fuera"} ${f === hoy ? "hoy" : ""} ${ses.length ? "con" : ""} ${f === diaElegido ? "elegido" : ""}" data-fecha="${f}" ${ses.length ? "" : "tabindex=\"-1\""}>
      <span class="num">${Number(f.slice(8))}</span>
      <span class="puntos">${ses.map((s) => `<i style="background:${buscarDia(s.diaId)?.color || "var(--texto-3)"}" title="${escapar(buscarDia(s.diaId)?.nombre || s.nombreDia || "")}"></i>`).join("")}</span>
    </button>`);
    f = sumarDias(f, 1);
  }
  const elegidas = diaElegido ? porFecha.get(diaElegido) || [] : [];
  return `
    <div class="cal-cabeza">
      <button class="boton boton-icono" data-mes="-1" aria-label="Mes anterior">‹</button>
      <h2>${MESES_LARGOS[m - 1]} ${y}</h2>
      <button class="boton boton-icono" data-mes="1" aria-label="Mes siguiente">›</button>
      <button class="boton" data-mes="hoy">Hoy</button>
    </div>
    <div class="mes">
      ${["L", "M", "M", "J", "V", "S", "D"].map((d) => `<span class="mes-dia">${d}</span>`).join("")}
      ${celdas.join("")}
    </div>
    <div class="leyenda-dias">${estado.datos.dias.map((d) => `<span><i style="background:${d.color}"></i>${escapar(d.nombre)}</span>`).join("")}</div>
    ${diaElegido && elegidas.length ? `<div class="dia-detalle"><h3 class="subtitulo">${escapar(fechaCorta(diaElegido))}</h3>${elegidas.map((s) => {
      const r = resumenSesion(s);
      const dia = buscarDia(s.diaId);
      return `<button class="fila-sesion" data-sesion="${s.id}"><span class="punto-dia" style="background:${dia?.color || "var(--texto-3)"}"></span>
        <span class="fila-sesion-nombre">${escapar(dia?.nombre || s.nombreDia || "Entrenamiento")}</span>
        <span class="fila-sesion-meta">${r.series} series${r.ms ? ` · ${duracion(r.ms)}` : ""}</span><span class="fila-sesion-fecha">Ver ›</span></button>`;
    }).join("")}</div>` : ""}`;
}

export function pintarCalendario() {
  const d = estado.datos;
  const meta = d.ajustes.metaSemanal || 4;
  const sesiones = validas();
  const hoy = hoyISO();
  const c = constancia(sesiones, { meta, hoy, semanas: 8 });
  const sal = diasSaltados(sesiones, d.dias, { hoy, semanas: 8 });
  const maxBarra = Math.max(meta, ...c.semanas.map((w) => w.cuenta));
  const menos = sal.semanas ? Math.min(...sal.dias.map((x) => x.hechas)) : null;
  const masFlojo = sal.semanas >= 2 && sal.dias.length > 1 && sal.dias.some((x) => x.hechas > menos) ? sal.dias.filter((x) => x.hechas === menos) : [];

  const barras = c.semanas.map((w) => {
    const alto = Math.round((w.cuenta / maxBarra) * 90);
    const esta = w.lunes === lunesDe(hoy);
    return `<div class="barra-semana ${w.cuenta >= meta ? "cumple" : ""} ${esta ? "actual" : ""}" title="Semana del ${escapar(fechaCorta(w.lunes))}: ${w.cuenta}">
      <span class="barra-valor">${w.cuenta || ""}</span><span class="barra-relleno mv-llena" style="height:${alto}px"></span>
      <span class="barra-etiqueta">${esta ? "Esta" : `${Number(w.lunes.slice(8))}/${Number(w.lunes.slice(5, 7))}`}</span></div>`;
  }).join("");

  const filasDias = sal.dias.map((x) => `
    <div class="fila-saltados ${masFlojo.some((y) => y.diaId === x.diaId) ? "flojo" : ""}">
      <span class="nombre"><span class="punto-dia" style="background:${x.color}"></span>${escapar(x.nombre)}</span>
      <span class="pista-barra"><span class="mv-llena" style="width:${sal.semanas ? (x.hechas / sal.semanas) * 100 : 0}%;background:${x.color}"></span></span>
      <span class="cuenta">${x.hechas} de ${sal.semanas} sem.</span>
    </div>`).join("");

  $("#vista-calendario").innerHTML = `
    <div class="cabeza"><h1>Calendario</h1></div>
    <div class="resumen">
      ${tile("Esta semana", `${c.estaSemana} / ${meta}`, c.estaSemana >= meta ? "¡meta cumplida!" : `te falta${meta - c.estaSemana === 1 ? "" : "n"} ${meta - c.estaSemana}`)}
      ${tile("Racha", `${c.racha} sem.`, c.racha ? `seguidas con ${meta} o más` : `semanas seguidas con ${meta} o más`)}
      ${tile("Promedio", c.promedio === null ? "—" : `${decimal(c.promedio, 1)} / sem.`, "en las últimas semanas completas")}
      ${tile("Total", `<span data-mv-cuenta="${c.total}">${c.total}</span>`, "entrenamientos registrados")}
    </div>
    <div class="dos-columnas">
      <section class="panel">${pintarMes(sesiones)}</section>
      <div>
        <section class="panel">
          <h2 class="titulo-panel">Veces por semana</h2>
          <div class="barras-semanas" style="--meta:${Math.round(18 + (meta / maxBarra) * 90)}px">${barras}<span class="linea-meta" title="Meta: ${meta}"></span></div>
          <p class="ayuda-chica">La línea punteada es tu meta (${meta} por semana). Cámbiala en Ajustes.</p>
        </section>
        <section class="panel">
          <h2 class="titulo-panel">Qué día te saltas más</h2>
          ${sal.semanas ? filasDias : `<p class="vacio">Cuando entrenes, aquí verás en cuántas semanas hiciste cada día.</p>`}
          ${masFlojo.length ? `<p class="ayuda-chica">El que más te saltas: <b>${escapar(lista(masFlojo.map((x) => x.nombre)))}</b>. ${sal.semanas > 1 ? `Cuenta las últimas ${sal.semanas} semanas.` : ""}</p>` : ""}
        </section>
      </div>
    </div>`;
}

export function iniciarCalendario() {
  $("#vista-calendario").addEventListener("click", (e) => {
    const b = e.target.closest("[data-mes]");
    if (b) {
      if (b.dataset.mes === "hoy") mes = hoyISO().slice(0, 7);
      else {
        const d = deISO(`${mes}-01`);
        d.setMonth(d.getMonth() + Number(b.dataset.mes));
        mes = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      }
      diaElegido = null;
      pintarCalendario();
      return;
    }
    const s = e.target.closest("[data-sesion]");
    if (s) { abrirSesion(s.dataset.sesion); return; }
    const c = e.target.closest(".celda.con");
    if (c) {
      const ses = validas().filter((x) => x.fecha === c.dataset.fecha);
      if (ses.length === 1 && diaElegido === c.dataset.fecha) { abrirSesion(ses[0].id); return; }
      diaElegido = c.dataset.fecha;
      pintarCalendario();
    }
  });
}
