// Alimentos con los que arranca la pestaña Comida. Ids fijos para que dos dispositivos no los dupliquen.
// Atún y pan integral llevan los valores que diste; el resto son valores típicos: ajústalos con la etiqueta de lo que compras.
// modo "gramos": valores por 100 g · modo "unidad": valores por unidad (tajada, huevo, lata…).

const a = (id, nombre, modo, kcal, proteina, extra = {}) => ({
  id, nombre, modo, kcal, proteina, unidad: modo === "unidad" ? "unidad" : "g", porcion: modo === "unidad" ? 1 : 100, nota: "", ...extra,
});

export function alimentosIniciales() {
  return [
    a("al-huevo", "Huevo", "unidad", 72, 6.3, { unidad: "huevo", porcion: 2, nota: "Valor típico de un huevo grande." }),
    a("al-pan-integral", "Pan integral tajado", "unidad", 65, 3, { unidad: "tajada", porcion: 2, nota: "Las 65 kcal son tuyas; la proteína es típica: revísala en la etiqueta." }),
    a("al-atun", "Atún", "unidad", 190, 19, { unidad: "porción", porcion: 1 }),
    a("al-yogur-griego", "Yogur griego natural", "gramos", 97, 9, { porcion: 150, nota: "Cambia mucho entre marcas: revisa la etiqueta." }),
    a("al-arroz", "Arroz blanco cocido", "gramos", 130, 2.7, { porcion: 150 }),
    a("al-pasta", "Pasta cocida", "gramos", 158, 5.8, { porcion: 150 }),
    a("al-pollo", "Pechuga de pollo cocida", "gramos", 165, 31, { porcion: 120 }),
    a("al-carne", "Carne de res magra cocida", "gramos", 217, 26, { porcion: 120, nota: "Valor típico de carne molida 90 % magra; otros cortes cambian." }),
    a("al-aguacate", "Aguacate", "gramos", 160, 2, { porcion: 50 }),
  ];
}

export const MOMENTOS = [
  { clave: "desayuno", nombre: "Desayuno" },
  { clave: "almuerzo", nombre: "Almuerzo" },
  { clave: "cena", nombre: "Cena" },
  { clave: "merienda", nombre: "Meriendas" },
];
