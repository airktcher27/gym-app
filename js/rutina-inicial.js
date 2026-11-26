// La rutina con la que arranca la app: Pecho, Espalda, Pierna y Brazo, sin banco ni barra.
// Los ids son fijos para que dos dispositivos que empiezan de cero no la dupliquen.
// `base` es la última vez que anotaste el ejercicio en "Seguimiento rutina.xlsx" (el punto de partida).

const ej = (id, nombre, series, repMin, repMax, extra = {}) => ({
  id,
  nombre,
  series,
  repMin,
  repMax,
  alFallo: false,
  descanso: 90,
  carga: "dos",
  pesoInicial: null,
  base: null,
  superserie: false, // true: va en superserie con el siguiente ejercicio
  opcional: false,
  porLado: false,
  nota: "",
  ...extra,
});

const base = (peso, reps) => ({ peso, reps, origen: "Excel" });

export function rutinaInicial() {
  return [
    {
      id: "dia-pecho",
      nombre: "Pecho",
      color: "#dc4c3e",
      ejercicios: [
        ej("press-plano", "Press plano en el suelo", 4, 6, 10, {
          descanso: 120, pesoInicial: 10.5, base: base(10.5, [12, 12, 12, 12]),
          nota: "Acostado en el piso; los codos tocan el suelo suave en cada bajada.",
        }),
        ej("press-inclinado", "Press inclinado", 3, 8, 12, {
          pesoInicial: 5, base: base(5, [12, 12, 12]),
          nota: "Espalda sobre cojines firmes o el borde del sofá a unos 30°. Si no queda estable: flexiones con los pies sobre una silla.",
        }),
        ej("press-declinado", "Press declinado en puente", 3, 8, 12, {
          pesoInicial: 10.5, base: base(10.5, [12, 12, 12]),
          nota: "Press en el suelo con la cadera arriba toda la serie.",
        }),
        ej("aperturas", "Aperturas en el suelo", 3, 10, 15, { descanso: 75, pesoInicial: 10.5, base: base(10.5, [10, 10, 10]) }),
        ej("laterales", "Elevaciones laterales", 3, 12, 20, { descanso: 60, pesoInicial: 2.5, base: base(2.5, [12, 12, 12]) }),
      ],
    },
    {
      id: "dia-espalda",
      nombre: "Espalda",
      color: "#2b7fc4",
      ejercicios: [
        ej("remo-inclinado", "Remo inclinado", 4, 8, 12, { descanso: 120, pesoInicial: 10.5, base: base(10.5, [15, 15, 15]) }),
        ej("remo-una-mano", "Remo a una mano", 3, 8, 12, {
          carga: "una", pesoInicial: 10.5, base: base(10.5, [15, 15, 15]),
          nota: "Mano libre apoyada en una silla o mesa.",
        }),
        ej("remo-codos-abiertos", "Remo con codos abiertos", 3, 10, 12, {
          nota: "Inclinado como en el remo, pero llevas los codos hacia afuera, a la altura del pecho.",
        }),
        ej("pullover", "Pullover en el suelo", 3, 12, 15, { descanso: 75, carga: "una", pesoInicial: 8.5, base: base(8.5, [15, 15, 15]) }),
        ej("rear-delt", "Rear delt", 3, 12, 20, { descanso: 60, pesoInicial: 2.5, base: base(2.5, [14, 14, 14]) }),
      ],
    },
    {
      id: "dia-pierna",
      nombre: "Pierna",
      color: "#2f9e6a",
      ejercicios: [
        ej("sentadilla", "Sentadilla con mancuernas", 4, 8, 12, { descanso: 120, pesoInicial: 12.5, base: base(12.5, [10, 10, 10, 10]) }),
        ej("peso-muerto-rumano", "Peso muerto rumano", 3, 8, 12, {
          descanso: 120, nota: "Con tus mancuernas más pesadas. Bajas con la espalda recta hasta sentir estirar la parte de atrás del muslo.",
        }),
        ej("bulgara", "Búlgara", 3, 8, 12, {
          porLado: true, pesoInicial: 5, base: base(5, [8, 8, 8]),
          nota: "Pie de atrás en una silla o el sofá.",
        }),
        ej("hip-thrust", "Hip thrust", 3, 8, 12, {
          carga: "una", nota: "Espalda alta en el borde del sofá, la mancuerna sobre la cadera. Si se queda corta, a una pierna.",
        }),
        ej("curl-deslizante", "Curl femoral deslizante", 3, 8, 12, {
          carga: "corporal", descanso: 75,
          nota: "Boca arriba, talones sobre una toalla en piso liso, cadera arriba: llevas los talones al glúteo y vuelves despacio.",
        }),
        ej("pantorrillas", "Pantorrillas", 3, 12, 20, { descanso: 60, nota: "En un escalón, para tener más recorrido." }),
      ],
    },
    {
      id: "dia-brazo",
      nombre: "Brazo",
      color: "#9b4fb8",
      ejercicios: [
        ej("press-militar", "Press militar de pie", 3, 8, 12, { descanso: 120, pesoInicial: 5, base: base(5, [8, 8, 8]) }),
        ej("curl", "Curl con mancuernas", 3, 8, 12, { superserie: true, pesoInicial: 5, base: base(5, [12, 12, 12]) }),
        ej("extension-encima", "Extensión por encima", 3, 8, 12, { carga: "una", pesoInicial: 2.5, base: base(2.5, [12, 12, 12]) }),
        ej("curl-martillo", "Curl martillo", 3, 10, 15, { superserie: true, pesoInicial: 5, base: base(5, [12, 12, 12]) }),
        ej("patada-triceps", "Patada de tríceps", 3, 10, 15, { pesoInicial: 2.5, base: base(2.5, [12, 12, 12]) }),
        ej("fondos", "Fondos en silla", 2, null, null, {
          alFallo: true, carga: "corporal", nota: "Manos en una silla firme puesta contra la pared.",
        }),
        ej("laterales-una-mano", "Elevaciones laterales a una mano", 3, 12, 20, { descanso: 60, porLado: true, pesoInicial: 2.5 }),
        ej("antebrazo-flexion", "Antebrazo: flexión de muñeca", 2, 12, 15, { descanso: 45, opcional: true }),
        ej("antebrazo-extension", "Antebrazo: extensión de muñeca", 2, 12, 15, { descanso: 45, opcional: true }),
        ej("crunch", "Crunch", 3, 12, 20, { descanso: 45, carga: "corporal" }),
        ej("elevaciones-piernas", "Elevaciones de piernas", 3, 10, 15, { descanso: 45, carga: "corporal" }),
      ],
    },
  ];
}

export function ejercicioVacio(id) {
  return ej(id, "", 3, 8, 12);
}
