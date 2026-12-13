// Núcleo compartido entre las pestañas: estado, guardado, utilidades y catálogos.

export const VERSION = "0.5.0";
export const ESQUEMA = 1;

export const estado = { datos: null };

// app.js conecta estas funciones al arrancar.
export const ganchos = {
  guardar: () => {},
  pintar: () => {},
  toast: () => {},
};

export const guardar = (opciones) => ganchos.guardar(opciones);
export const pintar = () => ganchos.pintar();
export const toast = (texto, opciones) => ganchos.toast(texto, opciones);

export let anterior = null; // copia para "Deshacer"
export function antesDeCambio() {
  anterior = clonar(estado.datos);
}
export function tomarAnterior() {
  const a = anterior;
  anterior = null;
  return a;
}
export function olvidarAnterior() {
  anterior = null;
}

// ---------- movimiento ----------
// Lista viva (efecto 9): las filas se deslizan a su nuevo lugar cuando la lista cambia.
// `cambio` repinta (y reemplaza) el contenedor `sel`; aquí se conserva el contenedor viejo
// con las filas nuevas para que Movimiento.reordenar compare las posiciones por data-mv-id.
export function reordenarVivo(sel, cambio) {
  const vieja = document.querySelector(sel);
  if (!window.Movimiento || !vieja) { cambio(); return; }
  window.Movimiento.reordenar(vieja, () => {
    cambio();
    const nueva = document.querySelector(sel);
    if (nueva && nueva !== vieja) {
      vieja.className = nueva.className;
      vieja.replaceChildren(...nueva.childNodes);
      nueva.replaceWith(vieja);
    }
  });
}

// ---------- utilidades ----------
export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];
export const nuevoId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
export const clonar = (o) => JSON.parse(JSON.stringify(o));

export function escapar(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

export function preferencia(clave, porDefecto) {
  try {
    const v = localStorage.getItem(`gym:${clave}`);
    return v === null ? porDefecto : JSON.parse(v);
  } catch {
    return porDefecto;
  }
}
export function guardarPreferencia(clave, valor) {
  try {
    localStorage.setItem(`gym:${clave}`, JSON.stringify(valor));
  } catch {}
}

// "12,5" o "12.5" → 12.5. Vacío → null. Texto inválido → NaN.
export function numero(texto) {
  const t = String(texto ?? "").trim().replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}

// 12.5 → "12,5"; 10 → "10"
export function kg(n, { unidad = true } = {}) {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  const t = (Math.round(n * 100) / 100).toLocaleString("es-CO", { maximumFractionDigits: 2 });
  return unidad ? `${t} kg` : t;
}

export function decimal(n, digitos = 1) {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return n.toLocaleString("es-CO", { maximumFractionDigits: digitos, minimumFractionDigits: 0 });
}

// ---------- fechas (siempre en la hora local) ----------
export function hoyISO(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dia}`;
}
export function deISO(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
export function fechaCorta(iso) {
  const d = deISO(iso);
  return `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`;
}
export function fechaRelativa(iso, hoy = hoyISO()) {
  const dias = Math.round((deISO(hoy) - deISO(iso)) / 864e5);
  if (dias === 0) return "hoy";
  if (dias === 1) return "ayer";
  if (dias > 1 && dias < 7) return `hace ${dias} días`;
  if (dias >= 7 && dias < 14) return "hace 1 semana";
  if (dias >= 14 && dias < 60) return `hace ${Math.floor(dias / 7)} semanas`;
  return fechaCorta(iso);
}
export function duracion(ms) {
  if (!Number.isFinite(ms) || ms < 0) return "—";
  if (ms < 60000) return "menos de 1 min";
  const min = Math.round(ms / 60000);
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min`;
}
export function reloj(seg) {
  const s = Math.max(0, Math.ceil(seg));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// ---------- catálogos ----------
export const COLORES = [
  "#dc4c3e", "#e8833a", "#d9a21b", "#7cb342", "#2f9e6a", "#159ba3",
  "#2b7fc4", "#5b5fd6", "#9b4fb8", "#c2458b", "#8d6e63", "#6b7280",
];

export const CARGAS = {
  dos: "Dos mancuernas",
  una: "Una mancuerna",
  corporal: "Peso corporal",
};

export const MEDIDAS = [
  { clave: "peso", nombre: "Peso corporal", unidad: "kg" },
  { clave: "cintura", nombre: "Cintura", unidad: "cm" },
  { clave: "cadera", nombre: "Cadera", unidad: "cm" },
  { clave: "pecho", nombre: "Pecho", unidad: "cm" },
  { clave: "brazo", nombre: "Brazo", unidad: "cm" },
  { clave: "muslo", nombre: "Muslo", unidad: "cm" },
  { clave: "pantorrilla", nombre: "Pantorrilla", unidad: "cm" },
  { clave: "cuello", nombre: "Cuello", unidad: "cm" },
];

// ---------- consultas ----------
export const dias = () => estado.datos.dias;
export const buscarDia = (id) => estado.datos.dias.find((d) => d.id === id) || null;
export const buscarSesion = (id) => estado.datos.sesiones.find((s) => s.id === id) || null;

export function buscarEjercicio(id) {
  for (const d of estado.datos.dias) {
    const e = d.ejercicios.find((x) => x.id === id);
    if (e) return { ejercicio: e, dia: d };
  }
  return null;
}

// Sesiones terminadas, de la más reciente a la más vieja.
export function sesionesOrdenadas() {
  return [...estado.datos.sesiones].sort((a, b) => (b.fecha + (b.inicio || "")).localeCompare(a.fecha + (a.inicio || "")));
}

export const sesionEnCurso = () => estado.datos.sesiones.find((s) => !s.fin) || null;
