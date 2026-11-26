// Alimentos, comidas guardadas y metas con los que arranca la pestaña Comida, según tu dieta
// (~2.050 kcal y ~150 g de proteína para bajar grasa sin perder músculo).
// Ids fijos para que dos dispositivos no los dupliquen.
// Todo va por 100 g porque pesas toda la comida (la app también acepta alimentos "por unidad" si creas uno).
// El yogur griego lleva tus valores; el resto son valores típicos: ajústalos con la etiqueta en "Mis alimentos".

// Súbelo cuando cambie la lista: los dispositivos con una versión menor reciben los alimentos que falten.
export const VERSION_ALIMENTOS = 3;
export const METAS_DIETA = { kcal: 2050, proteina: 150 };

const a = (id, nombre, modo, kcal, proteina, extra = {}) => ({
  id, nombre, modo, kcal, proteina, unidad: modo === "unidad" ? "unidad" : "g", porcion: modo === "unidad" ? 1 : 100, nota: "", ...extra,
});

export function alimentosIniciales() {
  return [
    a("al-huevo", "Huevo", "gramos", 143, 12.6, { porcion: 150, nota: "Pesado crudo y sin cáscara. Un huevo grande ≈ 50 g." }),
    a("al-pan-integral", "Pan integral tajado", "gramos", 250, 12, { porcion: 104, nota: "Tus 65 kcal por tajada, si una tajada pesa ≈ 26 g. Revisa la etiqueta." }),
    a("al-arroz", "Arroz blanco cocido", "gramos", 130, 2.7, { porcion: 180, nota: "Pesado ya cocido." }),
    a("al-pasta", "Pasta cocida", "gramos", 158, 5.8, { porcion: 140, nota: "Pesada ya cocida." }),
    a("al-papa", "Papa cocida", "gramos", 86, 1.7, { porcion: 200, nota: "Hervida, sin cáscara." }),
    a("al-pollo", "Pechuga de pollo cocida", "gramos", 165, 31, { porcion: 120 }),
    a("al-pollo-crudo", "Pechuga de pollo cruda", "gramos", 120, 22.5, { porcion: 160, nota: "160 g crudos ≈ 120 g cocidos." }),
    a("al-carne", "Carne de res magra cocida", "gramos", 217, 26, { porcion: 120 }),
    a("al-carne-cruda", "Carne de res magra cruda", "gramos", 176, 20, { porcion: 160, nota: "160 g crudos ≈ 120 g cocidos." }),
    a("al-atun", "Atún en lata, escurrido", "gramos", 198, 29, { porcion: 130, nota: "Valor típico en aceite. Pon el de tu etiqueta (por 100 g)." }),
    a("al-aguacate", "Aguacate", "gramos", 160, 2, { porcion: 60, nota: "60 g ≈ 1/3 de uno mediano." }),
    a("al-yogur-griego", "Yogur griego", "gramos", 99, 6.4, { porcion: 200 }),
    a("al-avena", "Avena en hojuelas", "gramos", 379, 13.2, { porcion: 20, nota: "Pesada cruda." }),
    a("al-mani", "Maní", "gramos", 585, 24, { porcion: 20, nota: "Tostado, sin sal." }),
    a("al-banano", "Banano", "gramos", 89, 1.1, { porcion: 120, nota: "Pesado sin cáscara. Uno mediano ≈ 120 g." }),
  ];
}

const it = (alimentoId, cantidad) => ({ alimentoId, cantidad });

export function plantillasIniciales() {
  return [
    { id: "pl-desayuno", nombre: "Desayuno de la dieta", items: [it("al-huevo", 150), it("al-pan-integral", 104)] },
    { id: "pl-plato-pollo", nombre: "Almuerzo o cena · pollo", items: [it("al-arroz", 180), it("al-pollo", 120), it("al-aguacate", 60)] },
    { id: "pl-plato-carne", nombre: "Almuerzo o cena · carne", items: [it("al-arroz", 180), it("al-carne", 120), it("al-aguacate", 60)] },
    { id: "pl-plato-atun", nombre: "Almuerzo o cena · atún", items: [it("al-arroz", 180), it("al-atun", 130), it("al-aguacate", 30)] },
    { id: "pl-merienda-1", nombre: "Merienda pre-entreno", items: [it("al-yogur-griego", 200), it("al-avena", 20)] },
    { id: "pl-merienda-2", nombre: "Merienda de la noche", items: [it("al-yogur-griego", 150), it("al-mani", 20)] },
  ];
}

// Peso aproximado de una unidad, para pasar a gramos lo que estaba "por unidad" en versiones anteriores.
const GRAMOS_POR_UNIDAD = { "al-huevo": 50, "al-pan-integral": 26, "al-atun": 65, "al-banano": 120 };

// Agrega (o pone al día) los alimentos y comidas de la dieta en datos de una versión anterior,
// sin tocar lo que hayas creado tú. Devuelve true si cambió algo (hay que guardar).
export function sembrarComida(d) {
  const previa = d.ajustes.versionAlimentos || 0;
  if (previa >= VERSION_ALIMENTOS) return false;
  const alimentos = new Map(d.alimentos.map((x) => [x.id, x]));
  const pasadosAGramos = new Set();
  for (const nuevo of alimentosIniciales()) {
    const viejo = alimentos.get(nuevo.id);
    if (viejo) {
      if (viejo.modo === "unidad" && nuevo.modo === "gramos") pasadosAGramos.add(nuevo.id);
      Object.assign(viejo, nuevo);
    } else if (previa < 2) d.alimentos.push(nuevo); // si ya los tenías y borraste alguno, no vuelve
  }
  // Las comidas de la dieta se ponen al día; las tuyas solo pasan sus cantidades a gramos.
  const iniciales = new Map(plantillasIniciales().map((p) => [p.id, p]));
  for (const p of d.plantillas) {
    if (iniciales.has(p.id)) Object.assign(p, iniciales.get(p.id));
    else for (const i of p.items) if (pasadosAGramos.has(i.alimentoId)) i.cantidad = Math.round(i.cantidad * (GRAMOS_POR_UNIDAD[i.alimentoId] || 100));
  }
  if (previa < 2) {
    const ya = new Set(d.plantillas.map((p) => p.id));
    for (const p of plantillasIniciales()) if (!ya.has(p.id)) d.plantillas.push(p);
  }
  d.ajustes.metaKcal ??= METAS_DIETA.kcal;
  d.ajustes.metaProteina ??= METAS_DIETA.proteina;
  d.ajustes.versionAlimentos = VERSION_ALIMENTOS;
  d.alimentos.sort((x, y) => x.nombre.localeCompare(y.nombre, "es"));
  return true;
}

export const MOMENTOS = [
  { clave: "desayuno", nombre: "Desayuno" },
  { clave: "almuerzo", nombre: "Almuerzo" },
  { clave: "cena", nombre: "Cena" },
  { clave: "merienda", nombre: "Meriendas" },
];
