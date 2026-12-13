# Gym

App web para entrenar con tu rutina, anotar cada serie en vivo y ver tu progreso, tu cuerpo y tu constancia.
Funciona en el PC y en el celular, y se sincroniza cifrada con un repo privado de GitHub, igual que *Finanzas* y *Semestre*.

**Versión 0.5.0 · Fase 1 (entrenamiento) y Fase 2 (comida)**

**Novedades de la 0.5.0 · estilo Sobrio y movimiento**
- Estilo nuevo **Sobrio** en Ajustes → *Estilo* (el de la base común de tus apps): fondo claro, tarjeta de la semana oscura y cifras en tarjetas de color suave. Su letra (Plus Jakarta Sans) viene dentro de la app, así funciona sin internet.
- Con Sobrio aparece la fila **Tono** (12 colores). El tono y el estilo son los mismos en todas tus apps de este navegador.
- Fila nueva **Movimiento**: *Según el sistema*, *Completo*, *Suave* (solo fundidos) o *Apagado* (nada se mueve), para todas tus apps de este equipo.
- Efectos: las tarjetas entran escalonadas al abrir la app y al entrar o salir de un entrenamiento; las pestañas cambian deslizándose; los diálogos, avisos y mensajes entran y salen suaves; las cifras de la semana cuentan desde 0 y las barras se llenan; el check de cada serie se dibuja al marcarla; las filas de la rutina se deslizan al subir o bajar un ejercicio, y las de una comida al quitar un alimento; el estilo y el modo cambian en círculo desde el botón.
- En el celular la barra de abajo se esconde al bajar y vuelve al subir (el temporizador baja con ella), y aparece un botón para volver arriba en las páginas largas.
- En *Rutina* y en *Agregar ejercicio* el nombre del día queda fijo arriba mientras bajas.
- Los archivos de la base común (`css/temas.css`, `css/fuentes-sobrio.css`, `css/movimiento.css`, `js/apariencia.js`, `js/movimiento.js`, `fuentes/`) vienen del repo `diseno-apps`: no se editan aquí.

**Novedades de la 0.4.4**
- Las **comidas guardadas** que incluyen una receta anotada desde Alacena ya no suman 0 kcal: la receta se guarda con sus calorías y proteína, y las que guardaste antes toman los valores de la última vez que la anotaste.
- El respaldo que descargas lleva la fecha de Colombia (antes, después de las 7 p. m. salía con la fecha del día siguiente).

**Novedades de la 0.4.0 · estilos Gatitos y Tinta**
- Dos estilos nuevos en Ajustes → *Estilo*, cada uno con modo claro, oscuro y negro:
  - **Gatitos**: azul tinta, durazno y blanco, letras redondeadas (Fredoka y Nunito).
  - **Tinta**: blanco y negro, tarjetas blancas con contorno grueso y títulos en mayúsculas (Montserrat y Nunito).
- En los dos, la barra de arriba termina en **gotas de tinta** y un gato se asoma sobre la tarjeta principal; otro aparece al final de la página.
- Los gatos vienen de una colección de ilustraciones de uso libre (están en la carpeta de gatos, con su LEEME).
- Sereno, Daylight y Panel siguen igual.

**Novedades de la 0.3.0**
- **Tres estilos** del sistema de diseño común de tus apps (Ajustes → Estilo): Sereno, Daylight y Panel, sincronizado entre dispositivos;
  el **modo** (automático, claro, oscuro o negro) sigue siendo de cada dispositivo. Reemplaza a las paletas.
- Arriba de **Entrenar**: tu semana (días entrenados contra la meta y qué día te toca) y cuatro cifras: calorías y proteína de hoy,
  racha de semanas cumpliendo la meta y último peso.

**Novedades de la 0.2.5**
- **Alimentos en mililitros:** al crear un alimento ahora puedes elegir *Por 100 ml* (leche, jugos, bebidas…), además de *Por 100 g* y *Por unidad*.
  Se anota en ml, con atajos de 100, 200, 250, 300 y 500 ml. Copia los valores por 100 ml de la etiqueta.

**Novedades de la 0.2.4**
- Arreglo: al actualizarse, la app ya no borra la copia sin conexión de tus otras apps (todas viven en el mismo sitio).

**Novedades de la 0.2.3**
- **Tema Negro:** además de automático, claro y oscuro, ahora hay *Negro*: el oscuro con fondo negro puro, pensado para pantallas OLED como la del celular.
- El tema se elige **por dispositivo** (Negro en el celular y claro u oscuro en el PC, por ejemplo); la paleta sí se sincroniza. Cada dispositivo arranca con el tema que tenía.

**Novedades de la 0.2.2**
- **Todo por gramos:** todos los alimentos van por 100 g, para pesar toda la comida. El huevo se pesa crudo y sin cáscara,
  el banano sin cáscara, y el atún escurrido (valor típico: pon el de tu etiqueta). Las comidas guardadas de la dieta quedan en gramos.
- Lo que ya habías anotado por unidad se conserva con sus valores de ese día, y se puede seguir editando.

**Novedades de la 0.2.1**
- **Arreglo:** en la 0.2.0 los alimentos solo se creaban en una instalación nueva; quien ya tenía datos no los recibía. Ahora llegan solos al abrir la app.
- **Tu dieta cargada:** metas de **2.050 kcal y 150 g de proteína**, 15 alimentos (huevo, pan integral, arroz, pasta, papa, pollo y carne
  cocidos o crudos, atún, aguacate, yogur griego con 99 kcal y 6,4 g por 100 g, avena, maní y banano) y 6 comidas guardadas:
  desayuno, almuerzo o cena con pollo, carne o atún, y las dos meriendas. Si ya tenías metas puestas, se respetan.
- La app pregunta siempre al servidor si hay una versión nueva, así una actualización llega apenas recargas.

**Novedades de la 0.2.0**
- **Eliges qué entrenar cada día:** ya no hay un orden fijo. Los cuatro días aparecen como opciones iguales; el que hace más tiempo no haces
  lleva la etiqueta *Hace más tiempo*, solo como pista. También hay un entrenamiento **Libre** con ejercicios de cualquier día.
- **Comida:** calorías y proteína del día contra tus metas, por desayuno, almuerzo, cena y meriendas.
  - **Alimentos guardados** por 100 g o por unidad (tajada, huevo, porción…), para anotarlos en gramos con la báscula. Los que no tienen
    valores tuyos son valores típicos: ajústalos con la etiqueta en *Mis alimentos*.
  - **Comidas guardadas:** guarda un desayuno o almuerzo con varios alimentos y repítelo con un toque. También puedes copiar lo del día anterior.
  - **Últimos 7 días:** promedio de calorías y proteína, días dentro de la meta y la tendencia de tu peso.

**Actualizar desde la 0.1.0:** reemplaza los archivos del repo `gym-app` por los de esta carpeta. Tus entrenamientos y medidas se conservan.
Actualiza los dos dispositivos.

**Fase 1: entrenamiento**
- **Rutina:** Pecho, Espalda, Pierna y Brazo ya cargados (sin banco ni barra), con tus últimos pesos del Excel como punto de partida.
  Se edita desde *Entrenar → Editar rutina*: ejercicios, orden, series, rango de reps, descanso, tipo de carga, superseries y notas de técnica.
- **Registro en vivo:** en cada ejercicio ves la vez pasada y anotas peso, reps y RIR por serie.
  Si dejas las reps vacías y tocas ✓, se usan las de la vez pasada (solo si el peso no cambió; si subiste, se usa el mínimo del rango).
- **Aviso de progresión (doble progresión):** si llegaste al tope del rango en todas las series, te dice a qué peso subir
  (el siguiente que puedes armar con tus discos). Si quedaste por debajo del mínimo, te avisa.
- **Temporizador de descanso:** arranca solo al marcar una serie, suena y vibra al terminar, con −15 / +15 / Saltar.
  En superseries no hay descanso entre los dos ejercicios. Mientras entrenas, la pantalla se queda encendida.
- **Calculadora de discos:** qué poner a cada lado de la mancuerna para el peso de hoy, con tu inventario de discos.
- **Progreso:** gráfica por ejercicio (1RM estimado, peso, reps o volumen), récords personales e historial.
- **Cuerpo:** peso y medidas (cintura, cadera, pecho, brazo, muslo, pantorrilla, cuello) con gráfica y promedio de 7 días.
- **Calendario:** días entrenados, veces por semana contra tu meta, racha y qué día de la rutina te saltas más.
- **Comida:** ver arriba.
- Tema automático, claro, oscuro o negro (OLED), elegido en cada dispositivo, y 7 paletas.

## Publicarla (una sola vez)

1. **Repo de la app (público):** crea en GitHub el repo `gym-app` y sube todo el contenido de esta carpeta a la raíz.
2. **GitHub Pages:** en `gym-app` → *Settings → Pages* → *Deploy from a branch* → rama `main`, carpeta `/ (root)`.
   La app queda en `https://TU-USUARIO.github.io/gym-app/`.
3. **Repo de datos (privado):** crea `gym-datos` como **Private**. Márcalo para crear un README, así la rama `main` existe desde el principio.
4. **Token:** *Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token*
   - *Repository access:* **Only select repositories** → `gym-datos`
   - *Permissions → Repository permissions → Contents:* **Read and write**
5. Abre la app → **Conectar** → tu usuario, `gym-datos` y el token. Luego te pide crear una **contraseña de cifrado**.
   En el otro dispositivo haces lo mismo y escribes **la misma contraseña**.

> La contraseña cifra los datos antes de subirlos. Si la pierdes, no hay forma de abrir lo que está en GitHub
> (lo que tengas en el dispositivo sigue ahí, y puedes descargar un respaldo .json desde Ajustes).

En el celular instálala desde el menú del navegador: *Agregar a la pantalla principal*.

## Antes del primer entrenamiento

En **Ajustes → Mancuernas y discos**:
- **Barrita con seguros:** pesa una barrita con sus dos seguros en la báscula de cocina (viene en 2 kg).
- **Máx. discos por lado:** cuántos discos caben en cada lado de la barrita (viene en 5).
- Los discos ya están cargados: 8 de 3 kg, 4 de 2,5 kg y 4 de 1,25 kg.

Con eso, la calculadora y el aviso de "sube a…" solo te proponen pesos que de verdad puedes armar.

## Cómo se calcula

- **1RM estimado:** fórmula de Epley, peso × (1 + reps / 30). Es por mancuerna y sirve para comparar días con distinto peso y reps.
- **Volumen:** peso × repeticiones de todas las series hechas (por mancuerna).
- **Récords:** se comparan contra todo lo anterior, incluido el punto de partida del Excel. La primera vez que haces un ejercicio no cuenta como récord.
- **Constancia:** semanas de lunes a domingo. La racha cuenta semanas seguidas en las que llegaste a tu meta (4 por defecto, se cambia en Ajustes).
  La semana en curso no rompe la racha hasta que termina.
- **Comida:** kcal y proteína = valores del alimento × gramos / 100 (o × unidades). Lo anotado guarda sus valores de ese momento:
  si después corriges un alimento, los días pasados no cambian (al editar una cantidad sí se recalcula).
- **Promedio 7 días del peso:** promedio de las mediciones de los últimos 7 días; muestra la tendencia sin el ruido del día a día.

## El temporizador con la pantalla apagada

Una página web no puede garantizar un aviso exacto si el celular la congela. Por eso, mientras entrenas, la app mantiene la pantalla
encendida. Si cambias de app durante el descanso y permitiste las notificaciones (Ajustes → Descanso), te llega un aviso;
puede tardar unos segundos según el celular. Al volver, el tiempo restante siempre es el correcto.

## Estructura

```
index.html
css/estilos.css
js/app.js               ← arranque, pestañas, sincronización y ajustes
js/nucleo.js            ← estado y utilidades compartidas
js/calculos.js          ← discos, progresión, 1RM, récords y constancia (probados por separado)
js/rutina-inicial.js    ← la rutina de 4 días y los últimos pesos del Excel
js/alimentos-iniciales.js ← los alimentos con los que arranca Comida
js/registros.js         ← cómo se parte Gym en registros para sincronizar
js/vistas/              ← entrenar.js, rutina.js, progreso.js, cuerpo.js, comida.js, calendario.js
js/componentes/         ← temporizador.js, discos.js, grafica.js
js/comun/               ← MÓDULO COMÚN (idéntico en Finanzas y Semestre). Ver js/comun/LEEME.md
sw.js, manifest.webmanifest, img/   ← funcionamiento sin internet e instalación
```

