// Cálculos de Gym (sin DOM, probados por separado): discos, progresión, 1RM, récords y constancia.

const EPS = 1e-6;
const redondear = (n) => Math.round(n * 100) / 100;

// ---------- 1RM estimado (Epley) ----------
export function e1RM(peso, reps) {
  if (!(peso > 0) || !(reps > 0)) return null;
  if (reps === 1) return peso;
  return redondear(peso * (1 + reps / 30));
}

// ---------- discos ----------
// opciones: { barra, discos: [{ kg, cantidad }], maxPorLado, carga: 'dos' | 'una' }
// Con dos mancuernas, cada lado de cada mancuerna recibe un cuarto de los discos; con una, la mitad.
function discosPorLado({ discos = [], carga = "dos" }) {
  const divisor = carga === "una" ? 2 : 4;
  return discos
    .filter((d) => d.kg > 0 && d.cantidad > 0)
    .map((d) => ({ kg: d.kg, max: Math.floor(d.cantidad / divisor) }))
    .filter((d) => d.max > 0)
    .sort((a, b) => b.kg - a.kg);
}

// Todas las combinaciones por lado → mapa peso total → la combinación con menos discos.
export function combinaciones(opciones) {
  const { barra = 0, maxPorLado = 5 } = opciones;
  const tipos = discosPorLado(opciones);
  const mapa = new Map();
  const recorrer = (i, lado, usados) => {
    if (i === tipos.length) {
      const total = redondear(barra + 2 * lado.reduce((s, k) => s + k, 0));
      const previo = mapa.get(total);
      if (!previo || lado.length < previo.length) mapa.set(total, [...lado]);
      return;
    }
    const t = tipos[i];
    for (let n = 0; n <= t.max && usados + n <= maxPorLado; n++) {
      recorrer(i + 1, [...lado, ...Array(n).fill(t.kg)], usados + n);
    }
  };
  recorrer(0, [], 0);
  return [...mapa.entries()].map(([peso, porLado]) => ({ peso, porLado })).sort((a, b) => a.peso - b.peso);
}

export const pesosPosibles = (opciones) => combinaciones(opciones).map((c) => c.peso);

// Qué poner en la mancuerna para un peso: el exacto si se puede, si no los más cercanos.
export function discosPara(objetivo, opciones) {
  const lista = combinaciones(opciones);
  const exacto = lista.find((c) => Math.abs(c.peso - objetivo) < EPS);
  if (exacto) return { exacto: true, ...exacto, abajo: null, arriba: null };
  const abajo = [...lista].reverse().find((c) => c.peso < objetivo) || null;
  const arriba = lista.find((c) => c.peso > objetivo) || null;
  return { exacto: false, peso: null, porLado: null, abajo, arriba };
}

export function siguientePeso(peso, opciones) {
  const p = pesosPosibles(opciones).find((x) => x > peso + EPS);
  if (p !== undefined) return p;
  return opciones?.discos?.length ? null : redondear(peso + 2.5);
}

export function pesoAnterior(peso, opciones) {
  const p = [...pesosPosibles(opciones)].reverse().find((x) => x < peso - EPS && x > 0);
  return p ?? null;
}

// ---------- historial de un ejercicio ----------
export const seriesHechas = (ejSesion) => (ejSesion?.series || []).filter((s) => s.hecha && s.reps > 0);

// Entradas { sesionId, fecha, series } de un ejercicio, de la más vieja a la más reciente.
export function historialEjercicio(sesiones, ejercicioId, { excluir = null } = {}) {
  const r = [];
  for (const s of sesiones) {
    if (s.id === excluir) continue;
    const e = (s.ejercicios || []).find((x) => x.ejercicioId === ejercicioId);
    const hechas = seriesHechas(e);
    if (hechas.length) r.push({ sesionId: s.id, fecha: s.fecha, inicio: s.inicio || "", series: hechas });
  }
  return r.sort((a, b) => (a.fecha + a.inicio).localeCompare(b.fecha + b.inicio));
}

const pesoDeTrabajo = (series) => Math.max(0, ...series.map((s) => s.peso || 0));

// La última vez que hiciste el ejercicio, o el punto de partida del Excel.
export function ultimaVez(sesiones, ejercicio, { excluir = null } = {}) {
  const h = historialEjercicio(sesiones, ejercicio.id, { excluir });
  if (h.length) {
    const u = h[h.length - 1];
    return { origen: "sesion", fecha: u.fecha, sesionId: u.sesionId, peso: pesoDeTrabajo(u.series), series: u.series };
  }
  if (ejercicio.base?.reps?.length) {
    return {
      origen: ejercicio.base.origen || "Excel",
      fecha: null,
      peso: ejercicio.base.peso ?? null,
      series: ejercicio.base.reps.map((reps) => ({ peso: ejercicio.base.peso ?? 0, reps, rir: null, hecha: true })),
    };
  }
  return null;
}

// ---------- progresión (doble progresión) ----------
// Devuelve { tipo, peso, texto }. tipo: empezar | subir | mantener | bajo | maximo | reps
export function sugerencia(ejercicio, ultima, opcionesDiscos) {
  const { repMin, repMax } = ejercicio;
  const corporal = ejercicio.carga === "corporal" || ejercicio.alFallo || !repMax;

  if (!ultima) {
    if (corporal) return { tipo: "empezar", peso: null, texto: ejercicio.alFallo ? "Cada serie hasta el fallo." : `Busca ${repMin}–${repMax} repeticiones por serie.` };
    if (ejercicio.pesoInicial) return { tipo: "empezar", peso: ejercicio.pesoInicial, texto: `Punto de partida: ${fmt(ejercicio.pesoInicial)} kg.` };
    return { tipo: "empezar", peso: null, texto: `Elige un peso con el que llegues a ${repMin}–${repMax} reps quedándote a 1–2 del fallo.` };
  }

  const reps = ultima.series.map((s) => s.reps);
  const total = reps.reduce((a, b) => a + b, 0);

  if (corporal) {
    const peso = ultima.peso > 0 ? ultima.peso : null;
    if (!ejercicio.alFallo && repMax && ultima.series.length >= ejercicio.series && reps.every((r) => r >= repMax)) {
      return { tipo: "subir", peso, texto: `Llegaste a ${repMax} en todas: bájalo más lento (3 s) o agrega peso.` };
    }
    return { tipo: "reps", peso, texto: `Supera tus ${total} repeticiones totales (${reps.join(", ")}).` };
  }

  const peso = ultima.peso;
  const completas = ultima.series.length >= ejercicio.series;
  if (completas && reps.every((r) => r >= repMax)) {
    const sig = siguientePeso(peso, { ...opcionesDiscos, carga: ejercicio.carga });
    if (sig === null) return { tipo: "maximo", peso, texto: `Llegaste a ${repMax}, pero ya es lo máximo con tus discos: sube reps o baja más lento.` };
    return { tipo: "subir", peso: sig, texto: `Llegaste a ${repMax} en todas las series: sube a ${fmt(sig)} kg.` };
  }
  if (reps.every((r) => r < repMin)) {
    const ant = pesoAnterior(peso, { ...opcionesDiscos, carga: ejercicio.carga });
    return {
      tipo: "bajo",
      peso,
      texto: `Quedaste por debajo de ${repMin}. Repite ${fmt(peso)} kg${ant ? `; si vuelve a pasar, baja a ${fmt(ant)} kg` : ""}.`,
    };
  }
  return { tipo: "mantener", peso, texto: `Mantén ${fmt(peso)} kg y busca más reps que la vez pasada (${reps.join(", ")}).` };
}

function fmt(n) {
  return String(redondear(n)).replace(".", ",");
}

// ---------- récords ----------
function mejores(entradas) {
  let maxPeso = null, mejor1RM = null, maxReps = null, mejorVolumen = null;
  for (const en of entradas) {
    let vol = 0;
    for (const s of en.series) {
      const p = s.peso || 0;
      vol += p * s.reps;
      if (p > 0 && (!maxPeso || p > maxPeso.valor + EPS || (Math.abs(p - maxPeso.valor) < EPS && s.reps > maxPeso.reps))) {
        maxPeso = { valor: p, reps: s.reps, fecha: en.fecha };
      }
      const r = e1RM(p, s.reps);
      if (r && (!mejor1RM || r > mejor1RM.valor + EPS)) mejor1RM = { valor: r, peso: p, reps: s.reps, fecha: en.fecha };
      if (!maxReps || s.reps > maxReps.valor) maxReps = { valor: s.reps, peso: p, fecha: en.fecha };
    }
    if (vol > 0 && (!mejorVolumen || vol > mejorVolumen.valor + EPS)) mejorVolumen = { valor: redondear(vol), fecha: en.fecha };
  }
  return { maxPeso, mejor1RM, maxReps, mejorVolumen };
}

const entradaBase = (ejercicio) =>
  ejercicio?.base?.reps?.length
    ? [{ fecha: null, series: ejercicio.base.reps.map((reps) => ({ peso: ejercicio.base.peso || 0, reps })) }]
    : [];

export function records(sesiones, ejercicio) {
  return mejores([...entradaBase(ejercicio), ...historialEjercicio(sesiones, ejercicio.id)]);
}

// Récords que rompe una sesión frente a todo lo anterior (incluido el punto de partida).
export function recordsNuevos(sesion, sesiones, buscarEjercicio) {
  const previas = sesiones.filter((s) => s.id !== sesion.id && (s.fecha + (s.inicio || "")) < (sesion.fecha + (sesion.inicio || "")));
  const nuevos = [];
  for (const e of sesion.ejercicios || []) {
    const hechas = seriesHechas(e);
    if (!hechas.length) continue;
    const ej = buscarEjercicio(e.ejercicioId) || { id: e.ejercicioId };
    const antes = mejores([...entradaBase(ej), ...historialEjercicio(previas, e.ejercicioId)]);
    if (!antes.maxReps) continue; // primera vez: no cuenta como récord
    const ahora = mejores([{ fecha: sesion.fecha, series: hechas }]);
    const nombre = e.nombre || ej.nombre || "Ejercicio";
    if (ahora.maxPeso && antes.maxPeso && ahora.maxPeso.valor > antes.maxPeso.valor + EPS) {
      nuevos.push({ ejercicioId: e.ejercicioId, nombre, tipo: "peso", valor: ahora.maxPeso.valor, detalle: `${ahora.maxPeso.reps} reps` });
    } else if (ahora.mejor1RM && antes.mejor1RM && ahora.mejor1RM.valor > antes.mejor1RM.valor + EPS) {
      nuevos.push({ ejercicioId: e.ejercicioId, nombre, tipo: "1rm", valor: ahora.mejor1RM.valor, detalle: `${fmt(ahora.mejor1RM.peso)} kg × ${ahora.mejor1RM.reps}` });
    } else if (!ahora.maxPeso && ahora.maxReps.valor > antes.maxReps.valor) {
      nuevos.push({ ejercicioId: e.ejercicioId, nombre, tipo: "reps", valor: ahora.maxReps.valor, detalle: "repeticiones" });
    }
  }
  return nuevos;
}

export function resumenSesion(sesion) {
  let series = 0, reps = 0, volumen = 0, ejercicios = 0;
  for (const e of sesion.ejercicios || []) {
    const h = seriesHechas(e);
    if (h.length) ejercicios++;
    series += h.length;
    for (const s of h) { reps += s.reps; volumen += (s.peso || 0) * s.reps; }
  }
  const ms = sesion.inicio && sesion.fin ? new Date(sesion.fin) - new Date(sesion.inicio) : null;
  return { series, reps, volumen: redondear(volumen), ejercicios, ms };
}

// Puntos por sesión para la gráfica de un ejercicio.
export function puntosEjercicio(sesiones, ejercicioId, medida = "1rm") {
  return historialEjercicio(sesiones, ejercicioId).map((en) => {
    let valor;
    if (medida === "peso") valor = pesoDeTrabajo(en.series);
    else if (medida === "reps") valor = en.series.reduce((a, s) => a + s.reps, 0);
    else if (medida === "volumen") valor = redondear(en.series.reduce((a, s) => a + (s.peso || 0) * s.reps, 0));
    else valor = Math.max(0, ...en.series.map((s) => e1RM(s.peso, s.reps) || 0));
    return { fecha: en.fecha, valor, sesionId: en.sesionId };
  });
}

// ---------- fechas ----------
const deISO = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d); };
const aISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function lunesDe(iso) {
  const d = deISO(iso);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return aISO(d);
}
export function sumarDias(iso, n) {
  const d = deISO(iso);
  d.setDate(d.getDate() + n);
  return aISO(d);
}

// ---------- constancia ----------
// Semanas de lunes a domingo. Cuenta entrenamientos con al menos una serie hecha.
const valida = (s) => (s.ejercicios || []).some((e) => seriesHechas(e).length);

export function constancia(sesiones, { meta = 4, hoy, semanas = 8 }) {
  const buenas = sesiones.filter(valida);
  const porSemana = new Map();
  for (const s of buenas) {
    const l = lunesDe(s.fecha);
    porSemana.set(l, (porSemana.get(l) || 0) + 1);
  }
  const esta = lunesDe(hoy);
  const lista = [];
  for (let i = semanas - 1; i >= 0; i--) {
    const l = sumarDias(esta, -7 * i);
    lista.push({ lunes: l, cuenta: porSemana.get(l) || 0 });
  }
  // Racha: semanas seguidas cumpliendo la meta. La semana en curso suma si ya la cumpliste;
  // si no, no la rompe todavía.
  let racha = 0;
  let l = (porSemana.get(esta) || 0) >= meta ? esta : sumarDias(esta, -7);
  while ((porSemana.get(l) || 0) >= meta) { racha++; l = sumarDias(l, -7); }
  const primera = buenas.length ? lunesDe(buenas.map((s) => s.fecha).sort()[0]) : null;
  const completas = lista.filter((w) => w.lunes !== esta && (!primera || w.lunes >= primera));
  const promedio = completas.length ? completas.reduce((a, w) => a + w.cuenta, 0) / completas.length : null;
  return { semanas: lista, racha, estaSemana: porSemana.get(esta) || 0, promedio, total: buenas.length };
}

// En cuántas de las últimas semanas hiciste cada día de la rutina.
export function diasSaltados(sesiones, dias, { hoy, semanas = 8 }) {
  const buenas = sesiones.filter(valida);
  if (!buenas.length) return { semanas: 0, dias: dias.map((d) => ({ diaId: d.id, nombre: d.nombre, color: d.color, hechas: 0 })) };
  const esta = lunesDe(hoy);
  const desde = sumarDias(esta, -7 * (semanas - 1));
  const primera = lunesDe(buenas.map((s) => s.fecha).sort()[0]);
  const inicio = primera > desde ? primera : desde;
  const total = Math.round((deISO(esta) - deISO(inicio)) / (7 * 864e5)) + 1;
  return {
    semanas: total,
    dias: dias.map((d) => {
      const conDia = new Set(buenas.filter((s) => s.diaId === d.id && s.fecha >= inicio).map((s) => lunesDe(s.fecha)));
      return { diaId: d.id, nombre: d.nombre, color: d.color, hechas: conDia.size };
    }),
  };
}

// El día que sigue al último que entrenaste.
export function proximoDia(dias, sesiones) {
  if (!dias.length) return null;
  const ultimas = sesiones.filter((s) => s.fin && valida(s)).sort((a, b) => (b.fecha + (b.inicio || "")).localeCompare(a.fecha + (a.inicio || "")));
  const ultima = ultimas[0];
  if (!ultima) return dias[0];
  const i = dias.findIndex((d) => d.id === ultima.diaId);
  return i < 0 ? dias[0] : dias[(i + 1) % dias.length];
}

// ---------- cuerpo ----------
// Promedio de los últimos `ventana` días (incluido el de cada medición): suaviza el peso diario.
export function mediaMovil(puntos, ventana = 7) {
  const orden = [...puntos].sort((a, b) => a.fecha.localeCompare(b.fecha));
  return orden.map((p) => {
    const desde = sumarDias(p.fecha, -(ventana - 1));
    const grupo = orden.filter((q) => q.fecha >= desde && q.fecha <= p.fecha);
    return { fecha: p.fecha, valor: redondear(grupo.reduce((a, q) => a + q.valor, 0) / grupo.length) };
  });
}

export function cambio(puntos) {
  if (puntos.length < 2) return null;
  const orden = [...puntos].sort((a, b) => a.fecha.localeCompare(b.fecha));
  return { desde: orden[0], hasta: orden[orden.length - 1], diferencia: redondear(orden[orden.length - 1].valor - orden[0].valor) };
}

// ---------- comida ----------
// Un alimento se describe por 100 g (modo "gramos"), por 100 ml (modo "ml") o por unidad (modo "unidad": una tajada, un huevo, una lata…).
export function nutrientes(alimento, cantidad) {
  if (!alimento || !(cantidad > 0)) return { kcal: 0, proteina: 0 };
  const factor = alimento.modo === "unidad" ? cantidad : cantidad / 100;
  return { kcal: Math.round((alimento.kcal || 0) * factor), proteina: redondear((alimento.proteina || 0) * factor) };
}

const MOMENTOS_ORDEN = ["desayuno", "almuerzo", "cena", "merienda"];

export function totalesDia(comidas, fecha) {
  const del = comidas.filter((c) => c.fecha === fecha);
  const porMomento = Object.fromEntries(MOMENTOS_ORDEN.map((m) => [m, { kcal: 0, proteina: 0, items: [] }]));
  let kcal = 0, proteina = 0;
  for (const c of del) {
    const m = porMomento[c.momento] || porMomento.merienda;
    m.items.push(c);
    m.kcal += c.kcal || 0;
    m.proteina = redondear(m.proteina + (c.proteina || 0));
    kcal += c.kcal || 0;
    proteina += c.proteina || 0;
  }
  return { kcal, proteina: redondear(proteina), porMomento, registros: del.length };
}

// Los últimos 7 días (incluido hoy). Los promedios solo cuentan los días con algo anotado.
export function resumenSemanaComida(comidas, { hoy, metaKcal = null, metaProteina = null }) {
  const dias = [];
  for (let i = 6; i >= 0; i--) {
    const fecha = sumarDias(hoy, -i);
    const t = totalesDia(comidas, fecha);
    dias.push({ fecha, kcal: t.kcal, proteina: t.proteina, anotado: t.registros > 0 });
  }
  const con = dias.filter((d) => d.anotado);
  const prom = (k) => (con.length ? redondear(con.reduce((a, d) => a + d[k], 0) / con.length) : null);
  return {
    dias,
    diasAnotados: con.length,
    promedioKcal: prom("kcal") === null ? null : Math.round(prom("kcal")),
    promedioProteina: prom("proteina"),
    diasMetaProteina: metaProteina ? con.filter((d) => d.proteina >= metaProteina).length : null,
    diasDentroKcal: metaKcal ? con.filter((d) => d.kcal <= metaKcal).length : null,
  };
}

// Alimentos más usados primero (para que el buscador muestre arriba lo de siempre).
export function alimentosFrecuentes(alimentos, comidas, { desde = null } = {}) {
  const usos = new Map();
  for (const c of comidas) if (!desde || c.fecha >= desde) usos.set(c.alimentoId, (usos.get(c.alimentoId) || 0) + 1);
  return [...alimentos].sort((a, b) => (usos.get(b.id) || 0) - (usos.get(a.id) || 0) || a.nombre.localeCompare(b.nombre, "es"));
}
