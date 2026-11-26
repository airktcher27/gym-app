// Cómo se parte el documento de Gym en registros para el módulo común (y cómo se rearma).
// Cada día de la rutina, ejercicio, entrenamiento, medición, alimento y comida anotada es un registro aparte: si editas
// cosas distintas en el PC y en el celular, se conservan las dos.

const sin = (obj, ...claves) => {
  const c = { ...obj };
  for (const k of claves) delete c[k];
  return c;
};

export function aRegistros(d) {
  const r = [];
  r.push({ ...(d.ajustes || {}), col: "ajustes", id: "general" });
  (d.dias || []).forEach((dia, i) => {
    r.push({ ...sin(dia, "id", "ejercicios"), col: "dias", id: dia.id, orden: i });
    (dia.ejercicios || []).forEach((e, j) => r.push({ ...sin(e, "id"), col: "ejercicios", id: e.id, diaId: dia.id, orden: j }));
  });
  (d.sesiones || []).forEach((s) => r.push({ ...sin(s, "id"), col: "sesiones", id: s.id }));
  (d.cuerpo || []).forEach((m) => r.push({ ...sin(m, "id"), col: "cuerpo", id: m.id }));
  (d.alimentos || []).forEach((a) => r.push({ ...sin(a, "id"), col: "alimentos", id: a.id }));
  (d.plantillas || []).forEach((p) => r.push({ ...sin(p, "id"), col: "plantillas", id: p.id }));
  (d.comidas || []).forEach((c) => r.push({ ...sin(c, "id"), col: "comidas", id: c.id }));
  return r;
}

const porOrden = (a, b) => (a.orden ?? 0) - (b.orden ?? 0) || String(a.id).localeCompare(String(b.id));
const limpiar = (r, ...extra) => sin(r, "col", "updatedAt", "dev", "deleted", "trash", ...extra);

export function desdeRegistros(registros) {
  const de = (col) => registros.filter((r) => r.col === col && !r.deleted);
  const ajustes = de("ajustes").find((r) => r.id === "general");
  const dias = de("dias").sort(porOrden).map((dia) => ({
    ...limpiar(dia, "orden"),
    ejercicios: de("ejercicios").filter((e) => e.diaId === dia.id).sort(porOrden).map((e) => limpiar(e, "diaId", "orden")),
  }));
  return {
    esquema: 1,
    ajustes: ajustes ? limpiar(ajustes, "id") : undefined,
    dias,
    sesiones: de("sesiones").map((s) => limpiar(s)),
    cuerpo: de("cuerpo").map((m) => limpiar(m)),
    alimentos: de("alimentos").map((a) => limpiar(a)).sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
    plantillas: de("plantillas").map((p) => limpiar(p)).sort((a, b) => a.nombre.localeCompare(b.nombre, "es")),
    comidas: de("comidas").map((c) => limpiar(c)),
  };
}
