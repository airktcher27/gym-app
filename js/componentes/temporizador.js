// Temporizador de descanso: barra fija abajo, suena y vibra al terminar.
// Guarda la hora de fin (no un contador), así sigue bien aunque el celular frene la página.
import { $, estado, reloj, preferencia, guardarPreferencia, escapar } from "../nucleo.js";

let fin = null;
let total = 0;
let siguiente = "";
let intervalo = null;
let avisoProgramado = null;
let audio = null;

// Los navegadores solo dejan sonar si el audio se prepara tras un toque del usuario.
export function prepararAudio() {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === "suspended") audio.resume();
  } catch {}
}

function pitar() {
  if (!audio) return;
  const t0 = audio.currentTime + 0.02;
  [0, 0.28, 0.56].forEach((d, i) => {
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = "sine";
    o.frequency.value = i === 2 ? 1175 : 880;
    g.gain.setValueAtTime(0.0001, t0 + d);
    g.gain.exponentialRampToValueAtTime(0.35, t0 + d + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + (i === 2 ? 0.45 : 0.18));
    o.connect(g).connect(audio.destination);
    o.start(t0 + d);
    o.stop(t0 + d + 0.5);
  });
}

function avisar() {
  const a = estado.datos?.ajustes || {};
  if (a.vibrar !== false) try { navigator.vibrate?.([260, 120, 260, 120, 520]); } catch {}
  if (a.sonido !== false) pitar();
  if (document.hidden && "Notification" in window && Notification.permission === "granted") {
    navigator.serviceWorker?.ready
      .then((r) => r.showNotification("Descanso terminado", { body: siguiente || "A la siguiente serie", tag: "descanso", renotify: true, vibrate: [260, 120, 260], icon: "img/icono-192.png" }))
      .catch(() => {});
  }
}

function pintar() {
  const caja = $("#temporizador");
  if (!fin) { caja.classList.add("oculto"); document.body.classList.remove("con-temporizador"); return; }
  const restante = (fin - Date.now()) / 1000;
  caja.classList.remove("oculto");
  document.body.classList.add("con-temporizador");
  $("#temp-tiempo").textContent = reloj(restante);
  $("#temp-progreso").style.width = `${Math.max(0, Math.min(100, (restante / total) * 100))}%`;
  $("#temp-siguiente").innerHTML = siguiente ? `Sigue: <b>${escapar(siguiente)}</b>` : "";
}

function tick() {
  if (!fin) return;
  if (Date.now() >= fin) {
    detener();
    avisar();
    return;
  }
  pintar();
}

function programar() {
  clearInterval(intervalo);
  clearTimeout(avisoProgramado);
  if (!fin) return;
  intervalo = setInterval(tick, 250);
  avisoProgramado = setTimeout(tick, Math.max(0, fin - Date.now()) + 30);
}

export function iniciarDescanso(segundos, textoSiguiente = "") {
  if (!(segundos > 0)) return;
  total = segundos;
  fin = Date.now() + segundos * 1000;
  siguiente = textoSiguiente;
  guardarPreferencia("descanso", { fin, total, siguiente });
  programar();
  pintar();
}

export function ajustarDescanso(segundos) {
  if (!fin) return;
  fin = Math.max(Date.now() + 1000, fin + segundos * 1000);
  total = Math.max(total, (fin - Date.now()) / 1000);
  guardarPreferencia("descanso", { fin, total, siguiente });
  programar();
  pintar();
}

export function detener() {
  fin = null;
  clearInterval(intervalo);
  clearTimeout(avisoProgramado);
  guardarPreferencia("descanso", null);
  pintar();
}

export const descansoActivo = () => !!fin;

export function iniciarTemporizador() {
  const g = preferencia("descanso", null);
  if (g?.fin > Date.now()) {
    ({ fin, total, siguiente } = g);
    programar();
  }
  pintar();
  $("#temporizador").addEventListener("click", (e) => {
    const b = e.target.closest("[data-temp]");
    if (!b) return;
    prepararAudio();
    if (b.dataset.temp === "saltar") detener();
    else ajustarDescanso(Number(b.dataset.temp));
  });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
}
