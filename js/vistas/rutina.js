// Editor de la rutina: días, ejercicios, orden, series, rangos y descansos.
import { $, estado, guardar, pintar, toast, escapar, nuevoId, numero, decimal, reloj, COLORES, CARGAS, reordenarVivo } from "../nucleo.js";
import { ejercicioVacio } from "../rutina-inicial.js";

let diaSel = null;
let ejEditando = null; // { diaId, id | null }
let diaEditando = null; // id | null (nuevo)
let colorDia = COLORES[0];

const dia = () => estado.datos.dias.find((d) => d.id === diaSel) || estado.datos.dias[0] || null;

function rango(e) {
  if (e.alFallo || !e.repMax) return "al fallo";
  return e.repMin && e.repMin !== e.repMax ? `${e.repMin}–${e.repMax}` : `${e.repMax}`;
}

function pintarRutina() {
  const d = dia();
  diaSel = d?.id || null;
  $("#rutina-dias").innerHTML = estado.datos.dias
    .map((x) => `<button type="button" class="pildora" data-dia-sel="${x.id}" aria-pressed="${x.id === diaSel}" style="--color:${x.color}">${escapar(x.nombre)}</button>`)
    .join("");
  if (!d) {
    $("#rutina-dia").innerHTML = `<p class="vacio">No tienes días. Crea uno con “+ Día”.</p>`;
    return;
  }
  const filas = d.ejercicios.map((e, i) => `
    <div class="fila-rutina ${e.superserie && i < d.ejercicios.length - 1 ? "con-super" : ""}" data-i="${i}" data-mv-id="${e.id}">
      <div class="orden">
        <button type="button" class="boton boton-icono fantasma" data-mover="-1" ${i === 0 ? "disabled" : ""} aria-label="Subir">↑</button>
        <button type="button" class="boton boton-icono fantasma" data-mover="1" ${i === d.ejercicios.length - 1 ? "disabled" : ""} aria-label="Bajar">↓</button>
      </div>
      <button type="button" class="fila-rutina-texto" data-editar-ej="${e.id}">
        <b>${escapar(e.nombre)}</b>
        <span>${e.series} × ${rango(e)}${e.porLado ? " por lado" : ""} · ${reloj(e.descanso || 90)} · ${escapar(CARGAS[e.carga])}${e.pesoInicial ? ` · empieza en ${decimal(e.pesoInicial, 2)} kg` : ""}${e.superserie && i < d.ejercicios.length - 1 ? " · superserie con el siguiente" : ""}${e.opcional ? " · opcional" : ""}</span>
      </button>
    </div>`).join("");
  $("#rutina-dia").innerHTML = `
    <div class="rutina-dia-cabeza mv-fijo">
      <h3><span class="punto-dia" style="background:${d.color}"></span>${escapar(d.nombre)}</h3>
      <span class="contador">${d.ejercicios.length} ejercicios · ${d.ejercicios.reduce((a, e) => a + (e.opcional ? 0 : e.series), 0)} series</span>
      <div class="espaciador"></div>
      <button type="button" class="boton" id="boton-editar-dia">Renombrar o borrar</button>
    </div>
    <div class="lista-rutina">${filas || `<p class="vacio">Este día no tiene ejercicios.</p>`}</div>
    <div class="botones-fila"><button type="button" class="boton primario" id="boton-nuevo-ej">+ Ejercicio</button></div>
    <p class="ayuda-chica">Los cambios valen desde el próximo entrenamiento. El historial de un ejercicio se conserva aunque lo borres.</p>`;
}

export function abrirRutina(diaId = null) {
  if (diaId) diaSel = diaId;
  pintarRutina();
  const dlg = $("#dialogo-rutina");
  if (!dlg.open) dlg.showModal();
}

function abrirEjercicio(id = null) {
  const d = dia();
  if (!d) return;
  const e = id ? d.ejercicios.find((x) => x.id === id) : ejercicioVacio(null);
  ejEditando = { diaId: d.id, id };
  const f = $("#form-ejercicio");
  f.reset();
  $("#titulo-ejercicio").textContent = id ? "Editar ejercicio" : `Nuevo ejercicio · ${d.nombre}`;
  $("#error-ejercicio").textContent = "";
  $("#boton-borrar-ejercicio").classList.toggle("oculto", !id);
  f.nombre.value = e.nombre;
  f.series.value = e.series;
  f.repMin.value = e.repMin ?? "";
  f.repMax.value = e.repMax ?? "";
  f.descanso.value = String(e.descanso || 90);
  if (!f.descanso.value) f.descanso.value = "90";
  f.carga.value = e.carga || "dos";
  f.pesoInicial.value = e.pesoInicial ? decimal(e.pesoInicial, 2) : "";
  f.alFallo.checked = !!e.alFallo;
  f.superserie.checked = !!e.superserie;
  f.porLado.checked = !!e.porLado;
  f.opcional.checked = !!e.opcional;
  f.nota.value = e.nota || "";
  actualizarFallo();
  $("#dialogo-ejercicio").showModal();
  if (!id) f.nombre.focus();
}

function actualizarFallo() {
  const f = $("#form-ejercicio");
  f.repMin.disabled = f.alFallo.checked;
  f.repMax.disabled = f.alFallo.checked;
}

function abrirDia(id = null) {
  diaEditando = id;
  const d = id ? estado.datos.dias.find((x) => x.id === id) : null;
  const f = $("#form-dia");
  f.reset();
  $("#titulo-dia").textContent = d ? "Editar día" : "Nuevo día";
  $("#error-dia").textContent = "";
  $("#boton-borrar-dia").classList.toggle("oculto", !d);
  f.nombre.value = d?.nombre || "";
  colorDia = d?.color || COLORES[(estado.datos.dias.length * 3) % COLORES.length];
  pintarColores();
  $("#dialogo-dia").showModal();
  f.nombre.focus();
}

function pintarColores() {
  $("#colores-dia").innerHTML = COLORES.map(
    (c) => `<button type="button" class="color-opcion" data-color="${c}" style="background:${c}" aria-pressed="${c === colorDia}" aria-label="Color ${c}"></button>`
  ).join("");
}

export function iniciarRutina() {
  $("#dialogo-rutina").addEventListener("click", (ev) => {
    const sel = ev.target.closest("[data-dia-sel]");
    if (sel) { diaSel = sel.dataset.diaSel; pintarRutina(); return; }
    const mover = ev.target.closest("[data-mover]");
    if (mover) {
      const d = dia();
      const i = Number(mover.closest(".fila-rutina").dataset.i);
      const j = i + Number(mover.dataset.mover);
      if (j < 0 || j >= d.ejercicios.length) return;
      [d.ejercicios[i], d.ejercicios[j]] = [d.ejercicios[j], d.ejercicios[i]];
      guardar();
      reordenarVivo("#rutina-dia .lista-rutina", pintarRutina);
      pintar();
      // Que el foco siga en el botón que tocaste, ahora en la fila que se movió.
      $(`#rutina-dia .fila-rutina[data-i="${j}"] [data-mover="${mover.dataset.mover}"]:not(:disabled)`)?.focus();
      return;
    }
    const ed = ev.target.closest("[data-editar-ej]");
    if (ed) { abrirEjercicio(ed.dataset.editarEj); return; }
    if (ev.target.closest("#boton-nuevo-ej")) { abrirEjercicio(null); return; }
    if (ev.target.closest("#boton-editar-dia")) { abrirDia(dia()?.id); return; }
  });
  $("#boton-nuevo-dia").addEventListener("click", () => abrirDia(null));

  $("#form-ejercicio").alFallo.addEventListener("change", actualizarFallo);

  $("#form-ejercicio").addEventListener("submit", (ev) => {
    const f = ev.target;
    const nombre = f.nombre.value.trim();
    const series = Number(f.series.value);
    const repMin = f.alFallo.checked ? null : numero(f.repMin.value);
    const repMax = f.alFallo.checked ? null : numero(f.repMax.value);
    const pesoInicial = numero(f.pesoInicial.value);
    const error = (t) => { ev.preventDefault(); $("#error-ejercicio").textContent = t; };
    if (!nombre) return error("Ponle nombre.");
    if (!(series >= 1 && series <= 10)) return error("Las series van de 1 a 10.");
    if (!f.alFallo.checked) {
      if (!(repMax >= 1)) return error("Escribe las repeticiones máximas (o marca “al fallo”).");
      if (repMin !== null && !(repMin >= 1 && repMin <= repMax)) return error("Las reps mínimas no pueden ser más que las máximas.");
    }
    if (Number.isNaN(pesoInicial) || (pesoInicial !== null && pesoInicial < 0)) return error("Revisa el peso inicial.");
    const d = estado.datos.dias.find((x) => x.id === ejEditando.diaId);
    const valores = {
      nombre, series, repMin: repMin ?? (f.alFallo.checked ? null : repMax), repMax,
      descanso: Number(f.descanso.value) || 90, carga: f.carga.value, pesoInicial,
      alFallo: f.alFallo.checked, superserie: f.superserie.checked, porLado: f.porLado.checked,
      opcional: f.opcional.checked, nota: f.nota.value.trim(),
    };
    if (ejEditando.id) Object.assign(d.ejercicios.find((x) => x.id === ejEditando.id), valores);
    else d.ejercicios.push({ ...ejercicioVacio(nuevoId()), ...valores });
    guardar();
    pintarRutina();
    pintar();
  });

  $("#boton-borrar-ejercicio").addEventListener("click", () => {
    const d = estado.datos.dias.find((x) => x.id === ejEditando.diaId);
    const e = d?.ejercicios.find((x) => x.id === ejEditando.id);
    if (!e || !confirm(`¿Quitar “${e.nombre}” de ${d.nombre}? Su historial y sus gráficas se conservan.`)) return;
    d.ejercicios = d.ejercicios.filter((x) => x.id !== e.id);
    guardar();
    $("#dialogo-ejercicio").close();
    pintarRutina();
    pintar();
    toast(`Quitaste ${e.nombre}`);
  });

  $("#colores-dia").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-color]");
    if (!b) return;
    colorDia = b.dataset.color;
    pintarColores();
  });

  $("#form-dia").addEventListener("submit", (ev) => {
    const nombre = ev.target.nombre.value.trim();
    const repetido = estado.datos.dias.some((d) => d.nombre.toLowerCase() === nombre.toLowerCase() && d.id !== diaEditando);
    if (!nombre || repetido) {
      ev.preventDefault();
      $("#error-dia").textContent = nombre ? "Ya tienes un día con ese nombre." : "Ponle nombre.";
      return;
    }
    if (diaEditando) Object.assign(estado.datos.dias.find((d) => d.id === diaEditando), { nombre, color: colorDia });
    else {
      const nuevo = { id: nuevoId(), nombre, color: colorDia, ejercicios: [] };
      estado.datos.dias.push(nuevo);
      diaSel = nuevo.id;
    }
    guardar();
    pintarRutina();
    pintar();
  });

  $("#boton-borrar-dia").addEventListener("click", () => {
    const d = estado.datos.dias.find((x) => x.id === diaEditando);
    if (!d || !confirm(`¿Borrar el día ${d.nombre} con sus ${d.ejercicios.length} ejercicios? Los entrenamientos que ya hiciste se conservan.`)) return;
    estado.datos.dias = estado.datos.dias.filter((x) => x.id !== d.id);
    diaSel = null;
    guardar();
    $("#dialogo-dia").close();
    pintarRutina();
    pintar();
    toast(`Borraste el día ${d.nombre}`);
  });
}
