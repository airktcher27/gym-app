// Pestaña Progreso: gráfica por ejercicio, récords personales y 1RM estimado.
import { $, estado, escapar, kg, decimal, fechaCorta, fechaRelativa, hoyISO, preferencia, guardarPreferencia, buscarEjercicio } from "../nucleo.js";
import { records, puntosEjercicio, historialEjercicio, recordsNuevos, e1RM, sumarDias } from "../calculos.js";
import { montarGrafica } from "../componentes/grafica.js";
import { abrirSesion } from "./entrenar.js";

let seleccion = preferencia("progresoEjercicio", null);
let medida = preferencia("progresoMedida", "1rm");

const MEDIDAS = {
  "1rm": { nombre: "1RM est.", formato: (v) => `${decimal(v, 1)} kg` },
  peso: { nombre: "Peso", formato: (v) => `${decimal(v, 2)} kg` },
  reps: { nombre: "Reps", formato: (v) => `${decimal(v, 0)} reps` },
  volumen: { nombre: "Volumen", formato: (v) => `${decimal(v, 0)} kg` },
};

// Ejercicios de la rutina y, aparte, los que ya no están pero tienen historial.
function catalogo() {
  const d = estado.datos;
  const enRutina = new Set();
  const grupos = d.dias.map((dia) => {
    dia.ejercicios.forEach((e) => enRutina.add(e.id));
    return { nombre: dia.nombre, ejercicios: dia.ejercicios.map((e) => ({ id: e.id, nombre: e.nombre, ej: e })) };
  });
  const viejos = new Map();
  for (const s of d.sesiones) for (const e of s.ejercicios || []) {
    if (!enRutina.has(e.ejercicioId) && !viejos.has(e.ejercicioId)) viejos.set(e.ejercicioId, { id: e.ejercicioId, nombre: e.nombre, ej: { id: e.ejercicioId, nombre: e.nombre, carga: "dos" } });
  }
  if (viejos.size) grupos.push({ nombre: "Ya no están en la rutina", ejercicios: [...viejos.values()] });
  return grupos;
}

function tile(titulo, valor, detalle) {
  return `<div class="tarjeta-dato"><span class="titulo">${escapar(titulo)}</span><span class="valor">${valor}</span><span class="detalle">${detalle}</span></div>`;
}

const cuando = (f) => (f ? escapar(fechaRelativa(f)) : "en el Excel");

export function pintarProgreso() {
  const d = estado.datos;
  const grupos = catalogo();
  const todos = grupos.flatMap((g) => g.ejercicios);
  const v = $("#vista-progreso");
  if (!todos.length) {
    v.innerHTML = `<div class="cabeza"><h1>Progreso</h1></div><p class="vacio">Agrega ejercicios a tu rutina para ver su progreso.</p>`;
    return;
  }
  if (!todos.some((x) => x.id === seleccion)) {
    // Por defecto, el ejercicio que más has hecho.
    const conteo = todos.map((x) => ({ x, n: historialEjercicio(d.sesiones, x.id).length }));
    seleccion = conteo.sort((a, b) => b.n - a.n)[0].x.id;
  }
  const actual = todos.find((x) => x.id === seleccion);
  const ej = buscarEjercicio(seleccion)?.ejercicio || actual.ej;
  const corporal = ej.carga === "corporal" || ej.alFallo;
  const h = historialEjercicio(d.sesiones, seleccion);
  const conPeso = h.some((en) => en.series.some((s) => s.peso > 0));
  const disponibles = conPeso || !corporal ? ["1rm", "peso", "reps", "volumen"] : ["reps"];
  const m = disponibles.includes(medida) ? medida : disponibles[0];
  const r = records(d.sesiones, ej);

  // Récords del último mes en todos los ejercicios.
  const desde = sumarDias(hoyISO(), -30);
  const recientes = d.sesiones
    .filter((s) => s.fin && s.fecha >= desde)
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .flatMap((s) => recordsNuevos(s, d.sesiones, (id) => buscarEjercicio(id)?.ejercicio || null).map((n) => ({ ...n, fecha: s.fecha })));

  const opciones = grupos.map((g) => `<optgroup label="${escapar(g.nombre)}">${g.ejercicios.map((x) => `<option value="${escapar(x.id)}" ${x.id === seleccion ? "selected" : ""}>${escapar(x.nombre)}</option>`).join("")}</optgroup>`).join("");

  const tiles = corporal && !conPeso
    ? [
        tile("Más reps en una serie", r.maxReps ? `${r.maxReps.valor}` : "—", r.maxReps ? cuando(r.maxReps.fecha) : "sin datos"),
        tile("Entrenamientos", `${h.length}`, h.length ? `último ${cuando(h.at(-1).fecha)}` : "aún no"),
      ]
    : [
        tile("Peso máximo", r.maxPeso ? kg(r.maxPeso.valor) : "—", r.maxPeso ? `× ${r.maxPeso.reps} · ${cuando(r.maxPeso.fecha)}` : "sin datos"),
        tile("1RM estimado", r.mejor1RM ? kg(r.mejor1RM.valor) : "—", r.mejor1RM ? `${decimal(r.mejor1RM.peso, 2)} kg × ${r.mejor1RM.reps} · ${cuando(r.mejor1RM.fecha)}` : "sin datos"),
        tile("Más reps", r.maxReps ? `${r.maxReps.valor}` : "—", r.maxReps ? `${r.maxReps.peso ? `con ${kg(r.maxReps.peso)} · ` : ""}${cuando(r.maxReps.fecha)}` : "sin datos"),
        tile("Mejor volumen", r.mejorVolumen ? `${decimal(r.mejorVolumen.valor, 0)} kg` : "—", r.mejorVolumen ? cuando(r.mejorVolumen.fecha) : "sin datos"),
      ];

  const historial = [...h].reverse().map((en) => {
    const mejor = Math.max(0, ...en.series.map((s) => e1RM(s.peso, s.reps) || 0));
    const series = en.series.map((s) => `${s.peso ? `${decimal(s.peso, 2)}×` : ""}${s.reps}${s.rir !== null && s.rir !== undefined ? `<small> RIR ${s.rir === 4 ? "4+" : s.rir}</small>` : ""}`).join(" · ");
    return `<button class="fila-historial mv-aparece" data-sesion="${en.sesionId}">
      <span class="fila-historial-fecha">${escapar(fechaCorta(en.fecha))}</span>
      <span class="fila-historial-series">${series}</span>
      ${mejor ? `<span class="fila-historial-1rm">${decimal(mejor, 1)}</span>` : ""}
    </button>`;
  }).join("");
  const base = ej.base?.reps?.length
    ? `<div class="fila-historial base"><span class="fila-historial-fecha">Excel</span><span class="fila-historial-series">${ej.base.reps.map((x) => `${ej.base.peso ? `${decimal(ej.base.peso, 2)}×` : ""}${x}`).join(" · ")}</span><span class="fila-historial-1rm">punto de partida</span></div>`
    : "";

  v.innerHTML = `
    <div class="cabeza"><h1>Progreso</h1></div>
    ${recientes.length ? `<div class="records-recientes"><span class="etiqueta">Récords del último mes</span>${recientes.slice(0, 8).map((n) => `<button class="chip" data-ver-ej="${escapar(n.ejercicioId)}">🏆 ${escapar(n.nombre)} · ${n.tipo === "reps" ? `${n.valor} reps` : `${n.tipo === "1rm" ? "1RM " : ""}${kg(n.valor)}`}</button>`).join("")}</div>` : ""}
    <div class="controles-progreso">
      <select id="prog-ejercicio" class="selector" aria-label="Ejercicio">${opciones}</select>
      <div class="segmentado" id="prog-medida">${disponibles.map((k) => `<button type="button" data-medida="${k}" aria-pressed="${k === m}">${MEDIDAS[k].nombre}</button>`).join("")}</div>
    </div>
    <div class="resumen">${tiles.join("")}</div>
    <figure class="grafica" id="prog-grafica"></figure>
    <p class="ayuda-chica">El 1RM estimado (fórmula de Epley) es cuánto podrías levantar una vez con una mancuerna, calculado desde tus series. Sirve para comparar días con distinto peso y reps. Peso y volumen son por mancuerna.</p>
    <h2 class="titulo-seccion">Historial <span class="contador">${h.length} entrenamiento${h.length === 1 ? "" : "s"}</span></h2>
    <div class="lista-historial">${historial}${base}${!historial && !base ? `<p class="vacio">Todavía no lo has hecho.</p>` : ""}</div>`;

  montarGrafica($("#prog-grafica"), puntosEjercicio(d.sesiones, seleccion, m), { formato: MEDIDAS[m].formato, etiqueta: `${actual.nombre}: ${MEDIDAS[m].nombre}` });
}

export function iniciarProgreso() {
  const v = $("#vista-progreso");
  v.addEventListener("change", (e) => {
    if (e.target.id !== "prog-ejercicio") return;
    seleccion = e.target.value;
    guardarPreferencia("progresoEjercicio", seleccion);
    pintarProgreso();
  });
  v.addEventListener("click", (e) => {
    const b = e.target.closest("[data-medida]");
    if (b) { medida = b.dataset.medida; guardarPreferencia("progresoMedida", medida); pintarProgreso(); return; }
    const c = e.target.closest("[data-ver-ej]");
    if (c) { seleccion = c.dataset.verEj; guardarPreferencia("progresoEjercicio", seleccion); pintarProgreso(); window.scrollTo(0, 0); return; }
    const s = e.target.closest("[data-sesion]");
    if (s) abrirSesion(s.dataset.sesion);
  });
}
