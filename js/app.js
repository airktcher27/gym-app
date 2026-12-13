// Gym · arranque, pestañas, sincronización y ajustes
import { crearDocumento, ESTADOS } from "./comun/documento.js";
import { aRegistros, desdeRegistros } from "./registros.js";
import { rutinaInicial, ejercicioVacio } from "./rutina-inicial.js";
import { sembrarComida } from "./alimentos-iniciales.js";
import {
  VERSION, ESQUEMA, estado, ganchos, $, escapar, clonar, toast, nuevoId, numero, decimal,
  antesDeCambio, tomarAnterior, olvidarAnterior, preferencia, guardarPreferencia, hoyISO,
} from "./nucleo.js";
import { pintarEntrenar, iniciarEntrenar } from "./vistas/entrenar.js";
import { iniciarRutina } from "./vistas/rutina.js";
import { pintarProgreso, iniciarProgreso } from "./vistas/progreso.js";
import { pintarCuerpo, iniciarCuerpo } from "./vistas/cuerpo.js";
import { pintarCalendario, iniciarCalendario } from "./vistas/calendario.js";
import { pintarComida, iniciarComida } from "./vistas/comida.js";
import { iniciarTemporizador } from "./componentes/temporizador.js";
import { iniciarDiscos, abrirDiscos } from "./componentes/discos.js";
import { abrirRutina } from "./vistas/rutina.js";

// Estilos del sistema de diseño "Apps de Mateo" (los colores están en css/temas.css).
const ESTILOS = [
  { id: "sereno", nombre: "Sereno", muestra: ["#f2ede3", "#33452f", "#dce3d0", "#fbf8f2"],
    letra: "Fraunces, Georgia, serif", peso: 400,
    fuentes: "family=Fraunces:opsz,wght@9..144,400;9..144,500&family=Manrope:wght@400;500;600;700" },
  { id: "daylight", nombre: "Daylight", muestra: ["#f7f5f0", "#7c84d6", "#f7de7e", "#1d2252"],
    letra: "Outfit, system-ui, sans-serif", peso: 500,
    fuentes: "family=Outfit:wght@300;400;500;600" },
  { id: "panel", nombre: "Panel", muestra: ["#161714", "#ee6b2f", "#d6d9c2", "#2e2f29"],
    letra: "'Space Grotesk', system-ui, sans-serif", peso: 600,
    fuentes: "family=Space+Grotesk:wght@400;500;600;700&family=DotGothic16" },
  { id: "gatitos", nombre: "Gatitos", muestra: ["#fbf7f0", "#1e1b33", "#f9c393", "#ffffff"],
    letra: "Fredoka, Nunito, sans-serif", peso: 600,
    fuentes: "family=Fredoka:wght@400;500;600;700&family=Nunito:wght@400;600;700;800" },
  { id: "tinta", nombre: "Tinta", muestra: ["#ffffff", "#111111", "#e4e3de", "#111111"],
    letra: "Montserrat, Nunito, sans-serif", peso: 800,
    fuentes: "family=Montserrat:wght@500;600;700;800&family=Nunito:wght@400;600;700;800" },
  // Sobrio (base común diseno-apps): su letra viene dentro de la app, no de Google Fonts.
  window.Apariencia?.ESTILO_SOBRIO || { id: "sobrio", nombre: "Sobrio", muestra: ["#edf4fd", "#12161b", "#d4e6ff", "#ffffff"],
    letra: "'Plus Jakarta Sans', system-ui, sans-serif", peso: 700, fuentes: null },
];
function estiloCompartido() {
  try { const e = localStorage.getItem("apps:estilo"); if (ESTILOS.some((x) => x.id === e)) return e; } catch {}
  return "sereno";
}

// Ids fijos en los discos y la rutina: dos dispositivos que empiezan de cero no duplican nada.
const AJUSTES = () => ({
  tema: "auto",
  paleta: "esmeralda",
  metaSemanal: 4,
  metaKcal: null,
  metaProteina: null,
  sonido: true,
  vibrar: true,
  barra: 2,
  maxPorLado: 5,
  discos: [
    { id: "disco-3", kg: 3, cantidad: 8 },
    { id: "disco-2-5", kg: 2.5, cantidad: 4 },
    { id: "disco-1-25", kg: 1.25, cantidad: 4 },
  ],
});

function datosIniciales() {
  const d = { esquema: ESQUEMA, ajustes: AJUSTES(), dias: rutinaInicial(), sesiones: [], cuerpo: [], alimentos: [], plantillas: [], comidas: [] };
  sembrarComida(d); // alimentos, comidas guardadas y metas de la dieta
  return d;
}

// Completa lo que falte (respaldos viejos, campos nuevos, etc.).
function normalizar(d) {
  if (!d || typeof d !== "object" || !Array.isArray(d.dias)) return datosIniciales();
  d.ajustes = { ...AJUSTES(), ...(d.ajustes || {}) };
  if (!Array.isArray(d.ajustes.discos)) d.ajustes.discos = AJUSTES().discos;
  for (const dia of d.dias) {
    dia.ejercicios ||= [];
    dia.color ||= "#2f9e6a";
    dia.ejercicios = dia.ejercicios.map((e) => ({ ...ejercicioVacio(e.id), ...e }));
  }
  if (!Array.isArray(d.sesiones)) d.sesiones = [];
  for (const s of d.sesiones) {
    s.ejercicios ||= [];
    for (const e of s.ejercicios) e.series ||= [];
  }
  if (!Array.isArray(d.cuerpo)) d.cuerpo = [];
  if (!Array.isArray(d.alimentos)) d.alimentos = [];
  if (!Array.isArray(d.plantillas)) d.plantillas = [];
  if (!Array.isArray(d.comidas)) d.comidas = [];
  // Datos de una versión anterior: reciben los alimentos y metas de la dieta (ids fijos, no se duplican).
  if (sembrarComida(d)) faltaGuardar = true;
  d.esquema = ESQUEMA;
  return d;
}

let listo = false;
let faltaGuardar = false; // normalizar() completó datos viejos: hay que guardarlos
const sync = await crearDocumento({
  app: "gym",
  version: VERSION,
  inicial: datosIniciales,
  aRegistros,
  desdeRegistros,
  pedirContrasena,
  alCambiar: ({ estado: e, mensaje, datosCambiaron }) => {
    if (!listo) return;
    if (datosCambiaron) {
      estado.datos = normalizar(clonar(sync.datos));
      if (faltaGuardar) { faltaGuardar = false; guardar(); }
      aplicarApariencia();
      // No repintar mientras escribes en una serie: se perdería lo que llevas.
      if (!document.activeElement?.matches?.("input, textarea, select")) pintar();
    }
    pintarEstadoSync(e, mensaje);
  },
});

function guardar({ deshacible = false } = {}) {
  sync.guardar(clonar(estado.datos));
  if (!deshacible) olvidarAnterior();
}

// ---------- apariencia ----------
// El tema es de cada dispositivo (p. ej. Negro en el celular y Claro en el PC); el estilo sí se sincroniza.
// "negro" es el oscuro con fondo negro puro, para pantallas OLED: usa data-tema="oscuro" + data-negro.
const K_TEMA = "gym:tema";
const TEMAS = ["auto", "claro", "oscuro", "negro"];
function temaDispositivo() {
  try {
    const t = localStorage.getItem(K_TEMA);
    if (TEMAS.includes(t)) return t;
  } catch {}
  const t = estado.datos.ajustes.tema; // el que venía sincronizado de versiones anteriores
  return TEMAS.includes(t) ? t : "auto";
}
function aplicarApariencia() {
  if (!ESTILOS.some((x) => x.id === estado.datos.ajustes.estilo)) estado.datos.ajustes.estilo = estiloCompartido();
  const estilo = ESTILOS.find((x) => x.id === estado.datos.ajustes.estilo);
  const tema = temaDispositivo();
  const modo = tema !== "auto" ? tema : matchMedia("(prefers-color-scheme: light)").matches ? "claro" : "oscuro";
  const raiz = document.documentElement;
  raiz.dataset.estilo = estilo.id;
  raiz.dataset.modo = modo;
  raiz.dataset.tema = modo === "claro" ? "claro" : "oscuro";
  const enlace = $("#fuentes-estilo");
  if (enlace) {
    if (estilo.fuentes) {
      const href = `https://fonts.googleapis.com/css2?${estilo.fuentes}&display=swap`;
      if (enlace.href !== href) enlace.href = href;
    } else enlace.removeAttribute("href");
  }
  const fondo = getComputedStyle(raiz).getPropertyValue("--bg").trim() || "#1a1d18";
  $('meta[name="theme-color"]').setAttribute("content", fondo);
  try {
    localStorage.setItem("gym:apariencia", JSON.stringify({ tema, estilo: estilo.id, fondo }));
    localStorage.setItem("apps:estilo", estilo.id);
  } catch {}
}
matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => estado.datos && aplicarApariencia());

// ---------- pestañas ----------
const VISTAS = ["entrenar", "progreso", "cuerpo", "comida", "calendario"];
let vista = VISTAS.includes(location.hash.slice(1)) ? location.hash.slice(1) : preferencia("vista", "entrenar");

function cambiarVista(nueva) {
  if (!VISTAS.includes(nueva)) return;
  const cambio = nueva !== vista;
  const atras = VISTAS.indexOf(nueva) < VISTAS.indexOf(vista);
  const hacer = () => {
    vista = nueva;
    guardarPreferencia("vista", vista);
    if (location.hash !== `#${vista}`) history.replaceState(null, "", `#${vista}`);
    pintar();
    if (cambio) window.scrollTo(0, 0);
  };
  // La vista nueva entra deslizándose (o con un fundido en Suave); con el movimiento apagado, cambia sin más.
  if (cambio && window.Movimiento) Movimiento.transicion(hacer, { direccion: atras ? "atras" : undefined });
  else hacer();
}

window.addEventListener("hashchange", () => cambiarVista(location.hash.slice(1)));

// ---------- pintar ----------
// Cada pantalla se reconoce por la pestaña y su título (Entrenar o el día que estás entrenando).
// Solo al abrir la app o al entrar o salir de un entrenamiento las tarjetas entran escalonadas;
// los repintados de siempre (marcar una serie, sincronizar) no vuelven a animar nada.
let ultimaPantalla = null;
function pintar() {
  for (const v of VISTAS) $(`#vista-${v}`).classList.toggle("oculto", v !== vista);
  document.querySelectorAll("[data-vista]").forEach((b) => b.setAttribute("aria-current", b.dataset.vista === vista ? "page" : "false"));
  if (vista === "entrenar") pintarEntrenar();
  else if (vista === "progreso") pintarProgreso();
  else if (vista === "cuerpo") pintarCuerpo();
  else if (vista === "comida") pintarComida();
  else pintarCalendario();
  const caja = $(`#vista-${vista}`);
  const pantalla = `${vista}|${caja.querySelector("h1")?.textContent || ""}`;
  const misma = pantalla === ultimaPantalla;
  const otraPestana = ultimaPantalla && !ultimaPantalla.startsWith(`${vista}|`);
  ultimaPantalla = pantalla;
  if (misma || otraPestana) return; // al cambiar de pestaña ya la mueve Movimiento.transicion
  [...caja.children].forEach((el, i) => { el.classList.add("mv-entra"); el.style.setProperty("--i", String(Math.min(i, 8))); });
}

// ---------- estado de sincronización ----------
const TEXTO_SYNC = {
  [ESTADOS.SIN_CONFIGURAR]: "Sin conectar",
  [ESTADOS.BLOQUEADO]: "Falta contraseña",
  [ESTADOS.SINCRONIZADO]: "Sincronizado",
  [ESTADOS.PENDIENTE]: "Guardando…",
  [ESTADOS.SINCRONIZANDO]: "Sincronizando…",
  [ESTADOS.ERROR]: "Error",
  [ESTADOS.SIN_CONEXION]: "Sin conexión",
};

function pintarEstadoSync(e, mensaje) {
  const b = $("#boton-sync");
  b.dataset.estado = e;
  $(".texto", b).textContent = TEXTO_SYNC[e] || e;
  b.title = mensaje || TEXTO_SYNC[e] || "";
  const avisos = $("#avisos");
  let html = "";
  if (e === ESTADOS.ERROR) {
    html = `<div class="aviso alerta mv-aviso"><p><b>No se pudo sincronizar.</b> ${escapar(mensaje)} Tus cambios siguen guardados en este dispositivo.</p>
      <button class="boton" data-accion-app="reintentar">Reintentar</button></div>`;
  } else if (e === ESTADOS.BLOQUEADO) {
    html = `<div class="aviso alerta mv-aviso"><p>${escapar(mensaje || "Escribe tu contraseña de cifrado para sincronizar en este dispositivo.")}</p>
      <button class="boton primario" data-accion-app="desbloquear">Escribir contraseña</button></div>`;
  } else if (e === ESTADOS.SIN_CONFIGURAR && !preferencia("aviso-sync-oculto", false)) {
    html = `<div class="aviso mv-aviso"><p>Tus datos están guardados solo en este dispositivo. Conecta tu repo privado de GitHub para tenerlos también en el PC o el celular.</p>
      <button class="boton primario" data-accion-app="conectar">Conectar</button>
      <button class="boton fantasma" data-accion-app="ocultar-aviso-sync">Después</button></div>`;
  }
  // Solo se reescribe si cambió: así el aviso entra una vez y no vuelve a entrar en cada estado de la sincronización.
  if (avisos.dataset.html !== html) {
    avisos.dataset.html = html;
    const viejo = avisos.firstElementChild;
    if (!html && viejo && window.Movimiento) Movimiento.quitar(viejo);
    else avisos.innerHTML = html;
  }
  if ($("#dialogo-ajustes").open) pintarAjustesSync();
}

// ---------- toast ----------
let temporizadorToast;
function mostrarToast(texto, { deshacer = false } = {}) {
  document.querySelector(".toast")?.remove();
  const t = document.createElement("div");
  t.className = "toast mv-aviso";
  t.setAttribute("role", "status");
  t.innerHTML = `<span>${escapar(texto)}</span>${deshacer ? `<button>Deshacer</button>` : ""}`;
  if (deshacer) {
    $("button", t).onclick = () => {
      const a = tomarAnterior();
      if (a) {
        estado.datos = a;
        guardar();
        pintar();
      }
      t.remove();
    };
  }
  (document.querySelector("dialog[open]") || document.body).append(t);
  clearTimeout(temporizadorToast);
  temporizadorToast = setTimeout(() => (window.Movimiento ? Movimiento.quitar(t) : t.remove()), deshacer ? 6000 : 3500);
}

ganchos.guardar = guardar;
ganchos.pintar = pintar;
ganchos.toast = mostrarToast;

// ---------- clics generales ----------
document.addEventListener("click", (e) => {
  const nav = e.target.closest("[data-vista]");
  if (nav) { e.preventDefault(); cambiarVista(nav.dataset.vista); return; }
  const b = e.target.closest("[data-accion-app]");
  if (b) {
    switch (b.dataset.accionApp) {
      case "conectar": abrirConectar(); break;
      case "desbloquear": sync.sincronizar({ interactivo: true }); break;
      case "reintentar": case "sincronizar-ya": sync.sincronizar({ interactivo: true }); break;
      case "olvidar-clave":
        if (confirm("¿Olvidar la contraseña en este dispositivo? Se pedirá otra vez al sincronizar.")) sync.olvidarContrasena();
        break;
      case "ocultar-aviso-sync": {
        guardarPreferencia("aviso-sync-oculto", true);
        const avisos = $("#avisos");
        avisos.dataset.html = "";
        if (avisos.firstElementChild && window.Movimiento) Movimiento.quitar(avisos.firstElementChild);
        else avisos.innerHTML = "";
        break;
      }
      case "desconectar":
        if (confirm("¿Desconectar este dispositivo de GitHub? Los datos siguen aquí y en GitHub; solo deja de sincronizar.")) sync.desconectar();
        break;
      case "notificaciones": pedirNotificaciones(); break;
      case "rutina": $("#dialogo-ajustes").close(); abrirRutina(); break;
      case "discos": $("#dialogo-ajustes").close(); abrirDiscos({}); break;
    }
  }
  if (e.target.matches("[data-cerrar]")) e.target.closest("dialog").close();
});

// Cerrar un diálogo tocando el fondo oscuro.
document.querySelectorAll("dialog").forEach((d) =>
  d.addEventListener("click", (e) => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
  })
);

// ---------- ajustes ----------
$("#boton-ajustes").addEventListener("click", abrirAjustes);
$("#boton-sync").addEventListener("click", () => {
  if (sync.estado === ESTADOS.SIN_CONFIGURAR) abrirConectar();
  else sync.sincronizar({ interactivo: true });
});

function abrirAjustes() {
  const a = estado.datos.ajustes;
  $("#version").textContent = VERSION;
  pintarAjustesApariencia();
  $("#meta-semanal").value = a.metaSemanal;
  $("#ajuste-sonido").checked = a.sonido !== false;
  $("#ajuste-vibrar").checked = a.vibrar !== false;
  $("#ajuste-barra").value = decimal(a.barra, 2);
  $("#ajuste-max-lado").value = a.maxPorLado;
  pintarDiscos();
  pintarAjustesSync();
  pintarAjustesNotificaciones();
  $("#dialogo-ajustes").showModal();
}

function pintarAjustesApariencia() {
  const a = estado.datos.ajustes;
  // Tono (solo con Sobrio) y Movimiento: claves compartidas con todas tus apps (apariencia.js).
  $("#seccion-tono").classList.toggle("oculto", a.estilo !== "sobrio" || !window.Apariencia);
  if (window.Apariencia) {
    Apariencia.pintarTonos($("#opciones-tono"), () => aplicarApariencia());
    Apariencia.pintarMovimiento($("#opciones-movimiento"));
  }
  for (const b of $("#opciones-tema").children) b.setAttribute("aria-pressed", String(b.dataset.tema === temaDispositivo()));
  $("#opciones-estilo").innerHTML = ESTILOS.map((x) => `<button type="button" class="estilo-opcion" data-estilo="${x.id}" aria-pressed="${x.id === a.estilo}">
    <span class="mini" style="background:${x.muestra[0]}" aria-hidden="true"><i style="background:${x.muestra[1]}"></i><i style="background:${x.muestra[2]}"></i><i style="background:${x.muestra[3]}"></i></span>
    <span class="nombre-estilo" style="font-family:${x.letra};font-weight:${x.peso}">${x.nombre}</span></button>`).join("");
}

function pintarDiscos() {
  $("#lista-discos").innerHTML = estado.datos.ajustes.discos.map((d) => `
    <div class="fila-disco" data-disco="${d.id}">
      <label><input type="text" class="campo-celda" data-disco-campo="kg" inputmode="decimal" value="${decimal(d.kg, 2)}" aria-label="Peso del disco"> kg</label>
      <span>×</span>
      <label><input type="number" class="campo-celda" data-disco-campo="cantidad" min="0" max="40" inputmode="numeric" value="${d.cantidad}" aria-label="Cantidad"> discos</label>
      <button type="button" class="boton boton-icono fantasma" data-borrar-disco aria-label="Quitar">×</button>
    </div>`).join("");
}

function estadoPermiso() {
  if (!("Notification" in window)) return "no-disponible";
  return Notification.permission;
}

function pintarAjustesNotificaciones() {
  const p = estadoPermiso();
  const textos = {
    granted: "Notificaciones activadas: si cambias de app mientras descansas, te aviso.",
    denied: "Notificaciones bloqueadas en este navegador. El aviso sigue sonando y vibrando con la app abierta.",
    default: "Con la app abierta suena y vibra. Permite las notificaciones para que también te avise si cambias de app.",
    "no-disponible": "Este navegador no permite notificaciones; el aviso suena y vibra con la app abierta.",
  };
  $("#info-notificaciones").textContent = textos[p];
  $("#boton-notificaciones").classList.toggle("oculto", p !== "default");
}

async function pedirNotificaciones() {
  try { await Notification.requestPermission(); } catch {}
  pintarAjustesNotificaciones();
}

// El color nuevo se extiende en círculo desde el botón que tocaste (si el movimiento lo permite).
function conCirculo(evento, cambio) {
  if (window.Movimiento) Movimiento.cambiarTema(evento, cambio);
  else cambio();
}

$("#opciones-tema").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tema]");
  if (!b) return;
  try { localStorage.setItem(K_TEMA, b.dataset.tema); } catch {}
  conCirculo(e, () => { aplicarApariencia(); pintarAjustesApariencia(); });
});

$("#opciones-estilo").addEventListener("click", (e) => {
  const b = e.target.closest("[data-estilo]");
  if (!b) return;
  estado.datos.ajustes.estilo = b.dataset.estilo;
  conCirculo(e, () => { aplicarApariencia(); pintarAjustesApariencia(); });
  guardar();
});

$("#meta-semanal").addEventListener("change", (e) => {
  const n = Math.round(Number(e.target.value));
  if (!(n >= 1 && n <= 7)) { mostrarToast("La meta va de 1 a 7 por semana."); e.target.value = estado.datos.ajustes.metaSemanal; return; }
  estado.datos.ajustes.metaSemanal = n;
  guardar();
  pintar();
});

$("#ajuste-sonido").addEventListener("change", (e) => { estado.datos.ajustes.sonido = e.target.checked; guardar(); });
$("#ajuste-vibrar").addEventListener("change", (e) => { estado.datos.ajustes.vibrar = e.target.checked; guardar(); });

$("#ajuste-barra").addEventListener("change", (e) => {
  const n = numero(e.target.value);
  if (n === null || Number.isNaN(n) || n < 0 || n > 20) { mostrarToast("Escribe el peso de la barrita en kg."); e.target.value = decimal(estado.datos.ajustes.barra, 2); return; }
  estado.datos.ajustes.barra = n;
  guardar();
  pintar();
});

$("#ajuste-max-lado").addEventListener("change", (e) => {
  const n = Math.round(Number(e.target.value));
  if (!(n >= 1 && n <= 12)) { mostrarToast("Entre 1 y 12 discos por lado."); e.target.value = estado.datos.ajustes.maxPorLado; return; }
  estado.datos.ajustes.maxPorLado = n;
  guardar();
  pintar();
});

$("#lista-discos").addEventListener("change", (e) => {
  const fila = e.target.closest("[data-disco]");
  const campo = e.target.dataset.discoCampo;
  if (!fila || !campo) return;
  const d = estado.datos.ajustes.discos.find((x) => x.id === fila.dataset.disco);
  const n = numero(e.target.value);
  const valido = campo === "kg" ? n > 0 && n <= 50 : Number.isInteger(n) && n >= 0 && n <= 40;
  if (!valido) { mostrarToast("Revisa ese valor."); pintarDiscos(); return; }
  d[campo] = n;
  guardar();
  pintar();
});

$("#lista-discos").addEventListener("click", (e) => {
  const b = e.target.closest("[data-borrar-disco]");
  if (!b) return;
  const id = b.closest("[data-disco]").dataset.disco;
  estado.datos.ajustes.discos = estado.datos.ajustes.discos.filter((x) => x.id !== id);
  guardar();
  pintarDiscos();
  pintar();
});

$("#boton-nuevo-disco").addEventListener("click", () => {
  estado.datos.ajustes.discos.push({ id: nuevoId(), kg: 5, cantidad: 4 });
  guardar();
  pintarDiscos();
  pintar();
});

function pintarAjustesSync() {
  const c = sync.config;
  const info = $("#info-sync");
  const botones = $("#botones-sync");
  if (!c) {
    info.textContent = "No está conectada. Los datos viven solo en este dispositivo.";
    botones.innerHTML = `<button class="boton primario" data-accion-app="conectar">Conectar con GitHub</button>`;
    return;
  }
  const cuando = sync.ultimaSincronizacion ? new Date(sync.ultimaSincronizacion).toLocaleString("es-CO") : "aún no";
  info.innerHTML = `Conectada a <code>${escapar(c.usuario)}/${escapar(c.repo)}</code> · ${escapar(TEXTO_SYNC[sync.estado])} · última revisión: ${escapar(cuando)}`;
  botones.innerHTML = `
    <button class="boton" data-accion-app="sincronizar-ya">Sincronizar ahora</button>
    ${sync.estado === ESTADOS.BLOQUEADO ? `<button class="boton" data-accion-app="desbloquear">Escribir contraseña</button>` : ""}
    <button class="boton" data-accion-app="conectar">Cambiar conexión</button>
    <button class="boton" data-accion-app="olvidar-clave">Olvidar contraseña aquí</button>
    <button class="boton peligro" data-accion-app="desconectar">Desconectar</button>`;
}

// ---------- conectar / contraseña ----------
function abrirConectar() {
  const f = $("#form-conectar");
  const c = sync.config;
  if (c) { f.usuario.value = c.usuario; f.repo.value = c.repo; }
  $("#error-conectar").textContent = "";
  $("#dialogo-conectar").showModal();
}

$("#form-conectar").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const boton = $("#boton-conectar-ok");
  boton.disabled = true;
  boton.textContent = "Probando…";
  $("#error-conectar").textContent = "";
  try {
    $("#dialogo-conectar").close();
    await sync.configurar({ usuario: f.usuario.value, repo: f.repo.value, token: f.token.value });
    f.token.value = "";
    if (sync.estado === ESTADOS.SINCRONIZADO) mostrarToast("Conectado con GitHub");
  } catch (err) {
    $("#error-conectar").textContent = err.message || String(err);
    $("#dialogo-conectar").showModal();
  } finally {
    boton.disabled = false;
    boton.textContent = "Conectar";
  }
});

// El módulo común pide la contraseña con esto: al conectar el primer dispositivo (isNew: crearla)
// o en uno nuevo (escribir la que ya tienes). Devuelve la contraseña o null si cancelas.
function pedirContrasena({ isNew }) {
  return new Promise((resolver) => {
    const dlg = $("#dialogo-desbloquear");
    const f = $("#form-desbloquear");
    f.reset();
    $("#titulo-contrasena").textContent = isNew ? "Crea una contraseña de cifrado" : "Escribe tu contraseña de cifrado";
    $("#texto-contrasena").textContent = isNew
      ? "Cifra tus datos antes de subirlos a GitHub. Usa la misma en el PC y en el celular. Si la pierdes, no se pueden recuperar."
      : "Es la contraseña con la que cifraste tus datos en tu otro dispositivo.";
    $("#repetir-contrasena").classList.toggle("oculto", !isNew);
    f.repetir.required = !!isNew;
    $("#error-desbloquear").textContent = "";
    const terminar = (valor) => {
      f.removeEventListener("submit", enviar);
      dlg.removeEventListener("close", cerrar);
      if (dlg.open) dlg.close();
      resolver(valor);
    };
    const enviar = (e) => {
      e.preventDefault();
      if (isNew && f.contrasena.value.length < 8) { $("#error-desbloquear").textContent = "Usa al menos 8 caracteres."; return; }
      if (isNew && f.contrasena.value !== f.repetir.value) { $("#error-desbloquear").textContent = "Las contraseñas no coinciden."; return; }
      terminar(f.contrasena.value);
    };
    const cerrar = () => terminar(null);
    f.addEventListener("submit", enviar);
    dlg.addEventListener("close", cerrar);
    dlg.showModal();
    f.contrasena.focus();
  });
}

// ---------- respaldo ----------
function descargarRespaldo(nombre = "gym-respaldo") {
  const blob = new Blob([JSON.stringify({ app: "gym", version: VERSION, exportado: new Date().toISOString(), datos: estado.datos }, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${nombre}-${hoyISO()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

$("#boton-exportar").addEventListener("click", () => descargarRespaldo());

$("#archivo-importar").addEventListener("change", async (e) => {
  const archivo = e.target.files[0];
  e.target.value = "";
  if (!archivo) return;
  try {
    const json = JSON.parse(await archivo.text());
    const nuevos = json.app === "gym" ? json.datos : json;
    if (!nuevos || !Array.isArray(nuevos.dias)) throw new Error("formato");
    if (!confirm("Esto reemplaza todos los datos actuales por los del respaldo. ¿Seguir?")) return;
    antesDeCambio();
    estado.datos = normalizar(nuevos);
    guardar({ deshacible: true });
    aplicarApariencia();
    pintar();
    $("#dialogo-ajustes").close();
    mostrarToast("Respaldo restaurado", { deshacer: true });
  } catch {
    mostrarToast("Ese archivo no es un respaldo de Gym.");
  }
});

// ---------- arranque ----------
// Sin nada guardado se arranca con la rutina inicial y solo se guarda al primer cambio
// (así, al conectar un dispositivo nuevo, manda lo que hay en GitHub).
estado.datos = normalizar(clonar(sync.datos));
aplicarApariencia();
iniciarTemporizador();
iniciarDiscos();
iniciarEntrenar();
iniciarRutina();
iniciarProgreso();
iniciarCuerpo();
iniciarCalendario();
iniciarComida();
history.replaceState(null, "", `#${vista}`);
pintar();
listo = true;
pintarEstadoSync(sync.estado, sync.mensaje);
if (faltaGuardar) { faltaGuardar = false; guardar(); }
sync.iniciar();

// Al cambiar de día con la app abierta, se repinta ("hoy", "ayer", la semana).
let diaActual = new Date().toDateString();
setInterval(() => {
  if (new Date().toDateString() !== diaActual && !document.activeElement?.matches?.("input, textarea, select")) {
    diaActual = new Date().toDateString();
    pintar();
  }
}, 60000);

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
