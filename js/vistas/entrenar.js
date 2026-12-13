// Pestaña Entrenar: elegir el día, registrar en vivo y editar entrenamientos pasados.
import {
  $, $$, estado, guardar, pintar, toast, escapar, nuevoId, numero, kg, decimal, hoyISO, fechaCorta, fechaRelativa,
  duracion, reloj, buscarDia, buscarEjercicio, buscarSesion, sesionEnCurso, sesionesOrdenadas, antesDeCambio,
  preferencia, guardarPreferencia, CARGAS,
} from "../nucleo.js";
import { ultimaVez, sugerencia, resumenSesion, recordsNuevos, seriesHechas } from "../calculos.js";
import { iniciarDescanso, detener, prepararAudio } from "../componentes/temporizador.js";
import { abrirDiscos, opcionesDiscos } from "../componentes/discos.js";
import { abrirRutina } from "./rutina.js";

let abierta = preferencia("sesionAbierta", null);
let reloj30 = null;
let bloqueo = null; // Wake Lock: pantalla encendida mientras entrenas

const caja = () => $("#vista-entrenar");

// ---------- datos de un ejercicio ----------
// Lo que dice la rutina sobre el ejercicio, o algo razonable si ya no está en la rutina.
function config(ejSesion) {
  return buscarEjercicio(ejSesion.ejercicioId)?.ejercicio || {
    id: ejSesion.ejercicioId, nombre: ejSesion.nombre, series: ejSesion.series.length, repMin: null, repMax: null,
    descanso: 90, carga: "dos", alFallo: false, superserie: false, opcional: false, porLado: false, nota: "",
  };
}

function seriesIniciales(e, sesiones, excluir = null) {
  const u = ultimaVez(sesiones, e, { excluir });
  const sg = sugerencia(e, u, opcionesDiscos());
  // Se arranca con el peso que de verdad usaste la vez pasada (p. ej. 4,25), sin redondearlo a los discos.
  // Si toca subir, la pista lo sugiere con un botón «Usar X kg» y tú decides.
  const peso = e.carga === "corporal" ? (u?.peso > 0 ? u.peso : null) : (u?.peso > 0 ? u.peso : sg.peso ?? e.pesoInicial ?? null);
  return Array.from({ length: Math.max(1, e.series || 1) }, () => ({ peso, reps: null, rir: null, hecha: false }));
}

function rango(e) {
  if (e.alFallo || !e.repMax) return "al fallo";
  return e.repMin && e.repMin !== e.repMax ? `${e.repMin}–${e.repMax}` : `${e.repMax}`;
}

function textoSeries(series) {
  // "12,5 kg × 10, 9, 8" agrupando las series seguidas con el mismo peso.
  const grupos = [];
  for (const s of series) {
    const g = grupos[grupos.length - 1];
    if (g && g.peso === (s.peso || 0)) g.reps.push(s.reps);
    else grupos.push({ peso: s.peso || 0, reps: [s.reps] });
  }
  return grupos.map((g) => `${g.peso ? `${kg(g.peso)} × ` : ""}${g.reps.join(", ")}`).join(" · ");
}

// ---------- sesiones ----------
function crearSesion(dia) {
  const d = estado.datos;
  const s = {
    id: nuevoId(),
    diaId: dia.id,
    nombreDia: dia.nombre,
    fecha: hoyISO(),
    inicio: new Date().toISOString(),
    fin: null,
    nota: "",
    ejercicios: dia.ejercicios.map((e) => ({ ejercicioId: e.id, nombre: e.nombre, series: seriesIniciales(e, d.sesiones) })),
  };
  d.sesiones.push(s);
  guardar();
  return s;
}

export function abrirSesion(id) {
  abierta = id;
  guardarPreferencia("sesionAbierta", id);
  if (location.hash !== "#entrenar") location.hash = "#entrenar";
  pintar();
  window.scrollTo(0, 0);
}

function cerrarSesion() {
  abierta = null;
  guardarPreferencia("sesionAbierta", null);
  pintar();
  window.scrollTo(0, 0);
}

const DIA_LIBRE = { id: null, nombre: "Libre", color: "var(--texto-3)", ejercicios: [] };

function empezar(diaId) {
  prepararAudio();
  const dia = diaId === "libre" ? DIA_LIBRE : buscarDia(diaId);
  if (!dia) return;
  const enCurso = sesionEnCurso();
  if (enCurso) {
    const nombre = buscarDia(enCurso.diaId)?.nombre || enCurso.nombreDia || "otro día";
    if (!confirm(`Tienes un entrenamiento de ${nombre} sin terminar. ¿Terminarlo y empezar ${diaId === "libre" ? "uno libre" : dia.nombre}?`)) return;
    terminarSilencioso(enCurso);
  }
  const s = crearSesion(dia);
  abrirSesion(s.id);
  if (diaId === "libre") abrirAgregar(s);
}

function terminarSilencioso(s) {
  if (!s.ejercicios.some((e) => seriesHechas(e).length)) {
    estado.datos.sesiones = estado.datos.sesiones.filter((x) => x.id !== s.id);
  } else s.fin = new Date().toISOString();
  guardar();
}

// ---------- pantalla encendida ----------
async function pedirPantalla() {
  if (bloqueo || !("wakeLock" in navigator) || document.hidden) return;
  try {
    bloqueo = await navigator.wakeLock.request("screen");
    bloqueo.addEventListener("release", () => { bloqueo = null; });
  } catch { bloqueo = null; }
}
function soltarPantalla() {
  try { bloqueo?.release(); } catch {}
  bloqueo = null;
}

// ---------- pintar ----------
export function pintarEntrenar() {
  clearInterval(reloj30);
  const s = abierta ? buscarSesion(abierta) : null;
  if (abierta && !s) { abierta = null; guardarPreferencia("sesionAbierta", null); }
  if (s) {
    pintarSesion(s);
    if (!s.fin) {
      pedirPantalla();
      reloj30 = setInterval(() => {
        const el = $("#sesion-duracion");
        if (el) el.textContent = duracion(Date.now() - new Date(s.inicio));
      }, 30000);
    } else soltarPantalla();
  } else {
    soltarPantalla();
    pintarInicio();
  }
}

// ---------- resumen de arriba: la semana y cuatro cifras ----------
const DECORADO = `<svg class="decorado" viewBox="0 0 220 150" aria-hidden="true">
  <g class="deco-sereno" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round">
    <path d="M40 150C80 105 125 70 205 22"/><path d="M98 98c-22-6-36-24-35-50 25 4 39 22 35 50z"/><path d="M132 72c-3-22 7-43 32-50 4 25-9 43-32 50z"/><path d="M126 106c18-14 43-14 58 4-18 14-43 14-58-4z"/>
  </g>
  <g class="deco-daylight"><circle cx="160" cy="46" r="24"/><path d="M40 150l56-58 36 30 42-50 66 78z"/><path d="M96 150l64-50 34 22 46-26v54z"/></g>
  <g class="deco-panel">${Array.from({ length: 21 }, (_, i) => `<circle cx="${70 + (i % 7) * 22}" cy="${22 + Math.floor(i / 7) * 20}" r="3"/>`).join("")}</g>
</svg>`;
const LETRAS = ["L", "M", "M", "J", "V", "S", "D"];
const sumarDias = (iso, n) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return hoyISO(d); };
const enteroCO = (n) => Math.round(n || 0).toLocaleString("es-CO");

function htmlResumen(sugeridoId) {
  const d = estado.datos;
  const a = d.ajustes;
  const hoy = hoyISO();
  const meta = Number(a.metaSemanal) || 4;
  const fechas = new Set(d.sesiones.filter((s) => s.fin && s.fecha && s.ejercicios.some((e) => seriesHechas(e).length)).map((s) => s.fecha));
  const lunes = sumarDias(hoy, -((new Date(`${hoy}T12:00:00`).getDay() + 6) % 7));
  const semana = LETRAS.map((letra, i) => { const f = sumarDias(lunes, i); return { letra, hecho: fechas.has(f), hoy: f === hoy }; });
  const hechos = semana.filter((x) => x.hecho).length;
  let racha = hechos >= meta ? 1 : 0;
  for (let w = 1; w < 104; w++) {
    let n = 0;
    for (let i = 0; i < 7; i++) if (fechas.has(sumarDias(lunes, -7 * w + i))) n++;
    if (n >= meta) racha++; else break;
  }
  const sugerido = sugeridoId ? buscarDia(sugeridoId) : null;
  const titulo = fechas.has(hoy) ? "Ya entrenaste hoy." : hechos >= meta ? "Meta de la semana cumplida." : sugerido ? `Te toca: ${sugerido.nombre}` : "¿Entrenas hoy?";
  const puntos = semana.map((x) => `<span class="dia-semana ${x.hecho ? "hecho" : ""} ${x.hoy ? "es-hoy" : ""}" title="${x.hecho ? "Entrenaste" : ""}">${x.letra}</span>`).join("");

  const comidasHoy = d.comidas.filter((c) => c.fecha === hoy);
  const kcal = comidasHoy.reduce((t, c) => t + (Number(c.kcal) || 0), 0);
  const prot = comidasHoy.reduce((t, c) => t + (Number(c.proteina) || 0), 0);
  const pesos = d.cuerpo.filter((m) => m.peso > 0 && m.fecha).sort((x, y) => x.fecha.localeCompare(y.fecha));
  const peso = pesos[pesos.length - 1];
  const barra = (pct, clase = "") => `<span class="barra-mini"><span class="relleno-mini mv-llena ${clase}" style="width:${Math.min(1, Math.max(0, pct)) * 100}%"></span></span>`;
  // Cifra que cuenta desde 0 al llegar a ella (efecto 7). El valor final ya va escrito.
  const cuenta = (n, texto, sufijo = "") => `<span data-mv-cuenta="${Math.round(n)}"${sufijo ? ` data-mv-sufijo="${sufijo}"` : ""}>${texto}</span>`;
  const mini = (etiqueta, cifra, detalle, extra = "") => `<div class="mini-dato"><span class="mini-etiqueta">${etiqueta}</span><span class="mini-cifra">${cifra}</span>${extra}<span class="mini-detalle">${detalle}</span></div>`;

  return `<div class="resumen-entreno">
    <div class="tarjeta-destacada">${DECORADO}
      <span class="destacada-texto">
        <span class="etiqueta-destacada">Esta semana</span>
        <span class="destacada-titulo">${escapar(titulo)}</span>
        <span class="semana-puntos">${puntos}</span>
      </span>
      <span class="destacada-cifra">${cuenta(hechos, hechos)}<small>de ${meta}</small></span>
    </div>
    <div class="mini-datos">
      ${mini("Calorías hoy", cuenta(kcal, enteroCO(kcal)), a.metaKcal ? `de ${enteroCO(a.metaKcal)} kcal` : "kcal", a.metaKcal ? barra(kcal / a.metaKcal, kcal > a.metaKcal * 1.05 ? "mal" : "") : "")}
      ${mini("Proteína hoy", cuenta(prot, `${enteroCO(prot)} g`, " g"), a.metaProteina ? `de ${enteroCO(a.metaProteina)} g` : "gramos", a.metaProteina ? barra(prot / a.metaProteina, prot >= a.metaProteina ? "bien" : "") : "")}
      ${mini("Racha", cuenta(racha, racha), `semana${racha === 1 ? "" : "s"} seguidas`)}
      ${mini("Peso", peso ? `${decimal(peso.peso, 1)} kg` : "—", peso ? escapar(fechaRelativa(peso.fecha)) : "sin registrar")}
    </div>
  </div>`;
}

function pintarInicio() {
  const d = estado.datos;
  const ordenadas = sesionesOrdenadas();
  const enCurso = sesionEnCurso();
  const ultimaDe = (diaId) => ordenadas.find((s) => s.diaId === diaId && s.ejercicios.some((e) => seriesHechas(e).length));
  const totalSeries = (dia) => dia.ejercicios.reduce((a, e) => a + (e.opcional ? 0 : e.series || 0), 0);

  // Solo una pista, no un orden: el día que hace más tiempo no haces (o que nunca has hecho).
  const conUltima = d.dias.map((dia) => ({ dia, u: ultimaDe(dia.id) }));
  const algunaVez = conUltima.some((x) => x.u);
  const masTiempo = algunaVez && d.dias.length > 1
    ? conUltima.reduce((a, b) => ((b.u?.fecha || "") < (a.u?.fecha || "") ? b : a)).dia.id
    : null;

  const avisoCurso = enCurso
    ? `<div class="aviso"><p><b>Tienes un entrenamiento de ${escapar(buscarDia(enCurso.diaId)?.nombre || enCurso.nombreDia)} sin terminar</b> (empezó ${fechaRelativa(enCurso.fecha)} a las ${new Date(enCurso.inicio).toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit" })}).</p>
        <button class="boton primario" data-acc="abrir" data-id="${enCurso.id}">Continuar</button></div>`
    : "";

  const tarjetas = conUltima.map(({ dia, u }) => `
    <button class="tarjeta-dia mv-vivo" data-acc="empezar" data-dia="${dia.id}" style="--color:${dia.color}">
      <span class="tarjeta-dia-nombre">${escapar(dia.nombre)}${dia.id === masTiempo ? `<span class="etiqueta-ej">Hace más tiempo</span>` : ""}</span>
      <span class="tarjeta-dia-meta">${dia.ejercicios.length} ejercicios · ${totalSeries(dia)} series</span>
      <span class="tarjeta-dia-ultima">${u ? `Última: ${fechaRelativa(u.fecha)}` : "Nunca"}</span>
      <span class="tarjeta-dia-ir">Empezar ›</span>
    </button>`).join("");

  const recientes = ordenadas.filter((s) => s.fin).slice(0, 6).map((s) => {
    const dia = buscarDia(s.diaId);
    const r = resumenSesion(s);
    return `<button class="fila-sesion" data-acc="abrir" data-id="${s.id}">
      <span class="punto-dia" style="background:${dia?.color || "var(--texto-3)"}"></span>
      <span class="fila-sesion-nombre">${escapar(dia?.nombre || s.nombreDia || "Entrenamiento")}</span>
      <span class="fila-sesion-meta">${r.series} series${r.ms ? ` · ${duracion(r.ms)}` : ""}</span>
      <span class="fila-sesion-fecha">${escapar(fechaRelativa(s.fecha))}</span>
    </button>`;
  }).join("");

  caja().innerHTML = `
    ${avisoCurso}
    <div class="cabeza"><h1>Entrenar</h1><div class="espaciador"></div>
      <button class="boton" data-acc="discos">Discos</button>
      <button class="boton" data-acc="rutina">Editar rutina</button></div>
    ${htmlResumen(masTiempo)}
    <h2 class="titulo-seccion">¿Qué entrenas hoy?</h2>
    <div class="dias">${tarjetas}
      <button class="tarjeta-dia libre mv-vivo" data-acc="empezar" data-dia="libre">
        <span class="tarjeta-dia-nombre">Libre</span>
        <span class="tarjeta-dia-meta">Eliges los ejercicios de cualquier día</span>
        <span class="tarjeta-dia-ir">Empezar ›</span>
      </button>
    </div>
    ${recientes ? `<h2 class="titulo-seccion">Recientes</h2><div class="lista-sesiones">${recientes}</div>` : ""}`;
}

function pintarSesion(s) {
  const dia = buscarDia(s.diaId);
  const pasada = !!s.fin;
  const sesiones = estado.datos.sesiones;
  const r = resumenSesion(s);

  const tarjetas = s.ejercicios.map((ej, i) => {
    const e = config(ej);
    const anteriorSuper = i > 0 && config(s.ejercicios[i - 1]).superserie;
    const u = ultimaVez(sesiones, e, { excluir: s.id });
    const sg = sugerencia(e, u, opcionesDiscos());
    const completo = ej.series.length > 0 && ej.series.every((x) => x.hecha);
    const etiquetas = [
      e.superserie && i < s.ejercicios.length - 1 ? `<span class="etiqueta-ej super">Superserie ↓</span>` : "",
      anteriorSuper ? `<span class="etiqueta-ej super">↑ Superserie</span>` : "",
      e.opcional ? `<span class="etiqueta-ej">Opcional</span>` : "",
    ].join("");
    const ultimaTxt = u
      ? `${u.origen === "sesion" ? `La vez pasada (${escapar(fechaRelativa(u.fecha))})` : "Último registro del Excel"}: <b>${escapar(textoSeries(u.series))}</b>`
      : "Primera vez";
    const pendientes = ej.series.filter((x) => !x.hecha);
    const puedeUsar = sg.tipo === "subir" && sg.peso > 0 && e.carga !== "corporal" && pendientes.some((x) => Math.abs((x.peso || 0) - sg.peso) > 1e-6);
    const pista = pasada ? "" : `<div class="pista pista-${sg.tipo}">${sg.tipo === "subir" ? "↑ " : ""}${escapar(sg.texto)}${puedeUsar
      ? ` <button type="button" class="boton boton-chico usar-sugerido" data-acc="usar-sugerido" data-peso="${sg.peso}">Usar ${escapar(kg(sg.peso))}</button>` : ""}</div>`;
    const corporal = e.carga === "corporal";
    const filas = ej.series.map((x, j) => {
      const antes = u?.series[j] ?? u?.series[u.series.length - 1];
      const mismoPeso = antes && (corporal || Math.abs((antes.peso || 0) - (x.peso || 0)) < 1e-6);
      const ph = mismoPeso ? antes.reps : (e.repMin || e.repMax || "");
      return `<div class="serie ${x.hecha ? "hecha" : ""}" data-s="${j}">
        <span class="serie-num">${j + 1}</span>
        <input class="campo-celda" data-campo="peso" inputmode="decimal" autocomplete="off" aria-label="Peso serie ${j + 1}"
          value="${x.peso !== null && x.peso !== undefined && !(corporal && !x.peso) ? decimal(x.peso, 2) : ""}" placeholder="${corporal ? "—" : "kg"}">
        <input class="campo-celda" data-campo="reps" inputmode="numeric" autocomplete="off" aria-label="Repeticiones serie ${j + 1}"
          value="${x.reps ?? ""}" placeholder="${escapar(ph)}">
        <select class="campo-celda" data-campo="rir" aria-label="Repeticiones en reserva serie ${j + 1}">
          <option value="">—</option>${[0, 1, 2, 3, 4].map((v) => `<option value="${v}" ${x.rir === v ? "selected" : ""}>${v === 4 ? "4+" : v}</option>`).join("")}
        </select>
        <button type="button" class="check" data-acc="check" aria-label="${x.hecha ? "Desmarcar" : "Marcar"} serie ${j + 1}" aria-pressed="${x.hecha}"><svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
      </div>`;
    }).join("");
    return `<article class="ej-tarjeta ${completo ? "completo" : ""} ${e.superserie && i < s.ejercicios.length - 1 ? "con-super" : ""} ${anteriorSuper ? "de-super" : ""}" data-ej="${i}">
      <div class="ej-cabeza">
        <h3>${escapar(ej.nombre || e.nombre)}</h3>${etiquetas}
        <div class="espaciador"></div>
        <button type="button" class="boton boton-icono fantasma" data-acc="quitar-ej" title="Quitar de este entrenamiento" aria-label="Quitar ejercicio">×</button>
      </div>
      <p class="ej-meta">${e.series} × ${rango(e)}${e.porLado ? " por lado" : ""} · descanso ${reloj(e.descanso || 90)} · ${escapar(CARGAS[e.carga] || "")}</p>
      <p class="ej-ultima">${ultimaTxt}</p>
      ${pista}
      ${e.nota ? `<details class="ej-nota"><summary>Cómo hacerlo</summary><p>${escapar(e.nota)}</p></details>` : ""}
      <div class="series">
        <div class="serie serie-cabeza"><span>#</span><span>${corporal ? "Lastre" : "kg"}</span><span>Reps</span><span title="Repeticiones que te quedaron en reserva">RIR</span><span></span></div>
        ${filas}
      </div>
      <div class="ej-pie">
        <button type="button" class="boton" data-acc="serie-mas">+ Serie</button>
        ${ej.series.length > 1 ? `<button type="button" class="boton" data-acc="serie-menos">− Serie</button>` : ""}
        <div class="espaciador"></div>
        ${corporal ? "" : `<button type="button" class="boton" data-acc="discos-ej">Discos</button>`}
      </div>
    </article>`;
  }).join("");

  caja().innerHTML = `
    <div class="sesion-cabeza" style="--color:${dia?.color || "var(--acento)"}">
      <button class="boton boton-icono" data-acc="volver" aria-label="Volver">‹</button>
      <div class="sesion-titulo">
        <h1><span class="punto-dia"></span>${escapar(dia?.nombre || s.nombreDia || "Entrenamiento")}</h1>
        <p>${pasada ? `Entrenamiento del ${escapar(fechaCorta(s.fecha))}` : `En curso · <span id="sesion-duracion">${duracion(Date.now() - new Date(s.inicio))}</span>`} · ${r.series} serie${r.series === 1 ? "" : "s"} hecha${r.series === 1 ? "" : "s"}</p>
      </div>
      <div class="espaciador"></div>
      <label class="fecha-sesion"><span class="oculto-visual">Fecha</span><input type="date" id="sesion-fecha" value="${s.fecha}" max="${hoyISO()}"></label>
    </div>
    <p class="ayuda-chica guia-rir">RIR: cuántas repeticiones más podías hacer. Apunta a 1–2. Toca ✓ al terminar cada serie: si dejas las reps vacías, se usan las de la vez pasada.</p>
    ${tarjetas || `<p class="vacio">Este entrenamiento no tiene ejercicios.</p>`}
    <label class="campo nota-sesion"><span>Nota del entrenamiento</span><textarea id="sesion-nota" rows="2" maxlength="600" placeholder="Cómo te sentiste, molestias, cambios…">${escapar(s.nota || "")}</textarea></label>
    <div class="sesion-pie">
      <button class="boton" data-acc="agregar">+ Ejercicio</button>
      <button class="boton peligro" data-acc="${pasada ? "borrar" : "descartar"}">${pasada ? "Borrar" : "Descartar"}</button>
      <div class="espaciador"></div>
      <button class="boton primario grande" data-acc="${pasada ? "volver" : "terminar"}">${pasada ? "Listo" : "Terminar entrenamiento"}</button>
    </div>`;
}

// ---------- acciones ----------
let esperaGuardar = null;
function guardarPronto() {
  clearTimeout(esperaGuardar);
  esperaGuardar = setTimeout(() => guardar(), 500);
}
function guardarYa() {
  clearTimeout(esperaGuardar);
  guardar();
}

function siguienteSerie(s, i) {
  // Orden real: en superserie se alterna A1 → B1 → A2 → B2.
  const pendiente = (k) => s.ejercicios[k]?.series.findIndex((x) => !x.hecha) ?? -1;
  const e = config(s.ejercicios[i]);
  const anteriorSuper = i > 0 && config(s.ejercicios[i - 1]).superserie;
  const candidatos = [];
  if (e.superserie && i + 1 < s.ejercicios.length) candidatos.push(i + 1, i);
  else if (anteriorSuper) candidatos.push(i - 1, i);
  else candidatos.push(i);
  for (let k = 0; k < s.ejercicios.length; k++) if (!candidatos.includes(k)) candidatos.push(k);
  for (const k of candidatos) {
    const j = pendiente(k);
    if (j >= 0) return { k, j, sinDescanso: e.superserie && k === i + 1 };
  }
  return null;
}

function marcar(s, i, j) {
  const ej = s.ejercicios[i];
  const x = ej.series[j];
  const fila = $(`.ej-tarjeta[data-ej="${i}"] .serie[data-s="${j}"]`, caja());
  if (x.hecha) {
    x.hecha = false;
    guardarYa();
    pintar();
    return;
  }
  const inputReps = $('[data-campo="reps"]', fila);
  let reps = numero(inputReps.value);
  if (reps === null) reps = numero(inputReps.placeholder);
  if (!(reps > 0) || !Number.isInteger(reps)) {
    toast("Escribe cuántas repeticiones hiciste.");
    inputReps.focus();
    return;
  }
  const peso = numero($('[data-campo="peso"]', fila).value);
  if (Number.isNaN(peso)) { toast("Revisa el peso."); return; }
  x.reps = reps;
  x.peso = peso;
  x.hecha = true;
  guardarYa();
  let destino = null;
  if (!s.fin) {
    const sig = siguienteSerie(s, i);
    if (sig) destino = sig;
    if (sig && sig.sinDescanso) {
      detener();
      toast(`Ahora: ${s.ejercicios[sig.k].nombre}`);
    } else if (sig) {
      // Al cerrar una superserie se descansa lo que pida el más exigente de los dos.
      let desc = config(ej).descanso || 90;
      if (i > 0 && config(s.ejercicios[i - 1]).superserie) desc = Math.max(desc, config(s.ejercicios[i - 1]).descanso || 0);
      iniciarDescanso(desc, `${s.ejercicios[sig.k].nombre} · serie ${sig.j + 1}`);
    } else {
      detener();
      toast("¡Terminaste todas las series! Toca Terminar entrenamiento.");
    }
  }
  pintar();
  // El check de la serie que acabas de marcar se dibuja (efecto 12); los demás quedan quietos.
  $(`.ej-tarjeta[data-ej="${i}"] .serie[data-s="${j}"] .check path`, caja())?.classList.add("mv-trazo");
  // Lleva la siguiente serie a la vista, por encima del temporizador.
  if (destino) {
    const fila = $(`.ej-tarjeta[data-ej="${destino.k}"] .serie[data-s="${destino.j}"]`, caja());
    fila?.scrollIntoView({ block: "center", behavior: "smooth" });
  }
}

function terminar(s) {
  const r = resumenSesion(s);
  if (r.series === 0) {
    if (confirm("No marcaste ninguna serie. ¿Descartar este entrenamiento?")) descartar(s, false);
    return;
  }
  s.fin = new Date().toISOString();
  detener();
  document.querySelector(".toast")?.remove();
  guardarYa();
  const nuevos = recordsNuevos(s, estado.datos.sesiones, (id) => buscarEjercicio(id)?.ejercicio || null);
  const dia = buscarDia(s.diaId);
  const fin = resumenSesion(s);
  const pendientes = s.ejercicios.filter((e) => !config(e).opcional && e.series.some((x) => !x.hecha)).length;
  $("#resumen-cuerpo").innerHTML = `
    <h2>¡${escapar(dia?.nombre || "Entrenamiento")} listo!</h2>
    <div class="resumen-datos">
      <div><span>Duración</span><b>${duracion(fin.ms)}</b></div>
      <div><span>Series</span><b>${fin.series}</b></div>
      <div><span>Repeticiones</span><b>${fin.reps}</b></div>
      <div><span>Volumen</span><b>${decimal(fin.volumen, 0)} kg</b></div>
    </div>
    ${nuevos.length ? `<h3 class="subtitulo">Récords nuevos</h3><ul class="lista-records">${nuevos.map((n) => `<li><b>${escapar(n.nombre)}</b> · ${n.tipo === "peso" ? `${kg(n.valor)} (${escapar(n.detalle)})` : n.tipo === "1rm" ? `1RM est. ${kg(n.valor)} (${escapar(n.detalle)})` : `${n.valor} ${escapar(n.detalle)}`}</li>`).join("")}</ul>` : ""}
    ${pendientes ? `<p class="ayuda-chica">Quedaron ${pendientes} ejercicio${pendientes === 1 ? "" : "s"} con series sin marcar.</p>` : ""}
    <p class="ayuda-chica">El volumen es por mancuerna: peso × repeticiones de todas las series.</p>`;
  cerrarSesion();
  $("#dialogo-resumen").showModal();
}

function descartar(s, preguntar = true) {
  if (preguntar && !confirm(s.fin ? "¿Borrar este entrenamiento? Se pierden sus series." : "¿Descartar este entrenamiento? Se pierden las series que anotaste.")) return;
  antesDeCambio();
  estado.datos.sesiones = estado.datos.sesiones.filter((x) => x.id !== s.id);
  detener();
  guardar({ deshacible: true });
  cerrarSesion();
  toast(s.fin ? "Borraste el entrenamiento" : "Descartaste el entrenamiento", { deshacer: true });
}

function abrirAgregar(s) {
  const ya = new Set(s.ejercicios.map((e) => e.ejercicioId));
  $("#agregar-lista").innerHTML = estado.datos.dias.map((dia) => {
    const lista = dia.ejercicios.filter((e) => !ya.has(e.id));
    if (!lista.length) return "";
    return `<h3 class="subtitulo mv-fijo"><span class="punto-dia" style="background:${dia.color}"></span>${escapar(dia.nombre)}</h3>
      ${lista.map((e) => `<button type="button" class="fila-agregar" data-agregar="${e.id}">${escapar(e.nombre)}<span>${e.series} × ${rango(e)}</span></button>`).join("")}`;
  }).join("") || `<p class="vacio">Ya están todos los ejercicios de tu rutina.</p>`;
  $("#dialogo-agregar").showModal();
}

export function iniciarEntrenar() {
  const v = caja();

  v.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-acc]");
    if (!b) return;
    const s = abierta ? buscarSesion(abierta) : null;
    const tarjeta = b.closest(".ej-tarjeta");
    const i = tarjeta ? Number(tarjeta.dataset.ej) : -1;
    switch (b.dataset.acc) {
      case "empezar": empezar(b.dataset.dia); break;
      case "abrir": abrirSesion(b.dataset.id); break;
      case "rutina": abrirRutina(); break;
      case "discos": abrirDiscos({}); break;
      case "volver": guardarYa(); cerrarSesion(); break;
      case "check": {
        prepararAudio();
        marcar(s, i, Number(b.closest(".serie").dataset.s));
        break;
      }
      case "serie-mas": {
        const ult = s.ejercicios[i].series.at(-1);
        s.ejercicios[i].series.push({ peso: ult?.peso ?? null, reps: null, rir: null, hecha: false });
        guardarYa();
        pintar();
        break;
      }
      case "serie-menos": {
        const lista = s.ejercicios[i].series;
        if (lista.at(-1)?.hecha && !confirm("La última serie ya está marcada. ¿Quitarla?")) return;
        lista.pop();
        guardarYa();
        pintar();
        break;
      }
      case "quitar-ej": {
        const ej = s.ejercicios[i];
        if (seriesHechas(ej).length && !confirm(`¿Quitar ${ej.nombre} de este entrenamiento? Se pierden sus series marcadas.`)) return;
        s.ejercicios.splice(i, 1);
        guardarYa();
        pintar();
        break;
      }
      case "usar-sugerido": {
        const peso = Number(b.dataset.peso);
        if (peso > 0) for (const x of s.ejercicios[i].series) if (!x.hecha) x.peso = peso;
        guardarYa();
        pintar();
        break;
      }
      case "discos-ej": {
        const ej = s.ejercicios[i];
        const e = config(ej);
        const pendiente = ej.series.find((x) => !x.hecha) || ej.series.at(-1);
        abrirDiscos({
          peso: pendiente?.peso,
          cargaInicial: e.carga,
          usar: (peso) => {
            for (const x of ej.series) if (!x.hecha) x.peso = peso;
            guardarYa();
            pintar();
          },
        });
        break;
      }
      case "agregar": abrirAgregar(s); break;
      case "terminar": terminar(s); break;
      case "descartar": case "borrar": descartar(s); break;
    }
  });

  // Escribir en una serie: se guarda sin repintar (para no perder el foco).
  v.addEventListener("input", (ev) => {
    const s = abierta ? buscarSesion(abierta) : null;
    if (!s) return;
    if (ev.target.id === "sesion-nota") { s.nota = ev.target.value; guardarPronto(); return; }
    const campo = ev.target.dataset.campo;
    if (!campo || campo === "rir") return;
    const i = Number(ev.target.closest(".ej-tarjeta").dataset.ej);
    const j = Number(ev.target.closest(".serie").dataset.s);
    const x = s.ejercicios[i].series[j];
    const n = numero(ev.target.value);
    if (Number.isNaN(n)) return;
    if (campo === "reps") x.reps = n === null ? null : Math.round(n);
    else {
      // Cambiar el peso de una serie cambia también las siguientes sin marcar que tenían el mismo.
      const viejo = x.peso;
      x.peso = n;
      s.ejercicios[i].series.forEach((y, k) => {
        if (k > j && !y.hecha && y.peso === viejo) {
          y.peso = n;
          const inp = $(`.ej-tarjeta[data-ej="${i}"] .serie[data-s="${k}"] [data-campo="peso"]`, v);
          if (inp) inp.value = ev.target.value;
        }
      });
    }
    guardarPronto();
  });

  v.addEventListener("change", (ev) => {
    const s = abierta ? buscarSesion(abierta) : null;
    if (!s) return;
    if (ev.target.id === "sesion-fecha") {
      if (ev.target.value) { s.fecha = ev.target.value; guardarYa(); pintar(); }
      return;
    }
    if (ev.target.dataset.campo === "rir") {
      const i = Number(ev.target.closest(".ej-tarjeta").dataset.ej);
      const j = Number(ev.target.closest(".serie").dataset.s);
      s.ejercicios[i].series[j].rir = ev.target.value === "" ? null : Number(ev.target.value);
      guardarYa();
    }
  });

  // Enter en las reps marca la serie.
  v.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter" || ev.target.dataset?.campo !== "reps") return;
    ev.preventDefault();
    ev.target.closest(".serie").querySelector('[data-acc="check"]').click();
  });

  $("#agregar-lista").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-agregar]");
    const s = abierta ? buscarSesion(abierta) : null;
    if (!b || !s) return;
    const e = buscarEjercicio(b.dataset.agregar)?.ejercicio;
    if (!e) return;
    s.ejercicios.push({ ejercicioId: e.id, nombre: e.nombre, series: seriesIniciales(e, estado.datos.sesiones, s.id) });
    guardarYa();
    $("#dialogo-agregar").close();
    pintar();
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && abierta && !buscarSesion(abierta)?.fin) pedirPantalla();
  });
}

export const sesionAbierta = () => abierta;
