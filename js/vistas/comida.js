// Pestaña Comida: calorías y proteína del día contra tu meta, alimentos guardados, comidas guardadas y resumen semanal.
import { $, estado, guardar, pintar, toast, escapar, nuevoId, numero, decimal, hoyISO, fechaCorta, antesDeCambio, reordenarVivo } from "../nucleo.js";
import { nutrientes, totalesDia, resumenSemanaComida, alimentosFrecuentes, sumarDias, mediaMovil } from "../calculos.js";
import { MOMENTOS } from "../alimentos-iniciales.js";

let fecha = hoyISO();
let dialogo = null; // { momento, editando: id de la comida | null, alimentoId, pestana }
let alimentoEditando = null; // id | null (nuevo)
let modoAlimento = "gramos";
let volverAComida = false; // al crear un alimento desde "Agregar", regresa a ese diálogo

const d = () => estado.datos;
const buscarAlimento = (id) => d().alimentos.find((a) => a.id === id) || null;
const kcalTxt = (n) => `${Math.round(n).toLocaleString("es-CO")} kcal`;
const protTxt = (n) => `${decimal(n, 1)} g`;
// Alimentos por 100 g (modo "gramos"), por 100 ml (modo "ml": leche, jugos, bebidas) o por unidad.
const medida = (modo) => (modo === "ml" ? "ml" : "g");

function cantidadTxt(c) {
  if (c.modo === "unidad") {
    const u = c.unidad || "unidad";
    return `${decimal(c.cantidad, 2)} ${c.cantidad === 1 ? u : plural(u)}`;
  }
  return `${decimal(c.cantidad, 0)} ${medida(c.modo)}`;
}
function plural(u) {
  if (/[aeiouáéó]$/i.test(u)) return `${u}s`;
  if (/ón$/i.test(u)) return `${u.slice(0, -2)}ones`;
  return `${u}es`;
}
function porTxt(a) {
  return a.modo === "unidad" ? `${kcalTxt(a.kcal)} · ${protTxt(a.proteina)} por ${a.unidad || "unidad"}` : `${kcalTxt(a.kcal)} · ${protTxt(a.proteina)} por 100 ${medida(a.modo)}`;
}

// ---------- pintar ----------
function medidor(titulo, valor, meta, formato, unidad) {
  if (!meta) {
    return `<div class="medidor"><div class="medidor-cabeza"><span>${titulo}</span><b>${formato(valor)}</b></div>
      <div class="medidor-pista"><span class="mv-llena" style="width:0"></span></div><div class="medidor-pie"><button class="enlace" data-c="metas">Ponte una meta</button></div></div>`;
  }
  const pct = Math.min(100, (valor / meta) * 100);
  const resta = meta - valor;
  const pasado = resta < 0;
  const pie = unidad === "kcal"
    ? pasado ? `${kcalTxt(-resta)} por encima` : `quedan ${kcalTxt(resta)}`
    : pasado || resta === 0 ? "¡meta cumplida!" : `faltan ${protTxt(resta)}`;
  return `<div class="medidor ${pasado ? (unidad === "kcal" ? "excedido" : "cumplido") : ""}">
    <div class="medidor-cabeza"><span>${titulo}</span><b>${formato(valor)}</b><span class="de-meta">/ ${formato(meta)}</span></div>
    <div class="medidor-pista"><span class="mv-llena" style="width:${pct}%"></span></div>
    <div class="medidor-pie">${pie}</div></div>`;
}

export function pintarComida() {
  const datos = d();
  const a = datos.ajustes;
  const hoy = hoyISO();
  if (fecha > hoy) fecha = hoy;
  const t = totalesDia(datos.comidas, fecha);
  const etiquetaDia = fecha === hoy ? "Hoy" : fecha === sumarDias(hoy, -1) ? "Ayer" : "";

  const secciones = MOMENTOS.map((m) => {
    const pm = t.porMomento[m.clave];
    const items = pm.items.map((c) => `
      <div class="item-comida" data-mv-id="${c.id}">
        <button type="button" class="item-comida-texto" data-editar-comida="${c.id}">
          <span class="item-nombre">${escapar(c.nombre)}</span>
          <span class="item-cantidad">${escapar(cantidadTxt(c))}</span>
        </button>
        <span class="item-valores">${kcalTxt(c.kcal)}<small>${protTxt(c.proteina)}</small></span>
        <button type="button" class="boton boton-icono fantasma" data-borrar-comida="${c.id}" aria-label="Quitar ${escapar(c.nombre)}">×</button>
      </div>`).join("");
    return `<section class="momento" data-momento="${m.clave}">
      <div class="momento-cabeza" data-mv-id="cabeza">
        <h3>${m.nombre}</h3>
        ${pm.items.length ? `<span class="momento-total">${kcalTxt(pm.kcal)} · ${protTxt(pm.proteina)}</span>` : ""}
        <div class="espaciador"></div>
        <button type="button" class="boton" data-c="agregar" data-momento="${m.clave}">+ Agregar</button>
      </div>
      ${items}
      ${pm.items.length > 1 ? `<button type="button" class="enlace guardar-plantilla" data-mv-id="plantilla" data-c="guardar-plantilla" data-momento="${m.clave}">Guardar como comida para repetirla</button>` : ""}
    </section>`;
  }).join("");

  // Últimos 7 días
  const s = resumenSemanaComida(datos.comidas, { hoy, metaKcal: a.metaKcal, metaProteina: a.metaProteina });
  const maxK = Math.max(a.metaKcal || 0, ...s.dias.map((x) => x.kcal), 1);
  const barras = s.dias.map((x) => {
    const alto = Math.round((x.kcal / maxK) * 90);
    const clase = !x.anotado ? "vacio-dia" : a.metaKcal && x.kcal > a.metaKcal ? "excedido" : "ok";
    const protOk = a.metaProteina && x.proteina >= a.metaProteina;
    return `<button type="button" class="barra-dia ${clase} ${x.fecha === fecha ? "actual" : ""}" data-ir-fecha="${x.fecha}" title="${escapar(fechaCorta(x.fecha))}: ${x.anotado ? `${kcalTxt(x.kcal)}, ${protTxt(x.proteina)}` : "sin anotar"}">
      <span class="barra-valor">${x.anotado ? Math.round(x.kcal) : ""}</span>
      <span class="barra-relleno mv-llena" style="height:${alto}px"></span>
      <span class="barra-etiqueta">${escapar(fechaCorta(x.fecha).split(" ")[0])}<i class="${protOk ? "prot-ok" : ""}">${x.anotado ? `${Math.round(x.proteina)} g` : "·"}</i></span>
    </button>`;
  }).join("");
  const linea = a.metaKcal ? `<span class="linea-meta" style="--meta:${Math.round(30 + (a.metaKcal / maxK) * 90)}px" title="Meta: ${kcalTxt(a.metaKcal)}"></span>` : "";

  const vacioDia = t.registros === 0;
  const ayer = sumarDias(fecha, -1);
  const hayAyer = datos.comidas.some((c) => c.fecha === ayer);

  $("#vista-comida").innerHTML = `
    <div class="cabeza"><h1>Comida</h1><div class="espaciador"></div>
      <button class="boton" data-c="mis-alimentos">Mis alimentos</button>
      <button class="boton" data-c="metas">Metas</button></div>
    <div class="nav-dia">
      <button class="boton boton-icono" data-dia-comida="-1" aria-label="Día anterior">‹</button>
      <div class="nav-dia-texto"><b>${etiquetaDia ? `${etiquetaDia} · ` : ""}${escapar(fechaCorta(fecha))}</b></div>
      <button class="boton boton-icono" data-dia-comida="1" aria-label="Día siguiente" ${fecha >= hoy ? "disabled" : ""}>›</button>
      ${fecha !== hoy ? `<button class="boton" data-dia-comida="hoy">Hoy</button>` : ""}
    </div>
    <div class="medidores">
      ${medidor("Calorías", t.kcal, a.metaKcal, kcalTxt, "kcal")}
      ${medidor("Proteína", t.proteina, a.metaProteina, protTxt, "g")}
    </div>
    ${vacioDia && hayAyer ? `<div class="aviso"><p>No has anotado nada este día.</p><button class="boton" data-c="copiar-ayer">Copiar lo del día anterior</button></div>` : ""}
    ${secciones}
    <h2 class="titulo-seccion">Últimos 7 días</h2>
    <div class="resumen">
      <div class="tarjeta-dato"><span class="titulo">Promedio de calorías</span><span class="valor">${s.promedioKcal === null ? "—" : kcalTxt(s.promedioKcal)}</span><span class="detalle">${a.metaKcal && s.diasAnotados ? `${s.diasDentroKcal} de ${s.diasAnotados} días dentro de la meta` : "de los días anotados"}</span></div>
      <div class="tarjeta-dato"><span class="titulo">Promedio de proteína</span><span class="valor">${s.promedioProteina === null ? "—" : protTxt(s.promedioProteina)}</span><span class="detalle">${a.metaProteina && s.diasAnotados ? `${s.diasMetaProteina} de ${s.diasAnotados} días con la meta` : "de los días anotados"}</span></div>
      <div class="tarjeta-dato"><span class="titulo">Días anotados</span><span class="valor">${s.diasAnotados} / 7</span><span class="detalle">los promedios solo cuentan estos</span></div>
      ${tarjetaPeso()}
    </div>
    <section class="panel">
      <div class="barras-semanas barras-comida">${barras}${linea}</div>
      <p class="ayuda-chica">Barras: calorías de cada día${a.metaKcal ? "; la línea punteada es tu meta" : ""}. Abajo, los gramos de proteína${a.metaProteina ? " (en verde si llegaste a la meta)" : ""}. Toca un día para verlo.</p>
    </section>`;
}

// El peso va con la comida: si comes menos, ¿baja? Usa las mediciones de la pestaña Cuerpo.
function tarjetaPeso() {
  const pesos = d().cuerpo.filter((m) => Number.isFinite(m.peso)).map((m) => ({ fecha: m.fecha, valor: m.peso })).sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (!pesos.length) return `<div class="tarjeta-dato"><span class="titulo">Peso (prom. 7 días)</span><span class="valor">—</span><span class="detalle">anótalo en Cuerpo</span></div>`;
  const m = mediaMovil(pesos);
  const ultimo = m.at(-1);
  const antes = m.filter((p) => p.fecha <= sumarDias(ultimo.fecha, -7)).at(-1);
  const dif = antes ? ultimo.valor - antes.valor : null;
  return `<div class="tarjeta-dato"><span class="titulo">Peso (prom. 7 días)</span><span class="valor">${decimal(ultimo.valor, 1)} kg</span>
    <span class="detalle">${dif === null ? "necesita más de una semana de datos" : `${dif > 0 ? "+" : dif < 0 ? "−" : ""}${decimal(Math.abs(dif), 1)} kg vs. hace una semana`}</span></div>`;
}

// ---------- diálogo de agregar / editar ----------
function abrirAgregar(momento) {
  dialogo = { momento, editando: null, alimentoId: null, pestana: "alimentos" };
  const nombre = MOMENTOS.find((m) => m.clave === momento)?.nombre || "";
  $("#titulo-comida").textContent = `Agregar a ${nombre.toLowerCase()}`;
  $("#buscar-alimento").value = "";
  $("#boton-borrar-comida").classList.add("oculto");
  $("#boton-ok-comida").textContent = "Agregar";
  pintarDialogo();
  $("#dialogo-comida").showModal();
}

function abrirEditar(id) {
  const c = d().comidas.find((x) => x.id === id);
  if (!c) return;
  dialogo = { momento: c.momento, editando: id, alimentoId: c.alimentoId, pestana: "alimentos" };
  $("#titulo-comida").textContent = "Editar";
  $("#boton-borrar-comida").classList.remove("oculto");
  $("#boton-ok-comida").textContent = "Guardar";
  pintarDialogo(c.cantidad);
  $("#dialogo-comida").showModal();
}

// Al editar algo ya anotado: si el alimento cambió de forma (por unidad → por gramos o ml) o ya no existe,
// se usan los valores que quedaron guardados ese día.
function alimentoDelDialogo() {
  const a = dialogo?.alimentoId ? buscarAlimento(dialogo.alimentoId) : null;
  const c = dialogo?.editando ? d().comidas.find((x) => x.id === dialogo.editando) : null;
  if (!c || (a && a.modo === c.modo)) return a;
  const base = c.modo === "unidad" ? 1 : 100;
  return {
    id: c.alimentoId, nombre: c.nombre, modo: c.modo, unidad: c.unidad, porcion: c.cantidad, desdeRegistro: true,
    kcal: (c.kcal / c.cantidad) * base, proteina: (c.proteina / c.cantidad) * base,
  };
}

function pintarDialogo(cantidadInicial = null) {
  const elegido = alimentoDelDialogo();
  const enCantidad = !!elegido || !!dialogo.editando;
  $("#comida-pestanas").classList.toggle("oculto", enCantidad || !!dialogo.editando);
  for (const b of $("#comida-pestanas").children) b.setAttribute("aria-pressed", String(b.dataset.pestana === dialogo.pestana));
  $("#comida-buscar").classList.toggle("oculto", enCantidad || dialogo.pestana !== "alimentos");
  $("#comida-plantillas").classList.toggle("oculto", enCantidad || dialogo.pestana !== "plantillas");
  $("#comida-cantidad").classList.toggle("oculto", !enCantidad);
  $("#boton-ok-comida").classList.toggle("oculto", !enCantidad);
  $("#error-comida").textContent = "";
  if (!enCantidad) {
    if (dialogo.pestana === "alimentos") pintarLista();
    else pintarPlantillas();
    return;
  }
  const a = elegido;
  $("#elegido-nombre").textContent = a.nombre;
  $("#elegido-info").textContent = a.desdeRegistro ? "(con los valores guardados ese día)" : porTxt(a);
  $('[data-c="cambiar-alimento"]').classList.toggle("oculto", !!dialogo.editando);
  $("#etiqueta-cantidad").textContent = a.modo === "unidad" ? `Cantidad (${plural(a.unidad || "unidad")})` : `Cantidad (${medida(a.modo)})`;
  const inp = $("#cantidad-comida");
  inp.value = decimal(cantidadInicial ?? a.porcion ?? (a.modo === "unidad" ? 1 : 100), 2);
  const sugeridas = a.modo === "unidad" ? [0.5, 1, 2, 3, 4] : a.modo === "ml" ? [100, 200, 250, 300, 500] : [30, 50, 100, 150, 200, 250];
  const opciones = [...new Set([a.porcion, ...sugeridas].filter((x) => x > 0))].sort((x, y) => x - y);
  $("#chips-cantidad").innerHTML = opciones.map((x) => `<button type="button" class="chip" data-cantidad="${x}">${decimal(x, 2)}${a.modo === "unidad" ? "" : ` ${medida(a.modo)}`}</button>`).join("");
  actualizarPrevia();
  setTimeout(() => { inp.focus(); inp.select(); }, 30);
}

function actualizarPrevia() {
  const a = alimentoDelDialogo();
  const n = numero($("#cantidad-comida").value);
  if (!a || !(n > 0)) { $("#previa-comida").textContent = ""; return; }
  const v = nutrientes(a, n);
  $("#previa-comida").innerHTML = `= <b>${kcalTxt(v.kcal)}</b> · <b>${protTxt(v.proteina)}</b> de proteína`;
}

function pintarLista() {
  const q = $("#buscar-alimento").value.trim().toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
  const lista = alimentosFrecuentes(d().alimentos, d().comidas, { desde: sumarDias(hoyISO(), -60) })
    .filter((a) => !q || a.nombre.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").includes(q));
  $("#lista-alimentos").innerHTML = lista.map((a) => `
    <button type="button" class="fila-elegir" data-elegir-alimento="${a.id}"><b>${escapar(a.nombre)}</b><span>${escapar(porTxt(a))}</span></button>`).join("")
    || `<p class="vacio">No hay alimentos con ese nombre. Créalo con “+ Alimento nuevo”.</p>`;
}

// El alimento de un ítem de comida guardada. Si no está entre tus alimentos (una receta que llegó de Alacena,
// o un alimento que borraste), se usan los valores que quedaron guardados con el ítem o, en comidas guardadas
// antes de la 0.4.4, los de la última vez que lo anotaste.
function alimentoDeItem(it) {
  const a = buscarAlimento(it.alimentoId);
  if (a) return a;
  if (it.nombre && it.modo) return { id: it.alimentoId, nombre: it.nombre, modo: it.modo, unidad: it.unidad, kcal: it.kcal || 0, proteina: it.proteina || 0 };
  const c = [...d().comidas].reverse().find((x) => x.alimentoId === it.alimentoId && x.cantidad > 0);
  return c ? fotoDeComida(c) : null;
}
function fotoDeComida(c) {
  const base = c.modo === "unidad" ? 1 : 100;
  return { id: c.alimentoId, nombre: c.nombre, modo: c.modo, unidad: c.unidad, kcal: ((c.kcal || 0) / c.cantidad) * base, proteina: ((c.proteina || 0) / c.cantidad) * base };
}

function totalPlantilla(p) {
  return p.items.reduce((t, it) => {
    const v = nutrientes(alimentoDeItem(it), it.cantidad);
    return { kcal: t.kcal + v.kcal, proteina: t.proteina + v.proteina };
  }, { kcal: 0, proteina: 0 });
}

function pintarPlantillas() {
  const ps = d().plantillas;
  $("#comida-plantillas").innerHTML = ps.length
    ? ps.map((p) => {
        const t = totalPlantilla(p);
        const nombres = p.items.map((it) => alimentoDeItem(it)?.nombre).filter(Boolean).join(", ");
        return `<div class="fila-plantilla">
          <button type="button" class="fila-elegir" data-usar-plantilla="${p.id}"><b>${escapar(p.nombre)}</b><span>${kcalTxt(t.kcal)} · ${protTxt(t.proteina)} — ${escapar(nombres)}</span></button>
          <button type="button" class="boton boton-icono fantasma" data-borrar-plantilla="${p.id}" aria-label="Borrar ${escapar(p.nombre)}">×</button>
        </div>`;
      }).join("")
    : `<p class="vacio">Aún no tienes comidas guardadas. Cuando anotes una comida con varios alimentos, toca “Guardar como comida para repetirla”.</p>`;
}

function agregarComida(alimento, cantidad, momento, fechaDestino = fecha) {
  const v = nutrientes(alimento, cantidad);
  d().comidas.push({
    id: nuevoId(), fecha: fechaDestino, momento, alimentoId: alimento.id, nombre: alimento.nombre,
    modo: alimento.modo, unidad: alimento.unidad, cantidad, kcal: v.kcal, proteina: v.proteina, creada: new Date().toISOString(),
  });
}

// ---------- alimentos ----------
function abrirAlimento(id = null, { desdeComida = false } = {}) {
  alimentoEditando = id;
  volverAComida = desdeComida;
  const a = id ? buscarAlimento(id) : null;
  const f = $("#form-alimento");
  f.reset();
  $("#titulo-alimento").textContent = a ? "Editar alimento" : "Alimento nuevo";
  $("#error-alimento").textContent = "";
  $("#boton-borrar-alimento").classList.toggle("oculto", !a);
  modoAlimento = a?.modo || "gramos";
  if (a) {
    f.nombre.value = a.nombre;
    f.unidad.value = a.modo === "unidad" ? a.unidad || "" : "";
    f.kcal.value = decimal(a.kcal, 1);
    f.proteina.value = decimal(a.proteina, 1);
    f.porcion.value = a.porcion ? decimal(a.porcion, 2) : "";
    f.nota.value = a.nota || "";
  } else if (desdeComida) f.nombre.value = $("#buscar-alimento").value.trim();
  pintarModoAlimento();
  if (desdeComida) $("#dialogo-comida").close();
  $("#dialogo-alimento").returnValue = "";
  $("#dialogo-alimento").showModal();
  if (!a) f.nombre.focus();
}

function pintarModoAlimento() {
  for (const b of $("#modo-alimento").children) b.setAttribute("aria-pressed", String(b.dataset.modo === modoAlimento));
  const unidad = modoAlimento === "unidad";
  $("#campo-unidad").classList.toggle("oculto", !unidad);
  const por = unidad ? `por ${$("#form-alimento").unidad.value.trim() || "unidad"}` : `por 100 ${medida(modoAlimento)}`;
  $("#etiqueta-kcal").textContent = `Calorías ${por}`;
  $("#etiqueta-proteina").textContent = `Proteína (g) ${por}`;
  $("#etiqueta-porcion").textContent = unidad ? "Lo que sueles comer (unidades)" : `Lo que sueles comer (${medida(modoAlimento)})`;
}

function pintarMisAlimentos() {
  const comidas = d().comidas;
  $("#lista-mis-alimentos").innerHTML = d().alimentos.map((a) => {
    const usos = comidas.filter((c) => c.alimentoId === a.id).length;
    return `<button type="button" class="fila-elegir" data-editar-alimento="${a.id}"><b>${escapar(a.nombre)}</b><span>${escapar(porTxt(a))}${usos ? ` · anotado ${usos} ${usos === 1 ? "vez" : "veces"}` : ""}${a.nota ? ` · ${escapar(a.nota)}` : ""}</span></button>`;
  }).join("") || `<p class="vacio">No tienes alimentos guardados.</p>`;
}

function abrirMetas() {
  const a = d().ajustes;
  const f = $("#form-metas");
  f.kcal.value = a.metaKcal ?? "";
  f.proteina.value = a.metaProteina ?? "";
  $("#error-metas").textContent = "";
  const pesos = d().cuerpo.filter((m) => Number.isFinite(m.peso)).sort((x, y) => x.fecha.localeCompare(y.fecha));
  const peso = pesos.at(-1)?.peso;
  $("#ayuda-metas").innerHTML = `Una referencia común para ganar o conservar músculo, también cuando comes menos para bajar grasa, es <b>1,6 a 2,2 g de proteína por kg</b> de peso al día${peso ? `: con tu último peso (${decimal(peso, 1)} kg) son unos <b>${Math.round(peso * 1.6)}–${Math.round(peso * 2.2)} g</b>` : ""}. Deja un campo vacío si no quieres esa meta.`;
  $("#dialogo-metas").showModal();
}

// ---------- eventos ----------
export function iniciarComida() {
  $("#vista-comida").addEventListener("click", (e) => {
    const nav = e.target.closest("[data-dia-comida]");
    if (nav) {
      const v = nav.dataset.diaComida;
      fecha = v === "hoy" ? hoyISO() : sumarDias(fecha, Number(v));
      pintarComida();
      return;
    }
    const ir = e.target.closest("[data-ir-fecha]");
    if (ir) { fecha = ir.dataset.irFecha; pintarComida(); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    const ed = e.target.closest("[data-editar-comida]");
    if (ed) { abrirEditar(ed.dataset.editarComida); return; }
    const br = e.target.closest("[data-borrar-comida]");
    if (br) {
      const c = d().comidas.find((x) => x.id === br.dataset.borrarComida);
      const momento = br.closest("[data-momento]")?.dataset.momento;
      antesDeCambio();
      d().comidas = d().comidas.filter((x) => x.id !== c.id);
      guardar({ deshacible: true });
      // Las demás filas de esa comida suben a su nuevo lugar (efecto 9).
      if (momento) reordenarVivo(`#vista-comida .momento[data-momento="${momento}"]`, pintar);
      else pintar();
      toast(`Quitaste ${c.nombre}`, { deshacer: true });
      return;
    }
    const b = e.target.closest("[data-c]");
    if (!b) return;
    switch (b.dataset.c) {
      case "agregar": abrirAgregar(b.dataset.momento); break;
      case "metas": abrirMetas(); break;
      case "mis-alimentos": pintarMisAlimentos(); $("#dialogo-alimentos").showModal(); break;
      case "copiar-ayer": {
        const ayer = sumarDias(fecha, -1);
        const delAyer = d().comidas.filter((c) => c.fecha === ayer);
        for (const c of delAyer) d().comidas.push({ ...c, id: nuevoId(), fecha, creada: new Date().toISOString() });
        guardar();
        pintar();
        toast(`Copiaste ${delAyer.length} alimento${delAyer.length === 1 ? "" : "s"} del día anterior`);
        break;
      }
      case "guardar-plantilla": {
        const items = d().comidas.filter((c) => c.fecha === fecha && c.momento === b.dataset.momento);
        const momento = MOMENTOS.find((m) => m.clave === b.dataset.momento)?.nombre || "Comida";
        const nombre = prompt("Nombre de esta comida (por ejemplo: Desayuno de siempre)", `${momento} de siempre`);
        if (!nombre?.trim()) return;
        d().plantillas.push({ id: nuevoId(), nombre: nombre.trim(), items: items.map((c) => {
          const it = { alimentoId: c.alimentoId, cantidad: c.cantidad };
          // Lo que no está entre tus alimentos (p. ej. una receta de Alacena) se guarda con sus valores.
          if (!buscarAlimento(c.alimentoId) && c.cantidad > 0) { const f = fotoDeComida(c); Object.assign(it, { nombre: f.nombre, modo: f.modo, unidad: f.unidad, kcal: f.kcal, proteina: f.proteina }); }
          return it;
        }) });
        guardar();
        toast(`Guardaste “${nombre.trim()}”. La encuentras en Agregar → Comidas guardadas.`);
        break;
      }
    }
  });

  // Diálogo de agregar
  const dlg = $("#dialogo-comida");
  dlg.addEventListener("click", (e) => {
    const p = e.target.closest("[data-pestana]");
    if (p) { dialogo.pestana = p.dataset.pestana; pintarDialogo(); return; }
    const el = e.target.closest("[data-elegir-alimento]");
    if (el) { dialogo.alimentoId = el.dataset.elegirAlimento; pintarDialogo(); return; }
    const ch = e.target.closest("[data-cantidad]");
    if (ch) { $("#cantidad-comida").value = decimal(Number(ch.dataset.cantidad), 2); actualizarPrevia(); return; }
    const up = e.target.closest("[data-usar-plantilla]");
    if (up) {
      const pl = d().plantillas.find((x) => x.id === up.dataset.usarPlantilla);
      let n = 0;
      for (const it of pl.items) {
        const a = alimentoDeItem(it);
        if (a) { agregarComida(a, it.cantidad, dialogo.momento); n++; }
      }
      guardar();
      dlg.close();
      pintar();
      toast(`Agregaste “${pl.nombre}” (${n} alimento${n === 1 ? "" : "s"})`);
      return;
    }
    const bp = e.target.closest("[data-borrar-plantilla]");
    if (bp) {
      const pl = d().plantillas.find((x) => x.id === bp.dataset.borrarPlantilla);
      if (!confirm(`¿Borrar la comida guardada “${pl.nombre}”? Lo que ya anotaste no cambia.`)) return;
      d().plantillas = d().plantillas.filter((x) => x.id !== pl.id);
      guardar();
      pintarPlantillas();
      return;
    }
    const b = e.target.closest("[data-c]");
    if (b?.dataset.c === "cambiar-alimento") { dialogo.alimentoId = null; pintarDialogo(); return; }
    if (b?.dataset.c === "nuevo-alimento") { abrirAlimento(null, { desdeComida: true }); return; }
  });
  $("#buscar-alimento").addEventListener("input", pintarLista);
  $("#buscar-alimento").addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    $("#lista-alimentos [data-elegir-alimento]")?.click();
  });
  $("#cantidad-comida").addEventListener("input", actualizarPrevia);

  $("#form-comida").addEventListener("submit", (e) => {
    const n = numero($("#cantidad-comida").value);
    if (!(n > 0) || n > 5000) { e.preventDefault(); $("#error-comida").textContent = "Escribe una cantidad válida."; return; }
    if (dialogo.editando) {
      const c = d().comidas.find((x) => x.id === dialogo.editando);
      Object.assign(c, { cantidad: n, ...nutrientes(alimentoDelDialogo(), n) });
    } else {
      const a = buscarAlimento(dialogo.alimentoId);
      if (!a) { e.preventDefault(); return; }
      agregarComida(a, n, dialogo.momento);
    }
    guardar();
    pintar();
  });

  $("#boton-borrar-comida").addEventListener("click", () => {
    const c = d().comidas.find((x) => x.id === dialogo.editando);
    if (!c) return;
    antesDeCambio();
    d().comidas = d().comidas.filter((x) => x.id !== c.id);
    guardar({ deshacible: true });
    dlg.close();
    pintar();
    toast(`Quitaste ${c.nombre}`, { deshacer: true });
  });

  // Alimentos
  $("#dialogo-alimentos").addEventListener("click", (e) => {
    const ed = e.target.closest("[data-editar-alimento]");
    if (ed) { $("#dialogo-alimentos").close(); abrirAlimento(ed.dataset.editarAlimento); return; }
    if (e.target.closest('[data-c="nuevo-alimento"]')) { $("#dialogo-alimentos").close(); abrirAlimento(null); }
  });
  $("#modo-alimento").addEventListener("click", (e) => {
    const b = e.target.closest("[data-modo]");
    if (!b) return;
    modoAlimento = b.dataset.modo;
    pintarModoAlimento();
  });
  $("#form-alimento").unidad.addEventListener("input", pintarModoAlimento);

  $("#form-alimento").addEventListener("submit", (e) => {
    const f = e.target;
    const nombre = f.nombre.value.trim();
    const kcal = numero(f.kcal.value);
    const proteina = numero(f.proteina.value);
    const porcion = numero(f.porcion.value);
    const error = (t) => { e.preventDefault(); $("#error-alimento").textContent = t; };
    if (!nombre) return error("Ponle nombre.");
    if (d().alimentos.some((a) => a.nombre.toLowerCase() === nombre.toLowerCase() && a.id !== alimentoEditando)) return error("Ya tienes un alimento con ese nombre.");
    if (kcal === null || Number.isNaN(kcal) || kcal < 0 || kcal > 2000) return error("Revisa las calorías.");
    if (proteina === null || Number.isNaN(proteina) || proteina < 0 || proteina > 200) return error("Revisa la proteína.");
    if (Number.isNaN(porcion) || (porcion !== null && porcion <= 0)) return error("Revisa lo que sueles comer.");
    const valores = {
      nombre, modo: modoAlimento, unidad: modoAlimento === "unidad" ? f.unidad.value.trim() || "unidad" : medida(modoAlimento),
      kcal, proteina, porcion: porcion ?? (modoAlimento === "unidad" ? 1 : 100), nota: f.nota.value.trim(),
    };
    let id = alimentoEditando;
    if (id) Object.assign(buscarAlimento(id), valores);
    else { id = nuevoId(); d().alimentos.push({ id, ...valores }); }
    d().alimentos.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
    guardar();
    pintar();
    if (volverAComida && dialogo) {
      // Regresa a "Agregar" con el alimento nuevo ya elegido.
      dialogo.alimentoId = id;
      setTimeout(() => { $("#dialogo-comida").showModal(); pintarDialogo(); }, 0);
    }
    volverAComida = false;
  });
  $("#dialogo-alimento").addEventListener("close", () => {
    if ($("#dialogo-alimento").returnValue !== "ok" && volverAComida && dialogo) {
      volverAComida = false;
      setTimeout(() => { $("#dialogo-comida").showModal(); pintarDialogo(); }, 0);
    }
  });

  $("#boton-borrar-alimento").addEventListener("click", () => {
    const a = buscarAlimento(alimentoEditando);
    if (!a || !confirm(`¿Borrar “${a.nombre}”? Lo que ya anotaste con él se conserva.`)) return;
    d().alimentos = d().alimentos.filter((x) => x.id !== a.id);
    for (const p of d().plantillas) p.items = p.items.filter((it) => it.alimentoId !== a.id);
    d().plantillas = d().plantillas.filter((p) => p.items.length);
    guardar();
    $("#dialogo-alimento").close();
    pintar();
    toast(`Borraste ${a.nombre}`);
  });

  $("#form-metas").addEventListener("submit", (e) => {
    const f = e.target;
    const k = numero(f.kcal.value);
    const p = numero(f.proteina.value);
    if (Number.isNaN(k) || (k !== null && (k < 800 || k > 6000))) { e.preventDefault(); $("#error-metas").textContent = "Las calorías van entre 800 y 6.000."; return; }
    if (Number.isNaN(p) || (p !== null && (p < 20 || p > 400))) { e.preventDefault(); $("#error-metas").textContent = "La proteína va entre 20 y 400 g."; return; }
    d().ajustes.metaKcal = k === null ? null : Math.round(k);
    d().ajustes.metaProteina = p === null ? null : Math.round(p);
    guardar();
    pintar();
  });
}
