// Pestaña Cuerpo: peso corporal y medidas con su gráfica en el tiempo.
import { $, estado, guardar, pintar, toast, escapar, nuevoId, numero, decimal, hoyISO, fechaCorta, fechaRelativa, antesDeCambio, preferencia, guardarPreferencia, MEDIDAS } from "../nucleo.js";
import { mediaMovil, cambio, sumarDias } from "../calculos.js";
import { montarGrafica } from "../componentes/grafica.js";

let medidaSel = preferencia("cuerpoMedida", "peso");
let editando = null;

const info = (clave) => MEDIDAS.find((m) => m.clave === clave);
const puntos = (clave) => estado.datos.cuerpo.filter((m) => Number.isFinite(m[clave])).map((m) => ({ fecha: m.fecha, valor: m[clave] })).sort((a, b) => a.fecha.localeCompare(b.fecha));
const conSigno = (n, unidad) => (n === 0 ? `0 ${unidad}` : `${n > 0 ? "+" : "−"}${decimal(Math.abs(n), 1)} ${unidad}`);

function tile(titulo, valor, detalle) {
  return `<div class="tarjeta-dato"><span class="titulo">${escapar(titulo)}</span><span class="valor">${valor}</span><span class="detalle">${detalle}</span></div>`;
}

export function pintarCuerpo() {
  const d = estado.datos;
  const v = $("#vista-cuerpo");
  const pesos = puntos("peso");
  const conDatos = MEDIDAS.filter((m) => m.clave === "peso" || puntos(m.clave).length);
  if (!conDatos.some((m) => m.clave === medidaSel)) medidaSel = "peso";
  const sel = info(medidaSel);
  const serie = puntos(medidaSel);

  const ultimo = pesos.at(-1);
  const media7 = pesos.length ? mediaMovil(pesos).at(-1) : null;
  const cSerie = cambio(serie);
  const mes = cambio(pesos.filter((p) => p.fecha >= sumarDias(hoyISO(), -30)));
  const cint = puntos("cintura");
  const cCint = cambio(cint);

  const tiles = [
    tile("Peso", ultimo ? `${decimal(ultimo.valor, 1)} kg` : "—", ultimo ? escapar(fechaRelativa(ultimo.fecha)) : "sin mediciones"),
    tile("Promedio 7 días", media7 ? `${decimal(media7.valor, 1)} kg` : "—", "suaviza los cambios del día a día"),
    tile("Últimos 30 días", mes ? conSigno(mes.diferencia, "kg") : "—", mes ? `desde ${escapar(fechaCorta(mes.desde.fecha))}` : "necesita 2 mediciones"),
    tile("Cintura", cint.length ? `${decimal(cint.at(-1).valor, 1)} cm` : "—", cCint ? `${conSigno(cCint.diferencia, "cm")} desde el inicio` : cint.length ? escapar(fechaRelativa(cint.at(-1).fecha)) : "sin mediciones"),
  ];

  const lista = [...d.cuerpo].sort((a, b) => b.fecha.localeCompare(a.fecha)).map((m) => {
    const partes = MEDIDAS.filter((x) => Number.isFinite(m[x.clave])).map((x) => `${x.clave === "peso" ? "" : `${x.nombre.toLowerCase()} `}${decimal(m[x.clave], 1)} ${x.unidad}`);
    return `<button class="fila-medicion mv-aparece" data-medicion="${m.id}"><span class="fila-historial-fecha">${escapar(fechaCorta(m.fecha))}</span><span>${escapar(partes.join(" · "))}</span></button>`;
  }).join("");

  v.innerHTML = `
    <div class="cabeza"><h1>Cuerpo</h1><div class="espaciador"></div><button class="boton primario" data-acc-cuerpo="nueva">+ Medición</button></div>
    <div class="resumen">${tiles.join("")}</div>
    <div class="controles-progreso">
      <div class="segmentado desplazable" id="cuerpo-medida">${conDatos.map((m) => `<button type="button" data-medida="${m.clave}" aria-pressed="${m.clave === medidaSel}">${escapar(m.nombre.replace(" corporal", ""))}</button>`).join("")}</div>
    </div>
    <figure class="grafica" id="cuerpo-grafica"></figure>
    ${cSerie ? `<p class="ayuda-chica">${escapar(sel.nombre)}: ${conSigno(cSerie.diferencia, sel.unidad)} desde el ${escapar(fechaCorta(serie[0].fecha))}.${medidaSel === "peso" ? " Fíjate más en la línea del promedio que en cada punto: el peso sube y baja con el agua y la comida del día." : ""}</p>` : ""}
    <h2 class="titulo-seccion">Mediciones <span class="contador">${d.cuerpo.length}</span></h2>
    <div class="lista-historial">${lista || `<p class="vacio">Anota tu primera medición con “+ Medición”.</p>`}</div>`;

  montarGrafica($("#cuerpo-grafica"), serie, {
    suave: medidaSel === "peso" && serie.length > 2 ? mediaMovil(serie) : null,
    formato: (x) => `${decimal(x, 1)} ${sel.unidad}`,
    etiqueta: sel.nombre,
    etiquetaSuave: medidaSel === "peso" && serie.length > 2 ? "Promedio 7 días" : "",
  });
}

function abrirMedicion(id = null) {
  editando = id;
  const m = id ? estado.datos.cuerpo.find((x) => x.id === id) : null;
  const f = $("#form-medicion");
  f.reset();
  $("#titulo-medicion").textContent = m ? "Editar medición" : "Nueva medición";
  $("#error-medicion").textContent = "";
  $("#boton-borrar-medicion").classList.toggle("oculto", !m);
  f.fecha.value = m?.fecha || hoyISO();
  f.fecha.max = hoyISO();
  $("#campos-medicion").innerHTML = MEDIDAS.map((x) => `
    <label class="campo"><span>${escapar(x.nombre)} (${x.unidad})</span>
      <input type="text" name="${x.clave}" inputmode="decimal" autocomplete="off" value="${m && Number.isFinite(m[x.clave]) ? decimal(m[x.clave], 2) : ""}"></label>`).join("");
  $("#dialogo-medicion").showModal();
}

export function iniciarCuerpo() {
  const v = $("#vista-cuerpo");
  v.addEventListener("click", (e) => {
    if (e.target.closest('[data-acc-cuerpo="nueva"]')) { abrirMedicion(); return; }
    const b = e.target.closest("[data-medida]");
    if (b) { medidaSel = b.dataset.medida; guardarPreferencia("cuerpoMedida", medidaSel); pintarCuerpo(); return; }
    const m = e.target.closest("[data-medicion]");
    if (m) abrirMedicion(m.dataset.medicion);
  });

  $("#form-medicion").addEventListener("submit", (ev) => {
    const f = ev.target;
    const valores = {};
    for (const x of MEDIDAS) {
      const n = numero(f[x.clave].value);
      if (Number.isNaN(n) || (n !== null && n <= 0)) {
        ev.preventDefault();
        $("#error-medicion").textContent = `Revisa ${x.nombre.toLowerCase()}.`;
        return;
      }
      valores[x.clave] = n;
    }
    if (!Object.values(valores).some((n) => n !== null)) {
      ev.preventDefault();
      $("#error-medicion").textContent = "Escribe al menos una medida.";
      return;
    }
    const limpio = Object.fromEntries(Object.entries(valores).filter(([, n]) => n !== null));
    if (editando) {
      const m = estado.datos.cuerpo.find((x) => x.id === editando);
      for (const x of MEDIDAS) delete m[x.clave];
      Object.assign(m, { fecha: f.fecha.value, ...limpio });
    } else estado.datos.cuerpo.push({ id: nuevoId(), fecha: f.fecha.value, ...limpio });
    guardar();
    pintar();
  });

  $("#boton-borrar-medicion").addEventListener("click", () => {
    if (!editando || !confirm("¿Borrar esta medición?")) return;
    antesDeCambio();
    estado.datos.cuerpo = estado.datos.cuerpo.filter((x) => x.id !== editando);
    guardar({ deshacible: true });
    $("#dialogo-medicion").close();
    pintar();
    toast("Borraste la medición", { deshacer: true });
  });
}
