# CLAUDE.md — SAVD / TMS: contexto para continuar el proyecto

Este archivo es la fuente de contexto para cualquier sesión de Claude que trabaje en este repositorio. Léelo completo antes de tocar código. Al terminar una fase, **actualiza la sección "Estado de las fases"** (y lo que haya cambiado en las demás secciones) para que la siguiente sesión parta del estado real.

Los prompts de cada fase están en [docs/prompts-sesiones.md](docs/prompts-sesiones.md). **Los cambios posteriores a la base (2026-11-24 en adelante) están en la sección 0.11.** **Las 8 fases están hechas** (ver la sección 6). **La versión funcional en la mesa quedó registrada el 2026-11-23 en la sección 0**: empieza por ahí; lo que queda está en 0.9 y en las notas de la Fase 8. **Es la base de referencia para las mejoras: el punto de restauración y cómo regresar a él están en 0.10.** **La presentación del examen profesional (`presentacion/`, publicada en GitHub Pages) está en la sección 0.12.**

---

## 0. Versión funcional registrada (2026-11-23)

El usuario confirma que **esta versión funciona en la mesa** y pidió dejarla registrada sin modificar nada más. Esta sección es la foto del estado real al 2026-11-23, contrastada con el código, la base local (solo `SELECT`) y las pruebas. **Si algo de las secciones siguientes contradice esta, manda esta** (y, por encima de todo, el código).

### 0.1 Git y versiones

- **HEAD:** `232ca28` (2026-11-23). El código funcional es `8ad6a0d` «ya jaló papá» (2026-11-18, incluye la app móvil, las capturas, `docs/tesis/` y todos los cambios del 13 al 18 de noviembre) más `9b3f81c` (2026-11-23: arreglo del cuelgue de la Pico 2 W al detener). Los demás commits recientes solo regeneran `graphify-out/`. **Árbol de trabajo limpio**: todo está registrado en git.

| Parte | Versión | Detalle |
|---|---|---|
| Servidor (`server/package.json`) | `tms-server` 3.0.0 | Node ≥ 20 (22.23.4 en la laptop), Express 4.22.3, mysql2 3.24.6, cors 2.8.6, dotenv 16.6.1, nodemon 3.1.14 (dev). Las sesiones recientes guardan `version_software` = `3.0.0+b26b176` |
| Frontend (`frontend/package.json`) | `tms-frontend` 2.0.0 | React 18.3.1, Vite 5.4.21, Bootstrap 5.3.8, Bootstrap Icons 1.13.2, Chart.js 4.5.1, Three 0.165.0, plotly.js-gl3d-dist-min 3.7.0, react-plotly.js 3.0.0, @fontsource 5.3.0 |
| Firmware principal (`firmware/config.py`) | `pico-tms-2.3` | Pico 2 W (RP2350, MicroPython 1.29) en la mesa; también corre en la Pico W (RP2040) |
| Firmware del Hall (`firmware_hall_1d/config.py`) | `pico-tms-hall1d-0.1` | Sin cambios desde el 2026-11-11 |
| App móvil (`app/package.json`, `app/app.json`) | `tms-app` 3.0.0, `versionCode` 3 | Expo SDK ~57, React Native 0.86.3, React 19.2.3, TypeScript ~6.0.3; APK en `app/dist/TMS-Monitor-3.0.0.apk` (39 MB, ignorado por git) |
| Infraestructura local | — | MariaDB 11.8.6 y Nginx 1.26.3 en la laptop de desarrollo |

### 0.2 Firmware vigente: los valores que mandan (`firmware/config.py`)

- **Ejes:** X = eje corto 0–410 mm (GP10/GP11), Y = eje largo 0–562 mm (GP12/GP13), Z 0–88 mm (GP14/GP15), ENA común GP16 (0 = habilitado). **50 pulsos/mm** en los tres, sin inversiones; holgura 0,5 mm; 60 mm/s, 300 mm/s², arranque 6 mm/s, tope 15 kHz; asentamiento 300 ms.
- **⚠ Posición de descanso (`POSICION_ARRANQUE_*_MM`) = (0, 0, 0)**, no (0, 562, 88). El comentario de `config.py` (fechado 2026-11-15) dice que (0, 562, 88) «mandaba Y y Z contra su tope». Inicio de la medición por defecto (0, 0, 0) y sentidos X+, Y+, Z+ (el plano z = 0 es el más bajo). La nota del 2026-11-14 de la sección 6 («Descanso en (0, 562, 88)») queda **superada** en ese punto.
- `Mesa.mover_a`: si Z baja, primero X e Y y después Z; si sube, primero Z. `Mesa.homing()` (regreso al descanso) mueve primero Z y luego X e Y a la vez; con el descanso en Z = 0 eso **baja** Z primero (la regla se pensó para Z arriba). El usuario reporta que funciona; no hay registro de que se haya revisado ese caso a propósito. **Cambiado en la 2.4 (ver 0.11):** Z invertido (en la 2.3 el sentido + bajaba el sensor) y `homing()` mueve X e Y antes de bajar Z.
- **Sensor:** QMC5883P en GP0/GP1, 0x2C, 100 kHz; promedio de 10 lecturas; DRDY con límite de 100 ms; fondo con 100 lecturas en 30 G; `RESTAR_FONDO_EN_PICO = False`.
- **Envío:** lotes de 25 o cuando la lectura más vieja cumple 3 s; búfer de 1000; reintentos de 0,25 a 8 s; timeout HTTP 5 s; tras un 401, latido cada 30 s; NTP `pool.ntp.org` cada hora; sin watchdog ni `machine.reset()`.
- **Pico 2 W:** `motores.es_rp2350()` elige la dirección de CHAN_ABORT del DMA (0x50000464 en el RP2350, 0x50000444 en el RP2040), con espera máxima de 10 ms (ver la nota «Pico 2 W: cuelgue al detener» en la sección 6).

### 0.3 Base local `tms_db` (2026-11-23, solo `SELECT`)

- **89 sesiones:** 33 simuladas y 56 reales; ninguna abierta ni eliminada. **29 745 mediciones.** 3 usuarios (uno por rol, incluido el admin predeterminado). Dispositivo `pico-w-1` activo, con token; último latido el 2026-11-20 00:30 UTC con `pico-tms-2.3`.
- **Configuración actual:** `modo_operacion = real`; `barrido` = límites 400 × 500 × 60 mm, paso predeterminado 10 mm, standoff 5 mm; `general` = inicio (0, 0, 0); `sensor` = QMC5883P 30 G, offset 0; el resto, valores por defecto.
- **Migraciones:** de la 002 a la 009 están **aplicadas** (el esquema tiene `paso_mm DECIMAL(4,1)`, las columnas de zona y `config_general`, y el sensor es QMC5883P). Las notas de la sección 6 que dicen que la 006, la 007 o la 008 «no se aplicaron» son viejas. La 001 sigue sin ejecutarse (decisión del usuario).

| Firmware | Sesiones reales | Lecturas |
|---|---|---|
| `pico-tms-hall1d-0.1` | 7 (59–65, 2026-11-11) | 917 |
| `pico-tms-2.0` | 9 (66–76) | 1 357 |
| `pico-tms-2.1` | 2 (77–78) | 19 |
| `pico-tms-2.2` | 18 (79–82 y 89–102, hasta el 2026-11-18) | 427 |
| `pico-tms-2.3` | 20 (103–122, 2026-11-18 y 19) | 1 760 |

**Barridos reales completos desde el 2026-11-17** (hora local; todos con QMC5883P en 30 G, inicio (0, 0, 0), sin saturadas ni huecos):

| Sesión | Firmware | Zona (mm) | Paso | Puntos | s/punto | Nota |
|---|---|---|---|---|---|---|
| 92 | 2.2 | 50 × 50 × 20 | 10 | 108 | 1,14 | |
| 93 | 2.2 | 50 × 50 × 30 | 10 | 144 | 0,95 | La de las capturas de la tesis (19:03–19:05 del 2026-11-17) |
| 94 | 2.2 | 20 × 20 × 20 | 10 | 27 | 0,75 | |
| 108 | 2.3 | 30 × 30 × 5 | 10 | 16 | 0,89 | |
| 109 | 2.3 | 60 × 60 × 5 | 10 | 49 | 0,72 | |
| 113 | 2.3 | 180 × 100 × 0 | 5 | **777** | 0,73 | El barrido real más grande: 9,4 min |
| 116 | 2.3 | 180 × 300 × 0 | 30 | 77 | 1,08 | |
| 117 | 2.3 | 220 × 500 × 0 | 30 | 136 | 1,15 | Casi todo el eje largo |
| 120 | 2.3 | 100 × 400 × 0 | 30 | 56 | 1,09 | |
| 121, 122 | 2.3 | 200 × 400 × 0 | 30 | 98 | 1,20 y 1,53 | 2026-11-19 |

Las demás sesiones de esos días (89–91, 95–107, 110–112, 114, 115, 118, 119) se cortaron a propósito o quedaron en 0 lecturas (pruebas de arranque y de Detener). Desde el 2026-11-18 se usan mucho zonas de un solo plano (Z = 0). Las simuladas 84, 87 y 88 (2026-11-13) probaron zonas de 100 × 100 mm en el simulador.

### 0.4 Pruebas al 2026-11-23

| Prueba | Resultado |
|---|---|
| `cd server && npm test` | **66/66** (sin base de datos) |
| `cd firmware/pruebas_pc && python3 -m unittest prueba_logica` | **28/28** (incluye `test_detener_no_se_cuelga`) |
| `python3 firmware_hall_1d/pruebas_pc/prueba_logica.py` | **21 ok**, «TODO BIEN» |
| `cd app && npm run typecheck` | Sin errores |
| `npm run test:integracion` | **10** pruebas (9 declaradas; una corre con los dos modelos de sensor). No se ejecutaron el 2026-11-23 (vacían `tms_db_test`); la última vez que pasaron fue el 2026-11-14 |

### 0.5 Qué está verificado con el hardware

- **Hall 49E con la mesa** (sesiones 59–65), **firmware 2.0 con el QMC5883P** (67–74), **2.2 con el inicio enviado por el servidor** (92–94) y **2.3 en la Pico 2 W** con zonas grandes (103–122): funcionan, según el usuario y la base.
- **Cierre automático** de las sesiones `hw` al completar la malla: comprobado en todos los barridos completos.
- **Problema físico resuelto:** reinicios y desconexiones USB a mitad de la medición por el cableado del shield (bus de tierras recableado).
- Todo con el **backend en la laptop** (`HOST=0.0.0.0`, puerto 4000) y la red Wi-Fi del laboratorio. **La instalación en la Raspberry Pi 5 sigue pendiente.**
- Sin registro explícito: la prueba de pulsar Detener a mitad de un movimiento con la Pico 2 W después del arreglo de la 2.3 (la nota de la sección 6 la deja pendiente), y la medición numérica del error posicional (±1 mm).

### 0.6 App móvil (`app/`)

- **Qué es:** «TMS Monitor», app Android en React Native + Expo SDK 57 y TypeScript que replica las vistas y funciones de `frontend/` contra la **misma API**, sin cambios en el servidor ni en la web. Ver `app/README.md`. Paquete `mx.ipn.esime.tmsmonitor`.
- **Pantallas** (`src/screens/`): Acceso (login, cambio de contraseña), Conexion (IP del servidor), Dashboard, Historial y Configuracion (General, Barrido, Sensor con selector de modelo, Simulación, Dispositivo, Visualización, Usuarios). Gráficas propias en SVG (`src/charts/`): LineChart, Mapa3D (como Three.js) y Sabana3D (como Plotly, con exportación SVG). Tokens de `global.css`, fuentes y Bootstrap Icons en TTF (`assets/fonts/`). Menú lateral ☰, tema oscuro/claro/sistema.
- **Conexión:** HTTP directo al puerto 4000 del servidor (**`HOST=0.0.0.0`** en `server/.env`), porque Android no acepta el certificado autofirmado de Nginx. La cookie `tms_sesion` se lee del `Set-Cookie` y se manda a mano en cada petición (`src/api.ts`); SSE con `react-native-sse`; CSV y SVG se guardan y se comparten con `expo-file-system` y `expo-sharing`.
- **Modo extra:** «simulación local» en el celular (`src/simulador.ts`, `src/sesionesLocales.ts`): genera datos sin servidor y guarda las últimas 12 sesiones en AsyncStorage.
- **Compilar:** SDK en `~/Android/Sdk`, JDK 17 en `~/Android/jdk`; `npx expo prebuild --platform android --clean` y `./gradlew assembleRelease --max-workers=4` (solo ARM de 32 y 64 bits, `buildArchs` en `app.json`). Comprobaciones: `npm run typecheck`, `npx expo-doctor`, `npm run export:android`.
- **Verificación registrada:** vista web de la app (Playwright, 390 × 844) siguiendo en vivo la sesión real 93 y una tanda simulada. No hay registro en el repositorio de una prueba del APK en un teléfono real.
- **Reglas al trabajar en la app:** cambios solo dentro de `app/`; no definir componentes dentro de otros (se remontan cada segundo por el reloj de la Pico).
- ⚠ **Choque con la guía de producción:** `COMANDOS.md` deja el backend en `HOST=127.0.0.1` detrás de Nginx; la app necesita el puerto 4000 abierto en la red. Hay que decidirlo al instalar en la Raspberry.

### 0.7 Otras carpetas nuevas (2026-11-14 a 18)

- `capturas-tesis/`, `capturas-faltantes/` y `capturas-tesis-app-movil/`: capturas para la tesis con su `LEEME.md` (Playwright 1.56.1; escritorio 1440 × 900 ×2, teléfono 390 × 844 ×2, tema claro). Tanda simulada el 2026-11-15/16 (contra una copia temporal de la base) y tanda real el 2026-11-17 con la sesión 93. `capturas-faltantes/` son copias de las que faltaban.
- `docs/tesis/` (19 archivos, del 00 al 18), `docs/tesis.zip` y `docs/prompt-informe-tesis.md`: informe técnico para el revisor de la tesis, escrito el **2026-11-14**. **Hoy está desactualizado en:** el microcontrolador (dice Pico W, hoy Pico 2 W), la versión del firmware (2.2, hoy 2.3 con el arreglo del DMA), las estadísticas (22 sesiones reales y 27 583 lecturas, hoy 56 y 29 745), las pruebas del firmware (27, hoy 28), las pruebas reales (no tiene las 89–122 ni los barridos grandes) y la falta de la app móvil y de las capturas. Su lista de contradicciones (archivo 16) sigue siendo válida.

### 0.8 Auditoría de los README y documentos (2026-11-23; no se modificaron)

| Archivo (última modificación) | Estado | Qué está desactualizado |
|---|---|---|
| `README.md` (2026-11-10) | **Desactualizado** | Diagrama con «Pico W + HMC5883L»; «mapa 3D de flechas» y «superficie de \|B\| por plano»; `firmware/` como «ejemplo sin probar en hardware»; placa fija de 60 × 60; no menciona la Pico 2 W, el QMC5883P, la app móvil, `firmware_hall_1d/` ni los documentos nuevos |
| `COMANDOS.md` (2026-11-18) | Casi al día | Migraciones al día (incluye la 009). Desactualizado: la sección 11 cita «el orden de registros X, Z, Y del HMC5883L» y el ejemplo `pico_w_cliente_ejemplo.py`; el árbol dice «firmware/: ejemplo en MicroPython»; no menciona la Pico 2 W ni cómo entra la app móvil (`HOST=127.0.0.1` frente al puerto 4000 que necesita la app) |
| `firmware/README.md` (2026-11-23) | Parcial | Al día: la sección 8.1 (Pico W o Pico 2 W desde la 2.3). Desactualizado: la línea de estado (2026-11-12, «todavía no se ha probado en la Pico con la mesa»); la introducción («X e Y están intercambiados», arranque en (0, 410, 88)); la tabla de archivos (`prueba_calibracion.py` «usa los nombres viejos»); la sección 3 y la «Primera prueba» (descanso en (0, 562, 88) frente a (0, 0, 0) del código); la sección 11 (`geometria.js` «todavía recorre en raster»; 27 pruebas, hoy 28); el registro de verificaciones termina el 2026-11-14 |
| `firmware_hall_1d/README.md` (2026-11-11) | **Desactualizado** | «Sin probar todavía en la Pico con la mesa» (se probó: sesiones 59–65); «las sesiones reales no se cierran solas» (se cierran desde el 2026-11-13). Sigue vigente: exige el modelo HMC5883L en el servidor |
| `app/README.md` (2026-11-18) | Al día | — |
| `docs/firmware-pico-w.md` (2026-11-18) | Parcial | La introducción dice «Raspberry Pi Pico W (RP2040)»; la sección 1.3 da el descanso en (0, 562, 88); el ejemplo de respuesta del latido muestra el sensor HMC5883L y el firmware `pico-tms-1.0` |
| `docs/sensor-qmc5883p.md` (2026-11-13) | Casi al día | La introducción dice «Falta adaptar el servidor» (ya está, lo dice su propia sección 6) |
| `docs/instructivo-calibracion-y-conexiones.md` (2026-11-18) | Parcial | Recomienda 1/8 de micropaso (200 pulsos/mm), pero el firmware y la calibración usan **50 pulsos/mm** (400 pulsos/vuelta); la tabla DIP de 400 pulsos/vuelta difiere del comentario de `prueba_calibracion.py`; descanso en (0, 562, 88); lista de material con «Pico W» |
| `docs/fase7-revision-diseno.md` (2026-11-10) | Histórico | La tabla de contraste usa los colores neón de los datos; desde el 2026-11-13 son Okabe–Ito (`#0072B2`, `#D55E00`, `#009E73`) |
| `docs/prompts-*.md` | Históricos | Prompts de fases ya hechas |
| `capturas-*/LEEME.md` (2026-11-18) | Al día | Describen sus tandas (llaman a la placa «Pico W» o «Pico 2W» indistintamente) |
| `docs/tesis/` (2026-11-14) | Desactualizado | Ver 0.7 |

**Textos dentro del código que no coinciden con el código vigente** (sin efecto funcional salvo el primero y el CSV):
- `frontend/src/pages/ConfiguracionPage.jsx`: `DESCANSO_MM = { x: 0, y: 562, z: 88 }`; la ayuda de Configuración › General le dice al usuario que la mesa descansa ahí.
- Encabezados de `firmware/main.py` y `firmware/banco.py` y el comentario de `server/migrations/009_inicio_medicion.sql`: descanso en (0, 562, 88).
- `server/controllers/mediciones.controller.js`: la línea `# unidades` del CSV dice siempre «raw en cuentas del HMC5883L (−4096 = desborde)», también en las sesiones del QMC5883P.
- Comentarios: `server/setup_db.sql` (mediciones «del HMC5883L», posiciones «0..60 mm», `puntos_esperados` «grid_n² × planos»); `services/simulador.js` y `services/trazabilidad.js` (orden «x → y → z»; es serpentina); `services/geometria.js` (`MAX_PUNTOS_SESION`: «el mapa 3D dibuja una flecha por punto»; ahora son esferas).
- `visualizacion.escala_superficie` se guarda y se valida, pero la interfaz ya no la usa.

### 0.9 Pendientes vigentes

- **(2026-11-25) Apagones esporádicos de la Pico 2 W — pendiente de trabajar.** El usuario confirmó que la 2.4, la corrección del ritmo del previsualizador y la escala ×2 del frontend funcionan (ya con commit). Pero a veces la Pico se apaga sola sin motivo aparente; a veces vuelve a prender sola, y si no, al sacarla del shield prende y al volver a conectarla funciona otra vez. Pasa seguido. Sospechas a revisar después (sin diagnóstico todavía): alimentación o contacto del shield (ya hubo un problema de tierras el 2026-11-18), picos de consumo del radio Wi-Fi y ruido de los TB6600.
- (2026-11-24) Probar en la mesa la 2.4: Z subiendo, regreso al descanso y el previsualizador (ver 0.11). Adaptar la app móvil a los nombres X ↔ Y y al previsualizador cuando el usuario lo pida.

- Instalar en la Raspberry Pi 5 con `COMANDOS.md` y decidir cómo entra la app móvil (puerto 4000 con `HOST=0.0.0.0`, o no). **(2026-11-27) El usuario confirmó que ya está instalado en la Pi 5 y que la app se probó en un teléfono, sin dar fecha ni detalles: falta registrar cómo quedó (HOST, Nginx, puerto de la app).**
- Unificar la posición de descanso (0, 0, 0) en la página, los README, el instructivo y los comentarios, cuando el usuario lo pida.
- Actualizar los README de la tabla 0.8 y `docs/tesis/`, cuando el usuario lo pida.
- Medir numéricamente el error posicional (±1 mm) y la holgura; dejar registrada la prueba de Detener a mitad de un movimiento con la Pico 2 W.
- Lo que ya estaba pendiente: «Medir cero» (endpoint), qué hacer con `lecturas_por_punto > 1`, la física de la solución salina, los finales de carrera, la migración 001 y probar el APK en un teléfono real.

### 0.10 Punto de restauración

Esta versión es **la base y la referencia** para las modificaciones y mejoras que vienen (decisión del usuario, 2026-11-23). Ante cualquier problema o error, se compara con ella o se regresa a ella.

**Qué forma el punto de restauración:**

| Pieza | Dónde | Estado (comprobado el 2026-11-24) |
|---|---|---|
| Código | Commit `232ca28` (el código funcional: `8ad6a0d` + `9b3f81c`) | En git |
| Este registro (`CLAUDE.md` con la sección 0) | Commit `51dcb05` «Registro de la versión funcional (2026-11-23)», encima de `232ca28` | **Hecho**, subido a `origin/main` |
| Etiqueta de git | `base-funcional-2026-11-23`, anotada, sobre `51dcb05` | **Hecho**, subida a GitHub |
| Base de datos | `~/tms-respaldos/tms_db_base_funcional_2026-11-23.sql.gz` (1,2 MB; hecho con `sudo mysqldump`, «Dump completed on 2026-11-24 12:53:41») | **Hecho**: 6 tablas; 89 sesiones, 29 745 mediciones, 3 usuarios, 8 claves de configuración, 1 dispositivo, 2 sesiones de login |
| APK | `~/tms-respaldos/TMS-Monitor-3.0.0.apk` (39 MB, copia de `app/dist/`, que git ignora) | **Hecho**, SHA-256 igual al original |
| Firmware de la Pico | `firmware/` de la etiqueta (`pico-tms-2.3`) | En git |

Los respaldos viven solo en la laptop (`~/tms-respaldos/`, fuera del repositorio): si se cambia de equipo, hay que copiarlos aparte.

**Sesiones futuras:** la etiqueta no se mueve (marca el registro de la base); los cambios posteriores a este `CLAUDE.md` van en commits nuevos. Los commits, las etiquetas y el push los hace el usuario; no los hagas sin que lo pida.

**Cómo se hizo** (2026-11-24, lo ejecutó el usuario; sirve para un punto de restauración futuro):

```bash
git add CLAUDE.md && git commit -m "Registro de la versión funcional (2026-11-23)"
git tag -a base-funcional-2026-11-23 -m "Versión funcional en la mesa: Pico 2 W, firmware pico-tms-2.3"
git push && git push --tags
sudo mysqldump --single-transaction tms_db | gzip > ~/tms-respaldos/tms_db_base_funcional_2026-11-23.sql.gz
cp app/dist/TMS-Monitor-3.0.0.apk ~/tms-respaldos/
```

Con `-u tms_user -p` el volcado falló (error 1045, contraseña rechazada) y dejó un `.gz` vacío de 20 bytes; con `sudo` funcionó. Un respaldo correcto termina en `-- Dump completed on …` y no pesa unos pocos bytes.

**Cómo se usa:**

- **Ver qué cambió desde la base:** `git diff base-funcional-2026-11-23` (todo) o `git diff base-funcional-2026-11-23 -- ruta` (un archivo); `git log base-funcional-2026-11-23..HEAD` lista los commits posteriores.
- **Probar la base sin perder el trabajo nuevo:** `git stash` (si hay cambios sin commit) y `git switch --detach base-funcional-2026-11-23`; para volver, `git switch main` y `git stash pop`.
- **Regresar un archivo:** `git restore --source base-funcional-2026-11-23 -- ruta/del/archivo`.
- **Firmware:** cargar en la Pico los archivos de `firmware/` de la etiqueta (con Thonny) y comprobar que el latido informa `pico-tms-2.3`. `firmware/secretos.py` está fuera de git: las operaciones de git no lo tocan.
- **Servidor e interfaz:** con el código de la etiqueta, `cd server && npm ci` y `cd frontend && npm ci` (los `package-lock.json` están en git) y volver a compilar el frontend si se usa `dist/`. `server/.env` también está fuera de git y no cambia.
- **Base de datos:** solo hace falta restaurarla si una mejora cambió el esquema (una migración 010 o posterior) o dañó datos. El código de la base espera exactamente el esquema de la 009. Restaurar **reemplaza** las tablas y borra lo medido después: pide confirmación al usuario y haz antes un respaldo del estado actual. En la laptop y en la Raspberry: `gunzip -c ~/tms-respaldos/tms_db_base_funcional_2026-11-23.sql.gz | sudo mysql tms_db` (como root, igual que se hizo el volcado; `tms_user` no puede crear ni borrar tablas en la Raspberry).
- **App:** reinstalar en el teléfono el APK respaldado (`versionCode` 3).
- **Comprobar que la restauración quedó bien** (los mismos resultados de 0.4): `cd server && npm test` → 66/66; `cd firmware/pruebas_pc && python3 -m unittest prueba_logica` → 28/28; `python3 firmware_hall_1d/pruebas_pc/prueba_logica.py` → «TODO BIEN»; `cd app && npm run typecheck` sin errores; `GET /api/status` → `version` 3.0.0.

**Regla para las mejoras:** cada cambio que se haga a partir de aquí se anota en este `CLAUDE.md` como diferencia frente a esta base (qué cambió, por qué y cómo se verificó), para poder saber en todo momento qué hay de nuevo respecto de la versión que funcionaba.

### 0.11 Cambios frente a la base

> **Dónde quedó la sesión del 2026-11-24 (para retomar):** las tareas A, B y C están hechas y el usuario las registró en el commit `03dec5a` «Puntos de mejora». Después se hizo la **corrección del ritmo del previsualizador** (abajo), que está **sin commit**: `firmware/calibracion.py`, `firmware/config.py`, `firmware/pruebas_pc/prueba_logica.py` y este `CLAUDE.md`. En la mesa, el usuario ya midió con la 2.4: sesiones 123–126 (la 124 con 231/231 puntos y la 126 con 252/252); tuvo pausas de red de 3–4 s y una de 33 s (bucle bloqueado por HTTP, sin pérdida de datos) y dos apagones de la Pico al calibrar, que motivaron la corrección. **Pendiente del usuario:** subir `calibracion.py` y `config.py` a la Pico y probar el previsualizador (primero solo por USB y con los motores apagados). **En el servidor del usuario (puerto 4000) quedó una calibración activa** desde las 21:52 UTC: la Pico entra a calibrar al arrancar hasta que alguien la termine. Ahora la Pico lleva **12 archivos** (los 11 de antes más `calibracion.py`); `firmware/README.md` (línea 167) todavía lista 11. El usuario anunció una última corrección después del compact.

#### 2026-11-24 — Nombres X ↔ Y, Z de abajo hacia arriba y previsualizador de la bobina (sin commit todavía)

Pedido del usuario. Firmware **`pico-tms-2.4`**. **Sin migraciones ni cambios en la base**: no se tocó `tms_db` (todo se verificó contra una MariaDB temporal). `git diff base-funcional-2026-11-23` muestra todo.

**A. Nombres de los ejes X ↔ Y (solo lo que ve el usuario en la web).**
- *Por qué:* el asesor pidió que en el mapa lo que salía como X se llame Y y viceversa. La medición estaba bien: solo cambian las letras.
- *Qué:* `frontend/src/utils/geometria.js` tiene `NOMBRE_EJE = {x: 'Y', y: 'X', z: 'Z'}`, `EJES_VISTA` (orden X, Y, Z en pantalla) y `etiquetaZona` (muestra `y × x × z`). Se usan en la zona del panel (el campo «X» edita `zona.y`, el eje largo), el resumen de la malla (`ny × nx`), el modal de inicio, la tabla (columnas X = `yMM`, Y = `xMM`), el KPI de posición, el tooltip de la gráfica de líneas, los títulos de ejes y el hover de la sábana 3D, la leyenda del mapa 3D, los huecos del historial y Configuración › General y › Barrido (campos reordenados y renombrados; la ayuda de General ya dice descanso (0, 0, 0) con Z abajo, y se quitó `DESCANSO_MM`).
- *Qué NO cambia:* datos, API, base (`x_mm`, `zona_x_mm`, `limite_x_mm` siguen siendo el eje corto, 0–410), CSV (columnas `x_mm`, `y_mm` con los nombres del sistema), firmware (pines, `EJE_X`/`EJE_Y`, los logs de Thonny y sus mensajes de error siguen con los nombres internos), serpentina, Bx/By/Bz, `firmware_hall_1d/` y la app móvil (se adaptará después). Las sesiones 59–122 quedan como están.

**B. Z mide de abajo hacia arriba.**
- *Por qué:* en la mesa, con la 2.3, cada plano nuevo bajaba el sensor (el sentido + de Z bajaba). El usuario dejó Z en su punto más bajo (junto a la bobina): ese es el descanso y el inicio.
- *Qué:* `firmware/config.py`: `EJE_Z["invertir"] = True` (lo único que cambia del movimiento; X e Y igual), `FIRMWARE = "pico-tms-2.4"`. `motores.Mesa.homing()`: si Z tiene que bajar al descanso, primero X e Y a la altura actual y después baja Z (la misma regla de `mover_a`). `prueba_calibracion.py`: `INVERTIR_Z = True`. Comentarios de `main.py` y `banco.py` con el descanso (0, 0, 0). El arreglo de CHAN_ABORT de la 2.3 no se tocó. El procesamiento (z = 0 el plano más cercano a la bobina, standoff del simulador) no cambió.

**C. Previsualizador de la bobina (calibrar la corriente antes de medir).**
- *Web:* vista nueva `?vista=calibracion` («Previsualizar bobina», primera del menú ☰), `pages/CalibracionPage.jsx` y estilos `.cal-*` al final de `global.css`. Tres sliders (X, Y, Z en mm de máquina, recorrido completo de la mesa, mm y %, marcas 0/50/100 %; la orden sale al soltar, con el evento nativo `change`), estado (moviéndose / en posición / error), Bx/By/Bz/|B| en µT, medidor del uso del rango (componente mayor / fondo de escala nominal: 30 G = ±3000 µT) con avisos: **saturado** (OVFL), **cerca del tope** (≥ 80 %), **señal baja** (|B| < 2 %). Botones «Empezar a previsualizar» y «Terminar y volver al dashboard». Solo modo real y sin sesión abierta; el observador solo mira. Revisada con `web-design-guidelines` (corregido: anuncio del lector de pantalla solo al cambiar de nivel, aguja con `transform`, evento al soltar, mensaje de error con qué hacer) y diseñada con `frontend-design` dentro de los tokens existentes.
- *Servidor:* `services/calibracion.js` (estado en memoria; **no guarda nada en la base ni crea sesiones**), `controllers/calibracion.controller.js`, `routes/calibracion.routes.js`, validadores `validarInicioCalibracion`, `validarObjetivoCalibracion`, `validarLecturaCalibracion`; evento SSE `calibracion`. El latido acepta `limites_mm` y el estado `calibrando`, y responde `calibracion: {activa, objetivo, sensor} | null`. Iniciar una sesión (`mediciones.controller`), pasar a simulación (`configuracion.controller`) o un latido en simulación o con sesión abierta terminan la calibración.
- *Firmware:* `firmware/calibracion.py` (generador: va al objetivo con `mover_a`, mide en bucle, manda cada lectura a `POST /dispositivo/calibracion` y toma el objetivo de la respuesta; un objetivo fuera del recorrido se informa como error sin mover nada), `main.py` (fase `calibracion`, estado `calibrando`; al terminar, regreso al descanso; una sesión pendiente manda sobre la calibración), `cliente.latido` manda `limites_mm`, `config.CALIBRACION_PAUSA_MS = 150`.

**Verificación (2026-11-24):**
- `cd server && npm test` → **71/71** (5 nuevas en `tests/calibracion.test.js`). `npm run test:integracion` contra una MariaDB temporal → **11/11** (nueva: 409 en simulación y con sesión, 403 del observador, latido con la calibración, lectura convertida, 422/401, fin al iniciar una sesión, con DELETE y al pasar a simulación, sin sesiones nuevas).
- `firmware/pruebas_pc` → **31/31** (nuevas: `test_z_sube_desde_el_descanso`, `Calibracion.test_ciclo`, `Calibracion.test_latido_y_controlador`; `test_orden_de_los_ejes` ahora exige X e Y antes de bajar Z). `firmware_hall_1d` → «TODO BIEN». `vite build` sin errores.
- Firmware en el PC contra un servidor de prueba en el 4100 (base temporal): barrido 20 × 20 × 20 mm con paso 10 (27 puntos, Z 0 → 10 → 20, cierre solo, sin huecos, regreso a (0, 0, 0)); Detener a mitad de un movimiento de 100 mm (parada y regreso al descanso en 1,8 s); calibración desde la página (sliders con teclado, la mesa fue a X = 280, Y = 205 en nombres nuevos, |B| subió sobre el imán simulado, Z subió y el campo bajó, «Terminar y volver al dashboard» → descanso y dashboard); calibración activa + sesión nueva → la calibración terminó, la mesa volvió al descanso y midió los 9 puntos.
- En el navegador integrado: menú, sliders, lecturas en vivo, botón, tema claro, ancho de teléfono (sin desbordamiento) y las letras nuevas del dashboard.
- **Sin probar en la mesa real** (ver la lista de pruebas en la mesa, abajo).

**Corrección del mismo día — la Pico se desconectaba y se apagaba al calibrar.** En la mesa, la Pico 2 W perdía el USB (Thonny: «device disconnected») y apagaba el LED a los pocos segundos de entrar al previsualizador (dos veces: 21:52 y 22:00 UTC); los barridos 124–126 con la 2.4 iban bien. *Causa:* el bucle de calibración mandaba una petición HTTP por lectura con solo 150 ms de pausa (unas 6 por segundo, con una conexión TCP nueva cada vez y el radio Wi-Fi casi sin descanso); el barrido manda un lote cada 3 s. No se pudo distinguir entre caída de voltaje y bloqueo de la pila de red: el arreglo cubre las dos. *Qué cambió:* `firmware/calibracion.py` pasa todas las peticiones (lectura, «moviendo» y error) por `_informar` con turno (`_esperar_turno`, `_turno_libre`): como mucho una cada `CALIBRACION_PAUSA_MS` = **1000 ms** y, tras una petición sin respuesta, `CALIBRACION_ESPERA_FALLO_MS` = 5000 ms; se mide justo antes de enviar (lectura fresca) y el «moviendo» solo se manda si no rompe la pausa. `config.py` con los dos valores. *Verificado:* 32/32 en `firmware/pruebas_pc` (nueva `test_ritmo_de_peticiones`), Hall «TODO BIEN», 11/11 de integración; en el PC contra un servidor de prueba, 23 peticiones en 26,6 s (intervalos de ~1,0 s), movimiento a (205, 280, 10) y regreso al descanso al terminar. **Sin probar en la mesa.** Hay que subir a la Pico `calibracion.py` y `config.py`.

**Corrección de escala de los rieles (2026-11-24, solo frontend, sin commit).** El usuario midió que los mm del sistema están al doble (400 mm en la página = 200 mm reales) y pidió corregirlo **solo en la página**, sin tocar la Pico, el servidor ni la lógica. `frontend/src/utils/escalaMM.js` (`FACTOR_MM = 2`; con 1 se quita): lo que el usuario escribe se multiplica ×2 al mandarlo y lo que llega del servidor se divide ÷2 al mostrarlo, solo en la frontera con la API: `useSesionActiva` (sesión, lecturas, iniciar con zona y paso), `ConfigContext` (`barrido`: límites y paso predeterminado, sin el standoff; `general`: inicio; también el SSE y al guardar), `HistorialPage` (lista, notas, lecturas de la sábana, filtro de paso) y `CalibracionPage` (objetivo, límites, posición; el PATCH ×2). Textos de Configuración con el recorrido real (X 0–281, Y 0–205, Z 0–44 mm). **Siguen en mm del sistema:** el CSV (lo genera el servidor), los mensajes 422 del servidor, la base, el firmware y los logs de Thonny. Verificado: `vite build` y en el navegador contra el servidor del usuario (límites 400 × 500 × 60 → 200 × 250 × 30; sesión 127 con paso 30 → 15 mm).

**Pruebas pendientes en la mesa:** con Z abajo, cargar los archivos de `firmware/` (incluido `calibracion.py`) y comprobar el latido `pico-tms-2.4`; un barrido pequeño con 2–3 planos (Z debe **subir**) y regreso al descanso (X e Y primero, Z baja al final); Detener a mitad de un movimiento; el previsualizador (mover cada slider, ver lecturas, terminar); `prueba_calibracion.py` con Z = 5 debe subir.

### 0.12 Presentación del examen profesional (`presentacion/`, 2026-11-25 a 28)

Sin cambios en el sistema (`server/`, `frontend/`, `firmware/`, `app/`, `nginx/`) ni en la base: `tms_db` solo se leyó. Todo está en `main` de GitHub (lo subió el usuario).

**Qué es:**

- `presentacion/` es la presentación del examen en HTML: 16:9, 24 diapositivas (desde el 2026-11-29) y sin conexión.
- Parte de una conversión fiel de `Presentacion_TMS_v18.pptx`, con diapositivas rehechas o nuevas a pedido del usuario.
- Se abre con doble clic en `index.html` (Chrome o Edge).
- `presentacion/LEEME.md` explica cómo presentarla, las notas del orador (tecla N), el PDF (Ctrl + P, 24 páginas), los pasos y las figuras, y qué cambió frente al pptx.
- **Es distinta de `docs/presentacion/`** (las figuras de Anatomy y su `03-anatomy/ESTADO-FIGURA.md`), que no se toca salvo para copiar de ahí lo que el usuario pida.

**Publicada en GitHub Pages:** https://ohmpsh.github.io/Sistema-Estimulacion-Magnetica-Transcraneal/

- Sale de la rama huérfana `gh-pages`, con solo el contenido de `presentacion/` y un `.nojekyll`. La subió Claude a pedido del usuario el 2026-11-27, y Pages se activó solo; el repo es público.
- **No se actualiza con `main`.** Para actualizarla:
  1. `git archive main presentacion | tar -x -C <carpeta temporal> --strip-components=1` y `touch .nojekyll`;
  2. en esa carpeta, `git init -b gh-pages`, un commit y `git push -f git@github.com:OHMPSH/Sistema-Estimulacion-Magnetica-Transcraneal.git gh-pages`.

**Diapositivas:**

| N.º | Contenido |
|---|---|
| 1–3, 5, 6 | Las del pptx. La portada (1) dice desde el 2026-11-28 «Asesores: Dr. Pedro Martínez Ortiz · Ing. María Ivonne Gutiérrez Villalba» (la asesora solo va ahí, no en el póster de la 22) |
| 2 | Índice, con los números corridos y la tarjeta 19 («Problemáticas, conclusión y futuro», remite a la 21, la 22 y la 23) |
| 4 | Bobinas y su campo (Fig. D3, Bz); un paso sube las sábanas |
| 7 | Objetivo general, en grande, con el modelo 3D del sistema; llega en capas y un paso lo arma y mide |
| 8 | Objetivos específicos a la izquierda; el mismo modelo, midiendo, a la derecha |
| 9 | Capturas nuevas del dashboard en tres pasos |
| 10 | Historial en dos pasos |
| 11 | Diagrama de flujo corregido, en cuatro bloques, como SVG en línea |
| 12–15 | Cada bloque con su animación: acercamiento al módulo; lotes de la Pico a la laptop y al teléfono (dos veces); pantalla con sábanas |
| 16–17 | Tecnologías, con los textos corregidos y los mismos nombres y logos |
| 18 | Base de datos, con el entidad-relación real de `setup_db.sql` |
| 19 | Problemáticas en el desarrollo |
| 20 | «Tabla de costos» (2026-11-29, pedido del usuario): solo el título; la tabla se llenará después |
| 21 | Conclusión, con una animación en ciclo del sistema |
| 22 | Trabajo a futuro (2026-11-28, lo pidió el asesor): tres columnas (mesa y electrónica, medición, software y validación) con los pendientes de 0.9 y del póster. El de los apagones de la Pico 2 W se quitó a pedido del usuario (2026-11-28); siguen en la 19 como problemática «en estudio». Desde el 2026-11-29 «Software y validación» tiene un tercer pendiente: llevar el sistema a internet |
| 23 | Productividad (2026-11-28, lo pidió el asesor): el póster del CMIC 2026 con sus datos (sin la referencia IEEE: se quitó el 2026-11-28 a pedido del usuario, y los datos se centraron junto al póster); un clic abre su PDF (`presentacion/productividad/`) |
| 24 | Reconocimiento del CMIC 2026, en grande (el usuario pidió separarlo al final) |

**Figuras** (copias en `presentacion/figuras/` con un agregado final marcado «añadido en presentacion/»; las fuentes de `docs/` no cambiaron):

- `bobinas.html`: `?diapo=1&solo=1&comp=z&bajada=1`.
- `sistema.html`: `?diapo=1&guion=capas|medir|etapa2|etapa3|etapa4|bucle`.
- Cada una lleva su imagen de respaldo PNG, que se usa en el PDF y en la vista del orador.

**Alineación del texto (2026-11-28, pedido del usuario):** justificados los párrafos de varias líneas con ancho suficiente (3, 5, 6, 8, 19 y 20) y el objetivo general de la 7 (a pedido); a la izquierda los títulos, etiquetas, listas y las columnas o tarjetas angostas (16, 17, 18, 21 y los bloques 11–15), donde justificar abría huecos; centrados las insignias y el pie del diagrama de la 18; sin separación silábica (Chrome no la aplica en español de forma fiable). Detalle en `presentacion/LEEME.md`, sección 6.

**Cambios del 2026-11-29 (pedido del usuario: «no modifiques absolutamente nada más»):** portada con «Noviembre 2026»; el índice se llama «Tabla de contenido» (tarjeta 19 con «Costos (20), trabajo a futuro (22) y productividad (23 y 24)»); en la 3 se quitó «en modelos físicos salinos» (el trabajo no abarca el modelo físico; la tarjeta «Equipo existente» de la 17 todavía lo dice porque no se pidió); en la 5, 3 h por componente y 9 h en promedio para las tres; en la 16, sin «(Expo)» y logo de MicroPython en «Firmware» (`img/n16-micropython.png`); en la 17, foto de la bobina doble D en «Equipo existente» (`img/n17-bobina-doble-d.png`, recorte de la Figura 3.23 de la tesis, hecho con WPF porque no hay Pillow); diapositiva 20 «Tabla de costos» en blanco y las siguientes recorridas (21 conclusión, 22 trabajo a futuro, 23–24 productividad); en la 22, pendiente nuevo de llevar el sistema a internet. Lo anterior de esta sección usa la numeración vieja: de la 20 en adelante, súmale uno. `gh-pages` no se ha vuelto a subir con estos cambios.

> **Dónde quedó la sesión del 2026-11-30 (para retomar después del compact):**
> - **Sin commit** (el usuario los sube): `CLAUDE.md`, `presentacion/LEEME.md`, `presentacion/index.html`, `presentacion/js/notas.js` y las imágenes nuevas `presentacion/img/n16-micropython.png` y `presentacion/img/n17-bobina-doble-d.png` (git aún no las rastrea; sin ellas los logos salen rotos). `origin/main` estaba en `bc419b5`, sin la tabla de costos.
> - **GitHub Pages pendiente:** el usuario dijo «Sí, cuando lo suba». Cuando avise que hizo push, comprobar que `origin/main` tenga «Tabla de costos» y las dos imágenes, rehacer `gh-pages` (`git archive origin/main presentacion` → carpeta temporal en el scratchpad, sin `herramientas/`, `.nojekyll`, `git init -b gh-pages`, commit, `git push -f https://github.com/OHMPSH/Sistema-Estimulacion-Magnetica-Transcraneal.git gh-pages`) y verificar el enlace (curl buscando «Tabla de costos»). En Windows, previsualizar con la entrada `presentacion-windows` de `.claude/launch.json` (puerto 8765).
> - **Esperando un mensaje del usuario:** le di un prompt para la sesión de su trabajo escrito (la tesis). Esa sesión solo lee `presentacion/index.html` y devuelve un bloque para esta sesión con **Sección A** (cambios de texto: «Texto actual» exacto → «Texto nuevo» exacto, fuente en la tesis y motivo; objetivos 7 y 8 palabra por palabra del protocolo; filas de la tabla de costos si la tesis las tiene) y **Sección B** (guion por diapositiva de 17 a 20 min, tono natural, marcas [AVANZAR] y [CAMBIO DE PRESENTADOR], preguntas probables del jurado). No comunicarse con esa sesión. **Al recibirlo:** comprobar que cada «texto actual» coincida con `index.html` antes de cambiarlo; avisar si un texto nuevo no cabe en su caja en lugar de recortarlo; poner el guion de cada diapositiva en `js/notas.js` (claves 1–24, entre comillas invertidas; se ve con la tecla N); verificar en el navegador y actualizar el LEEME y esta sección.
> - Pendiente mencionado al usuario y no hecho: la tarjeta «Equipo existente» de la 17 todavía dice «modelos físicos salinos».
> - **Hecho el 2026-11-30 (con el bloque de la sesión de la tesis; el usuario eligió qué aplicar):** objetivos de la 7 (literal, 23 px) y la 8 (abreviados sin cambiar el significado); «de unas 9 horas a cerca de 30 minutos» en la 6; tabla de costos completa en la 20 (Tabla 26 de la tesis, total $156,172.71 MXN, clases `.tabla-costos`); sin MFB en la 22; guion en `js/notas.js`. El usuario rechazó el resto (imanes, Nginx «no aplicado», cambios de hardware de la 17, títulos nuevos, 76 min, 216 puntos) y pidió conservar las 9 horas y el pendiente de internet. Detalle en `presentacion/LEEME.md`. El usuario lo subió a `main` (`6381e23`, con las dos imágenes) y `gh-pages` se rehízo desde ahí el mismo día (commit `23ca3a7`, sin `herramientas/`).

**Términos y siglas (2026-11-28, pedido del usuario):** traducidos los anglicismos innecesarios (drivers → controladores, phantoms → modelos físicos, Edge Computing, app, shield, Sensado, 3-DOF, STEP/DIR, WLAN, seq); se quedan Dashboard (decisión del usuario), backend y frontend, y términos técnicos sin equivalente usual. Los objetivos (7 y 8) no se tocan: deben coincidir con el protocolo. Cada sigla se describe una vez: en el texto corrido (ESIME, IoT, SAVD, MVC, USB, MFB) o en una nota `.nota-siglas` en la esquina inferior (8, 12–18 y 22; la de la 8 tiene SQL y MVC, que así queda descrito dos veces, a pedido del usuario). Lista completa en `presentacion/LEEME.md`, sección 6.

**Pasos:** `data-pasos` en la sección y `data-desde` / `data-hasta` en las piezas. La presentación manda `{tipo:'paso'}` a los iframes, y las figuras y la ventana del orador le devuelven `{tipo:'tecla'}`.

**Capturas de las diapositivas 9 y 10:**

- Frontend compilado aparte, sin tocar `frontend/`, contra un servidor de prueba en el 4100 y una MariaDB temporal en el 3307. La temporal se borró.
- Se usó la sesión real 126, reproducida con su número, y la sábana de la 124.

**Datos y decisiones:**

- **Cifras:** todas salen de esta guía o de la base. Ejemplos: el barrido de 777 puntos en 9,4 min (sesión 113) y los recorridos de 281 × 205 × 44 mm reales.
- **Conclusión:** da por cumplidos los cinco objetivos, porque el usuario confirmó la Pi 5 y la app (ver 0.9).
- **Sin comprobar, dejados como en el pptx:** «Alimentación 5 V/12 V y PCB», «Raspberry Pi 5 (8 GB) con SSD» y «Equipo existente».
- **Logo de «Firmware»:** el de C++ se conservó a pedido, aunque el texto diga MicroPython.

**Productividad (dato del usuario, 2026-11-28):** póster «Arquitectura integral para la automatización y monitoreo remoto de mediciones electromagnéticas en experimentos de estimulación magnética transcraneal» (C. G. Pérez-Nava, M. Silva-Hernández, P. Martínez-Ortiz), Simposio de Propagación y Antenas del Congreso Multidisciplinario IEEE Cinvestav (CMIC) 2026, 16 de octubre de 2026, Cinvestav Zacatenco. El póster y el reconocimiento están en `presentacion/productividad/` (copias de los PDF que dio el usuario). El póster afirma que medir nueve cuadrantes con el método actual toma cerca de 3 h; la diapositiva 21 usa esa cifra como dato del póster. Nombres en formato IEEE: iniciales del nombre y apellidos completos (los dos apellidos unidos con guion se conservan): «C. G. Pérez-Nava, M. Silva-Hernández y P. Martínez-Ortiz». La tarjeta con la referencia (se quitó de la diapositiva el 2026-11-28) decía: autores, “Título,” presentado en el 3.er Congreso Multidisciplinario IEEE Cinvestav (CMIC 2026), Ciudad de México, México, 16 oct. 2026. «3.er» sale del pie del póster. La rama `gh-pages` se volvió a subir el 2026-11-28 (commit `6e35917`) con las 23 diapositivas, armada desde la carpeta de trabajo (sin `herramientas/`), porque la 21 a la 23 todavía no tenían commit en `main`. Se volvió a subir el mismo día (commit `657bce1` de `gh-pages`, armado con `git archive` de `main` en `3f6309f`, sin `herramientas/`) con la asesora en la portada, la alineación, los términos en español y las notas de siglas; comprobado en el enlace de Pages.

**Verificación (2026-11-27):**

- `presentacion/herramientas/recorrer.mjs` recorre las 20 diapositivas y sus pasos con el `headless_shell` de Playwright por CDP, y reporta errores e imágenes rotas.
- Sin errores en una copia limpia de `origin/main` y en el enlace de Pages.
- PDF de 23 páginas de 10 × 5,625 in (2026-11-28).
- **Sin probar:** en Windows y en un teléfono.

---

## 1. Qué es el proyecto

Sistema de adquisición y visualización de datos para la tesis de ingeniería (IPN, ESIME Zacatenco) sobre la **caracterización del campo magnético** en un montaje de estimulación magnética transcraneal (TMS) sobre un phantom de solución salina.

- Un sensor recorre una malla sobre una **zona de muestreo** X × Y × Z que elige el operador en cada sesión (por defecto toda la base: **60 × 60 mm** y planos Z de **0 a 20 mm**; los límites de la base se configuran, ver 7.0). El **paso de medición** se elige al iniciar cada sesión (ver 7.0) y se aplica **igual en X, Y y Z**:

  | Paso | Malla X-Y | Planos Z (mm) | Puntos por sesión |
  |---|---|---|---|
  | 0,5 cm (5 mm, el de siempre) | 13 × 13 | 0, 5, 10, 15, 20 | **845** |
  | 1 cm (10 mm) | 7 × 7 | 0, 10, 20 | 147 |
  | 2 cm (20 mm) | 4 × 4 | 0, 20 | 32 |

  Desde el 2026-11-10 el paso es **libre** (en mm, con un decimal; ver 7.0): los de la tabla son solo los más usados. Por ejemplo, 7,5 mm da 9 × 9 × 3 planos = 243 puntos.
- Por cada punto se guardan las tres componentes Bx, By, Bz (en **µT**) y su módulo |B|.
- Los datos los genera el **simulador del servidor** (modo simulación) o los mide la **Raspberry Pi Pico 2 W** con la mesa y el QMC5883P y los manda por Wi-Fi (modo real, funcionando desde noviembre de 2026; ver la sección 0).

### Hardware (confirmado por el usuario)

| Pieza | Detalle |
|---|---|
| Servidor | Raspberry Pi 5 con Node.js, MariaDB y Nginx. **Esta carpeta NO es la Raspberry**: el usuario descargará el proyecto ahí y lo levantará después. |
| Microcontrolador | **Raspberry Pi Pico 2 W** (RP2350, MicroPython 1.29) en la mesa desde noviembre de 2026; el firmware también funciona en la **Pico W** (RP2040): `motores.py` detecta el chip (ver la nota «Pico 2 W: cuelgue al detener»). |
| Sensor magnético (3 ejes) | Módulo **QMC5883P** por I2C, dirección **0x2C** (confirmado y funcionando, 2026-11-12). La tienda lo vendía como HMC5883L, pero **no lo es**: ni HMC5883L (0x1E) ni QMC5883L (0x0D). Rangos de 2, 8, 12 y 30 G; 200 Hz. Ficha completa en [docs/sensor-qmc5883p.md](docs/sensor-qmc5883p.md). |
| Sensor Hall (1 eje) | **49E** (SS49E) lineal, analógico, en GP26/ADC0 con 3,3 V: unos 9,24 mV/mT y unos 0,09 mT por cuenta del ADC. Lo usa el firmware de prueba [firmware_hall_1d/](firmware_hall_1d/README.md). |
| Posicionamiento | Mesa cartesiana XY con motores NEMA 17 y husillos T8 (0,04 mm por paso teórico). Requisito: error posicional menor que ±1 mm. Desde el 2026-11-14, en el firmware X es el eje corto (0–410 mm, GP10/GP11), Y el largo (0–562 mm, GP12/GP13) y Z 0–88 mm, como en `prueba_calibracion.py`; sin finales de carrera. **Descanso según el código vigente: (0, 0, 0)** (`POSICION_ARRANQUE_*_MM`; el 2026-11-14 fue X = 0, Y = 562, Z = 88, pero mandaba Y y Z contra su tope) y cada medición empieza en el origen **(0, 0, 0)**. 50 pulsos/mm en los tres ejes |
| Red | Hotspot de un iPhone, con salida a internet. Varias personas (el director, un ingeniero, el tesista y un compañero) miran el dashboard a la vez desde laptops y teléfonos. |

**Los sensores son solo de prueba.** El usuario sabe que ni el QMC5883P ni el Hall 49E miden el pulso real de la bobina TMS. **No vuelvas a señalarlo** ni lo uses como argumento en contra de nada.

**Cómo funciona el QMC5883P** (resumen; lo demás está en `docs/sensor-qmc5883p.md`):
- **Conexión probada:** SDA → GP0 (pin 1), SCL → GP1 (pin 2), VCC → 3V3(OUT) (pin 36), GND → pin 38; I2C0 a 100 kHz. El firmware cliente de `firmware/` ya usa esta conexión (2026-11-12).
- **Inicialización:**
  1. Chip ID `0x00` = `0x80`.
  2. `0x29 ← 0x06` (signo de los ejes).
  3. `0x0B ← bits_rango << 2` (Set/Reset y rango).
  4. `0x0A ← 0xCD` (modo normal, 200 Hz). **Sin este paso, todo vale 0.**
  5. Esperar 20 ms.
- **Lectura:**
  - Esperar `DRDY` (`0x09` bit 0, con un límite de 100 ms).
  - Leer 6 bytes desde `0x01` con `struct.unpack('<hhh')`: orden **X, Y, Z**, **byte bajo primero**, de −32768 a 32767.
  - La saturación es el bit **OVFL** (`0x09` bit 1), **no** −4096.
- **Rangos** (`0x0B`, bits 3–2):

  | Rango | Bits | Cuentas/G | Máximo |
  |---|---|---|---|
  | 30 G | 0 | 1000 | ±3000 µT |
  | 12 G | 1 | 2500 | ±1200 µT |
  | 8 G | 2 | 3750 | ±800 µT |
  | 2 G | 3 | 15000 | ±200 µT |

  Conversión: µT = cuentas / (cuentas/G) × 100.
- **Medición:** se promedian N lecturas, y el fondo (Tierra + entorno, con la bobina apagada) se mide y se resta. Ante un `OSError`, se vuelve a inicializar.
- Los programas independientes que funcionan son `firmware/prueba_qmc5883p.py` y `firmware/medicion_campo_qmc5883p.py`; el firmware cliente lo usa desde `firmware/sensor.py` (clase `QMC5883P`).
- La biblioteca de Arduino que trajo el módulo (Adafruit HMC5883) no servía para este chip y se borró el 2026-11-12 a pedido del usuario (recuperable desde git).

El "+5 mm" que aparece en la simulación es el **standoff**: la separación física entre la bobina y el elemento sensor. El **origen de coordenadas** es el hotspot, debajo del centro de la bobina, aunque el código actual usa x, y de 0 a 60 mm con el centro en 30.

**Python no se usa** en el proyecto: ignora cualquier mención a un puente con Python.

### Acceso de administrador (decisión del usuario, 2026-11-09)

El sistema trae un acceso **admin / admin**, sin cambio obligatorio de contraseña, **en desarrollo y en la Raspberry**. Se crea o restaura con `npm run crear-admin -- --predeterminado` (no aplica la longitud mínima de 8). Ya existe en la base local del usuario. Las sesiones de Claude lo usan para verificar en el navegador y con curl, y **no deben borrarlo ni cambiarle la contraseña**. El usuario conoce el riesgo de que cualquiera en el hotspot pueda entrar como admin; no lo vuelvas a discutir, como mucho recuérdalo una vez en la guía de despliegue.

---

## 2. Restricciones del usuario (obligatorias)

1. **No tocar `nginx/tms.conf`.** La arquitectura es MVC detrás de un proxy inverso y se queda así. Su `proxy_pass http://127.0.0.1:4000/;` **quita el prefijo `/api`**. Por eso Express monta el router dos veces: en `/api` (para el proxy de Vite en desarrollo) y en `/` (para Nginx en producción). Cualquier arreglo de rutas se hace del lado de Express.
2. **No cambiar las tecnologías**: React 18 + Vite 5 en el frontend; Node.js 20 + Express 4 + mysql2 en el backend; MariaDB; Chart.js, Three.js y Plotly para las gráficas; Bootstrap 5 y Bootstrap Icons. Se mantiene el **MVC** en el backend (routes → middleware → controllers → models, más `services/` para la lógica compartida).
   - **No agregues frameworks ni librerías nuevas** (nada de react-router, zod, ajv, express-session, passport, bcrypt, cookie-parser ni Vitest) salvo que el usuario lo apruebe. Usa lo que trae Node: `node:crypto` (`scrypt`, `randomBytes`), `node:test` y `node:assert`.
   - Sí está permitido cambiar a una **variante del mismo paquete**, como `plotly.js-gl3d-dist-min` en lugar de `plotly.js`.
3. **Los colores del modo oscuro no cambian**: son los de `:root` en `frontend/src/styles/global.css`. Se puede **agregar** un modo claro. **Excepción pedida por el usuario (2026-11-13, trabajo de tesis):** los colores de los *datos* son sobrios: Bx `#0072B2`, By `#D55E00`, Bz `#009E73` (Okabe–Ito) en la gráfica de líneas, la tabla y los ejes del mapa 3D; \|B\| en el color del texto; planos Z en azul pizarra (`--z0`…`--z4`, del más oscuro al más claro); rayas de los indicadores en `--acento-dato` salvo la guinda. Los neón base (`--cyan`, `--emerald`, `--yellow`…) se quedan para los estados (en línea, simulación, real) y la guinda no cambia. La sábana 3D (Plotly) tiene estilo de figura científica desde el 2026-11-13 (ver la nota «Tiempo estimado y sábana 3D»).
4. **No se quitan gráficas ni datos** del dashboard: la gráfica de líneas Bx/By/Bz, el mapa 3D (Canvas3D; desde el 2026-11-13, a pedido del usuario, dibuja puntos medidos en vez de flechas), la sábana 3D de Plotly (Superficie3D), la tabla de lecturas, las tarjetas KPI y el historial. Se pueden reordenar y ajustar (forma, ejes, escalas), pero su uso y sus datos se mantienen.
5. **Los commits los hace el usuario.** No hagas `git commit` ni `git push`, ni crees ramas, salvo que te lo pida.
6. Para el frontend, el usuario quiere sus skills: **`web-design-guidelines`** para revisar y **`frontend-design`** para corregir.
7. Responde en **español**, en prosa completa. Nada de modo caveman.

---

## 3. Arquitectura actual

```
PT/
├── CLAUDE.md                     ← este archivo
├── COMANDOS.md                   ← guía completa de instalación en la Raspberry Pi 5 (Fase 8)
├── README.md                     ← descripción real del sistema
├── deploy/tms-server.service     ← unit de systemd (usuario tms, Restart=on-failure)
├── docs/fase7-revision-diseno.md ← revisión de interfaz, plan de diseño y contrastes
├── docs/prompts-sesiones.md      ← prompts de cada fase pendiente
├── docs/instructivo-calibracion-y-conexiones.md ← cableado de los 3 TB6600 con pines físicos y calibración de pasos/mm
├── docs/firmware-pico-w.md       ← protocolo de la Pico W, token, NTP, hotspot, sensor QMC5883P (sección 4) y contrato de la serpentina (sección 7)
├── docs/sensor-qmc5883p.md       ← el magnetómetro real: conexión, registros, rangos, medición; sección 6: lo hecho en el firmware y lo que le falta al servidor
├── docs/prompts-qmc5883p-y-serpentina.md ← prompts (2026-11-12): firmware cliente con QMC5883P y serpentina (hecho); servidor y página para el QMC5883P (pendiente)
├── firmware/                     ← firmware MicroPython FINAL de la Pico W (2026-11-10; QMC5883P y serpentina 2026-11-12; guía en firmware/README.md):
│                                    versión pico-tms-2.3 (Pico 2 W o Pico W); config.py (X corto, Y largo, descanso (0, 0, 0), punto de inicio y sentido X+, Y+, Z+), main.py, red.py, cliente.py,
│                                    sensor.py (QMC5883P, dos formatos de envío), motores.py (PIO + DMA, TB6600, holgura por eje, arranque_mm),
│                                    barrido.py (serpentina; zona desde inicio_medicion), led.py, registro.py, banco.py (prueba de banco y calibración),
│                                    prueba_calibracion.py (independiente, para Thonny: X/Y/Z en mm y regreso al origen),
│                                    prueba_qmc5883p.py y medicion_campo_qmc5883p.py (QMC5883P, independientes, funcionan),
│                                    prueba_hall_49e.py (Hall 49E en el ADC, independiente),
│                                    secretos_ejemplo.py (secretos.py está en .gitignore), pruebas_pc/ (stubs con un QMC5883P falso y tests en CPython)
│                                    y pico_w_cliente_ejemplo.py (el ejemplo anterior, solo referencia)
├── firmware_hall_1d/             ← copia del firmware para el Hall 49E de un eje (2026-11-11; guía en su README.md):
│                                    sensor_hall.py (nuevo), barrido.py y main.py adaptados, el resto copiado sin cambios;
│                                    secretos.py local (en su propio .gitignore) y pruebas_pc/ (usa los stubs de firmware/)
├── app/                          ← app Android «TMS Monitor» (Expo SDK 57, React Native 0.86, TypeScript; 2026-11-16): replica la web
│                                    contra la misma API (HTTP al puerto 4000); guía en app/README.md; APK en app/dist/ (ignorado por git)
├── capturas-tesis/ · capturas-faltantes/ · capturas-tesis-app-movil/ ← capturas para la tesis con su LEEME.md (2026-11-15 a 17)
├── docs/tesis/ · docs/tesis.zip  ← informe técnico para el revisor de la tesis (19 archivos, 2026-11-14; desactualizado, ver 0.7)
├── docs/prompt-informe-tesis.md  ← prompt con que se pidió ese informe
├── nginx/tms.conf                ← NO TOCAR
├── server/                       ← Node.js + Express (ESM, "type":"module")
│   ├── server.js                 ← entrada: dotenv, testConnection, iniciarServicios y listen
│   ├── app.js                    ← crearApp() (cors, json(100kb), routers en /api y /, errores) e iniciarServicios()
│   ├── .env / .env.example       ← el .env está ignorado por git
│   ├── setup_db.sql              ← crea la BD, el usuario (permisos mínimos) y las tablas
│   ├── migrations/001_sesiones_hora_local_a_utc.sql
│   ├── migrations/002_usuarios.sql            ← tablas usuarios y sesiones_login (Fase 2)
│   ├── migrations/003_configuracion.sql       ← configuracion y sesiones.origen/paso_mm/medio (Fase 3)
│   ├── migrations/004_dispositivo.sql         ← dispositivos y mediciones.seq/raw/saturado/ts_dispositivo (Fase 4)
│   ├── migrations/005_trazabilidad.sql        ← DOUBLE en mediciones; metadatos y borrado lógico en sesiones (Fase 5)
│   ├── migrations/006_paso_libre.sql          ← sesiones.paso_mm DECIMAL(4,1): paso libre en mm (2026-11-10)
│   ├── migrations/007_zona_muestreo.sql       ← sesiones.zona_x/y/z_mm y barrido → límites de la base (2026-11-10)
│   ├── migrations/008_sensor_qmc5883p.sql     ← configuracion.sensor → QMC5883P de 30 G (sin tocar tablas ni datos; 2026-11-12)
│   ├── migrations/009_inicio_medicion.sql     ← clave general (punto de inicio de la medición) y sesiones.config_general (2026-11-13)
│   ├── config/database.js        ← pool de mysql2, timezone 'Z', SET time_zone '+00:00'
│   ├── config/barrido.js         ← lee la configuración: tamanoPlacaMM(), mallaParaPaso(paso), limiteCampoUT()
│   ├── config/roles.js           ← ROLES ('admin','operador','observador') y TEMAS
│   ├── middleware/cors.js        ← orígenes de CORS_ORIGINS; un origen ajeno no recibe cabeceras (sin 500)
│   ├── middleware/auth.js        ← leerCookie, requiereLogin → req.usuario y req.sesionLoginId, requiereRol(...),
│   │                                requiereDispositivo (Bearer de la Pico → req.dispositivo)
│   ├── middleware/validar.js     ← validarIdSesion → req.idSesion, validarNuevaSesion, validarFiltrosSesiones,
│   │                                validarLatido, validarLoteDispositivo, validarCambiosDispositivo (Fase 4),
│   │                                y los de la Fase 2: validarLogin,
│   │                                validarCambioPassword, validarPreferencias, validarIdUsuario,
│   │                                validarNuevoUsuario, validarCambiosUsuario, validarPasswordNueva
│   │                                (400 si falta algo o el tipo es incorrecto, 422 si un valor es inválido)
│   ├── middleware/errores.js     ← 404 y manejador de errores, siempre en JSON
│   ├── routes/auth.routes.js · usuarios.routes.js · mediciones.routes.js · dispositivo.routes.js
│   ├── controllers/auth.controller.js · usuarios.controller.js
│   ├── controllers/mediciones.controller.js  ← sesiones y mediciones; delega en services/
│   ├── controllers/configuracion.controller.js · routes/configuracion.routes.js
│   ├── controllers/dispositivo.controller.js  ← estado, token, latido y lotes de la Pico W
│   ├── models/Configuracion.js   ← SQL de la tabla configuracion (acepta JSON ya convertido o como texto)
│   ├── models/Medicion.js        ← SQL; insertarMedicion solo inserta si la sesión está abierta;
│   │                                insertarLote: transacción con FOR UPDATE sobre la sesión (idempotente por seq)
│   ├── models/Dispositivo.js     ← SQL de dispositivos (token como SHA-256)
│   ├── models/Usuario.js         ← SQL de usuarios; actualizar() protege al último admin con FOR UPDATE
│   ├── models/SesionLogin.js     ← SQL de sesiones_login
│   ├── services/passwords.js     ← scrypt (hashPassword, verificarPassword, errorDePassword)
│   ├── services/sesionUsuario.js ← token, SHA-256, cookie tms_sesion, limpieza horaria
│   ├── services/limiteIntentos.js ← 5 fallos por usuario+IP en 15 min, en memoria
│   ├── services/configuracion.js ← caché en memoria; cargar() antes del listen; actualizar() valida, guarda y difunde
│   ├── services/validacionConfiguracion.js ← reglas por clave (puro); MODELOS_SENSOR, RANGOS_QMC5883P y ganancias del
│   │                                HMC5883L; SENSOR_POR_MODELO; limiteSensorUT() según el modelo
│   ├── services/tiempoReal.js    ← SSE: ids, búfer de 2000, Last-Event-ID, retry 3000, drain, resincronizar, ping de 25 s
│   ├── services/bufferEventos.js ← puro: búfer circular del SSE
│   ├── services/trazabilidad.js  ← puro: calcularHuecos, encabezadoCSV, lineaCSV, nombreArchivoCSV
│   ├── services/version.js       ← versión de package.json + commit (git rev-parse --short HEAD)
│   ├── services/sesiones.js      ← una sola sesión abierta (cola de promesas), iniciar/finalizar, cierre de huérfanas
│   ├── services/ingesta.js       ← registrarMedicion (simulador: seq desde 1, desborde → saturado) y
│   │                                registrarLoteDispositivo (Pico W); valida, |B|, inserta, difunde
│   ├── services/conversionSensor.js ← puro: cuentas → µT de los dos modelos (QMC5883P 16 bits / HMC5883L −4096),
│   │                                campo saturado (bit OVFL), validación de lecturas, clasificarLote, utACrudo
│   ├── services/dispositivo.js   ← estado de la Pico en memoria, temporizador de 1 s, event: dispositivo
│   ├── services/simulador.js     ← setTimeout encadenado sobre la malla de la sesión; usa ingesta.js
│   ├── services/simulacionPura.js · fisicaEspira.js · aleatorio.js · geometria.js ← puros, con tests
│   ├── tests/*.test.js           ← unitarios (npm test = test:unit): simulador, conversion, ingesta-dispositivo,
│   │                                trazabilidad, passwords (y límite de intentos), validadores — 66 pruebas
│   ├── tests/integracion/        ← helper.js + api.integ.js (npm run test:integracion, contra tms_db_test)
│   ├── tests/setup_test_db.sql   ← setup_db.sql con el nombre tms_db_test
│   ├── scripts/crear-admin.js    ← npm run crear-admin (o ADMIN_PASSWORD=…; --predeterminado = admin/admin)
│   └── scripts/emular-pico.js    ← npm run emular-pico -- --token … (latido, lotes, pérdidas, duplicados)
├── frontend/                     ← React 18 + Vite 5
│   ├── vite.config.js            ← proxy /api → 127.0.0.1:4000; build.outDir '../dist'
│   ├── index.html                ← aplica el tema guardado antes de pintar; nada de CDN
│   └── src/
│       ├── main.jsx              ← importa Bootstrap, iconos y las fuentes (@fontsource); envuelve App en AuthProvider
│       ├── App.jsx               ← login / cambio forzado / Shell (Navbar + MenuLateral + página de la URL);
│       │                            useSesionActiva vive aquí para no perder datos al cambiar de página
│       ├── api/cliente.js        ← apiFetch, enviarJSON, leerJSON; credentials 'same-origin'; un 401 devuelve al login
│       ├── context/AuthContext.jsx   ← useAuth(): usuario, iniciarSesion, cerrarSesion, cambiarPassword, guardarPreferencias
│       ├── context/ConfigContext.jsx ← useConfig(): config, opciones, modoOperacion, guardarClave, tema/temaEfectivo/
│       │                                cambiarTema (data-theme + data-bs-theme + color-scheme), reducirMovimiento
│       ├── pages/                ← LoginPage · CambiarPasswordPage · DashboardPage · HistorialPage · ConfiguracionPage
│       ├── utils/geometria.js    ← PASOS, MEDIOS, MODOS, mallaDePaso(barrido, paso), indiceEnMalla (mismo cálculo que el servidor)
│       ├── utils/formato.js      ← Intl: numero(v, decimales), fechaHora(v, zona), horaPrecisa, diaLocal, duracion
│       ├── hooks/useStream.js       ← un único EventSource compartido (useEventoStream, useAlConectarStream)
│       ├── hooks/useSesionActiva.js ← carga /sesiones/activa al (re)conectar y con `resincronizar`; dedup por seq;
│       │                               un render por cuadro (rAF); iniciar/detener con guardia contra doble clic
│       ├── hooks/useDispositivo.js  ← estado de la Pico W y texto "hace N s" recalculado cada segundo
│       ├── hooks/useNavegacion.js   ← ?vista=dashboard|historial|configuracion&seccion=… con la History API
│       ├── hooks/useTokensTema.js   ← lee los tokens CSS del tema para Chart.js, Three.js y Plotly
│       ├── hooks/useServerStatus.js ← consulta /api/status cada 15 s
│       ├── components/layout/  Navbar.jsx · MenuLateral.jsx (role="dialog", foco atrapado, Esc, ✕, clic fuera)
│       ├── components/charts/  LineChart.jsx · Canvas3D.jsx · Superficie3D.jsx (lazy, plotly.js-gl3d-dist-min)
│       ├── components/panels/  ControlPanel.jsx (velocidad, paso, medio, progreso)
│       ├── components/ui/      KpiCards.jsx · DataTable.jsx · LimiteErrores.jsx
│       ├── components/modals/  StartModal · StopModal · ModalConfirmacion (refs + useModalBootstrap; sin globales)
│       ├── components/config/  SeccionFormulario (genérico por clave; botón de relleno opcional) · SelectorModeloSensor · SeccionUsuarios · SeccionDispositivo · TokenDispositivo
│       └── styles/global.css     ← :root (oscuro, intacto) + tokens semánticos + [data-theme="light"]
```

### Recorrido de una medición (desde la Fase 3)

0. El usuario inicia sesión (`POST /api/auth/login`); todas las peticiones siguientes, incluido el SSE, llevan la cookie `tms_sesion`.
1. Al abrir el dashboard, el navegador lee `GET /api/configuracion` (configuración, opciones y la sesión abierta, si hay) y se suscribe al SSE.
2. Un operador o admin elige velocidad, paso y medio en la barra del panel y confirma: `POST /api/sesiones {modo, paso_mm, medio}`. El servidor crea la sesión (409 si ya hay otra), con `origen` según `modo_operacion`, y difunde `event: sesion {tipo:'iniciada', sesion}` con su geometría.
3. En simulación, `services/simulador.js` recorre la malla de la sesión (x → y → z) con `setTimeout` encadenado a `ms_por_punto[modo]`. En modo real, la Pico W pregunta en cada latido si hay sesión (`sesion_activa`) y manda lotes de cuentas crudas a `POST /api/dispositivo/mediciones`.
4. Todo pasa por `services/ingesta.js`: valida contra la malla de la sesión, numera o respeta `seq`, convierte (Pico) o marca como saturado el eje que pasa del fondo de escala (simulador), calcula |B|, guarda con la hora del servidor en UTC y difunde `event: medicion`.
5. **Todos** los navegadores dibujan solo lo que llega por SSE (y lo ya medido, con `GET /sesiones/activa` al conectarse), y descartan las lecturas de otra sesión. Nadie genera datos en el navegador.
6. Al recorrer toda la malla, la sesión simulada se cierra sola; también se puede cerrar con `PUT /api/sesiones/:id`. Al cerrar se calculan `puntos_recibidos` y `huecos`, y se difunde `event: sesion {tipo:'finalizada', motivo:'completa'|'manual', sesion}`.
7. El historial usa `GET /api/sesiones` (filtros en el servidor) y el CSV lo genera el servidor (`GET /api/sesiones/:id/csv`).

### API actual (todas las rutas responden también sin el prefijo `/api`)

Roles: **público** = sin sesión; **sesión** = cualquier usuario con login; **op** = operador o admin; **admin** = solo admin. Sin cookie válida, toda ruta no pública responde **401**; con un rol insuficiente, **403**. Mientras el usuario tenga `debe_cambiar_password`, todo responde **403** salvo `/auth/yo`, `/auth/cambiar-password` y `/auth/logout`.

| Método y ruta | Rol | Qué hace | Códigos |
|---|---|---|---|
| `GET /api/status` | público | Health-check: `version` (package.json), `commit`, `version_software`, `modo_operacion` | 200 |
| `GET /api/configuracion` | sesión | `{data:{general, modo_operacion, barrido, …}, opciones:{pasos_sugeridos_mm, paso_min_mm, max_puntos_sesion, medios, modelos_sensor, rangos_qmc5883p:[{rango_g, cuentas_por_g, fondo_ut}], ganancias_hmc5883l}, sesion_activa}` | 200 |
| `PUT /api/configuracion/:clave {valor}` | admin | `valor` puede ser parcial en las claves que son objetos (se mezcla). Difunde `event: configuracion` | 200, 400, 404 clave desconocida, 409 (general, modo, barrido o sensor con sesión abierta), 422 |
| `POST /api/auth/login {usuario,password}` | público | Crea la cookie `tms_sesion` (el usuario se normaliza a minúsculas) | 200, 400, 401 (mensaje único), 429 con `Retry-After` |
| `POST /api/auth/logout` | sesión | Borra la fila de `sesiones_login` y la cookie | 200 |
| `GET /api/auth/yo` | sesión | Usuario actual `{id,usuario,nombre,rol,debe_cambiar_password,preferencias}` | 200 |
| `POST /api/auth/cambiar-password {actual,nueva}` | sesión | Cambia la contraseña, apaga `debe_cambiar_password` y cierra las **demás** sesiones del usuario | 200, 400, 422, 429 |
| `PATCH /api/auth/preferencias {tema}` | sesión | `tema`: `oscuro`, `claro` o `sistema`; se mezcla con el JSON existente | 200, 400, 422 |
| `GET /api/usuarios` | admin | Lista sin hashes | 200 |
| `POST /api/usuarios {usuario,nombre,rol,password}` | admin | Crea con `debe_cambiar_password` | 201, 400, 409 si ya existe, 422 |
| `PATCH /api/usuarios/:id {nombre?,rol?,activo?}` | admin | Desactivar borra sus sesiones de login | 200, 400, 404, 409 último admin, 422 |
| `POST /api/usuarios/:id/restablecer-password {password}` | admin | Deja `debe_cambiar_password` y cierra sus sesiones | 200, 400, 404, 422 |
| `GET /api/stream` | sesión | SSE con `id:` y los eventos `medicion`, `sesion`, `configuracion`, `dispositivo` y `resincronizar`; reenvía desde `Last-Event-ID` (búfer de 2000) | — |
| `POST /api/sesiones {modo, paso_mm?, medio?, zona_mm?: {x, y, z}}` | op | Crea la sesión (7.0) y arranca el simulador en modo simulación. Sin `zona_mm`, toda la base. Responde `{sesionId, sesion}` con `zona_mm`, `grid_nx`, `grid_ny`, `z_levels_mm` y `puntos_esperados` | 201, 409 si ya hay otra abierta, 422 |
| `PUT /api/sesiones/:id` | op | Cierra la sesión y detiene el simulador | 200, 404, 409 si ya estaba cerrada |
| `GET /api/sesiones?modo=&paso_mm=&medio=&origen=&incluir_eliminadas=` | sesión | Lista con COUNT, MAX y MIN (sin saturadas), `saturadas`, metadatos de la Fase 5 (`usuario_id`, `iniciada_por`, `notas`, `puntos_esperados`, `puntos_recibidos`, `huecos`, versiones, `eliminada_en`). Excluye las eliminadas salvo `incluir_eliminadas=1` (solo admin). Incluye `activa` | 200, 403, 422 |
| `GET /api/sesiones/activa` | sesión | `{sesion, mediciones}` de la sesión abierta (mismo formato que `event: medicion`), o `{sesion: null, mediciones: []}` | 200 |
| `PATCH /api/sesiones/:id {notas}` | admin u operador que la inició | Máx. 5000 caracteres; difunde `event: sesion {tipo:'notas'}` | 200, 400, 403, 404, 422 |
| `DELETE /api/sesiones/:id` | admin | **Borrado lógico** (`eliminada_en`); difunde `{tipo:'eliminada'}` | 200, 404, 409 si está en curso o ya eliminada |
| `POST /api/sesiones/:id/restaurar` | admin | Quita el borrado lógico; difunde `{tipo:'restaurada'}` | 200, 404, 409 si no estaba eliminada |
| `GET /api/sesiones/:id/csv` | sesión | CSV en streaming con encabezado `# clave: valor` y columnas con unidades (7.4) | 200, 404 (también si está eliminada) |
| `POST /api/mediciones` | — | **Retirada** (Fase 4): responde 410 e indica la ruta de la Pico | 410 |
| `GET /api/dispositivo/estado` | sesión | `{ok, existe, enLinea, ultimoLatido, firmware, rssi, ip, uptime_s, tieneToken, activo, desfase_ms, umbral_desconexion_s, estadoPico, errorPico}` | 200 |
| `POST /api/dispositivo/token` | admin | Genera el token (32 bytes base64url) y lo devuelve **una vez**; reemplaza al anterior | 201 |
| `DELETE /api/dispositivo/token` | admin | Revoca el token | 200, 404 |
| `PATCH /api/dispositivo {activo}` | admin | Activa o desactiva la Pico | 200, 400, 404 |
| `POST /api/dispositivo/latido {firmware?, rssi?, uptime_s?, ts_dispositivo_ms?, estado?, error?}` | Pico (Bearer) | `{modo_operacion, sesion_activa: {id, modo, paso_mm, medio, zona_mm, grid_nx, grid_ny, z_levels_mm, puntos_esperados, ultimo_seq, barrido, sensor, inicio_medicion?: {x_mm, y_mm, z_mm}} \| null, intervalo_latido_s, servidor_ts_ms}`; `sesion_activa` solo en modo real y con sesión `hw`; `inicio_medicion` (mm de máquina) sale de la copia de la sesión y no se manda si la sesión no la tiene | 200, 401, 422 |
| `POST /api/dispositivo/mediciones {sesionId, lecturas:[{seq,xMM,yMM,zMM,raw:{x,y,z},saturado?,ts_ms}]}` | Pico (Bearer) | Máx. 200 por lote; idempotente por `(sesion_id, seq)`. `raw` según el modelo de la sesión (QMC5883P −32768..32767; HMC5883L −4096..2047). `saturado` opcional; si no es booleano se rechaza esa lectura. `{aceptadas, duplicadas, rechazadas:[{seq,error}]}` | 200, 400, 401, 404, 409 (simulación, sesión cerrada o `sim`), 422 |
| `GET /api/sesiones/:id/mediciones` | sesión | Mediciones en JSON, con `seq`, crudos y `saturado` | 200, 404 (también si está eliminada) |
| `GET /api/calibracion` | sesión | Previsualizador de la bobina (2026-11-24): `{calibracion: {activa, objetivo, iniciada_por, iniciada_en, limites_mm, pico: {estado, posicion_mm, error}, ultima_lectura}}` | 200 |
| `POST /api/calibracion [{x_mm, y_mm, z_mm}]` | op | Activa la calibración (por defecto en el descanso 0, 0, 0; mm de máquina) | 201, 400, 409 (simulación, sesión abierta o ya activa), 422 |
| `PATCH /api/calibracion {x_mm, y_mm, z_mm}` | op | Nuevo punto; 422 fuera del recorrido que mandó la Pico | 200, 400, 409, 422 |
| `DELETE /api/calibracion` | op | La termina (la Pico vuelve al descanso) | 200 |
| `POST /api/dispositivo/calibracion {estado: moviendo\|en_posicion\|error, posicion_mm?, raw?, saturado?, error?}` | Pico (Bearer) | Lectura del previsualizador: no se guarda, se convierte con el sensor vigente y se difunde (`event: calibracion`). Responde `{calibracion: {activa, objetivo, sensor} \| null}` | 200, 400, 401, 422 |

**Detalles del login (Fase 2):**
- El token es de 32 bytes aleatorios (base64url); en la base solo se guarda su SHA-256. La cookie es `HttpOnly; SameSite=Strict; Path=/`, **sin Max-Age** (cookie de sesión del navegador: se borra al cerrarlo), más `Secure` con `NODE_ENV=production`; la expiración de 12 h la aplica el servidor. Por eso, **en producción solo funciona por HTTPS** (Nginx).
- La renovación de 12 h es deslizante, pero solo se escribe en la base si pasó más de 60 s desde el último uso (`RENOVAR_CADA_S`), para no escribir en cada medición.
- El rol y `activo` se leen de la base en cada petición: degradar o desactivar aplica de inmediato.
- `app.set('trust proxy', 'loopback')`: `req.ip` sale de `X-Forwarded-For` solo si la conexión viene de 127.0.0.1 (Nginx).
- El límite de intentos vive en memoria (se reinicia al reiniciar el servidor). El cambio de contraseña tiene su propio contador con el mismo límite.
- Si el usuario no existe, se verifica contra un hash de relleno para que el tiempo de respuesta no delate qué usuarios existen.
- Cada hora (y al arrancar) se borran las sesiones de login expiradas.

### Esquema actual de MariaDB

- `sesiones(id, usuario_id FK NULL, modo ENUM('DC','AC'), origen ENUM('sim','hw'), paso_mm DECIMAL(4,1) UNSIGNED, medio ENUM, iniciada_en, terminada_en NULL, notas TEXT, puntos_esperados, puntos_recibidos, huecos JSON {total, posiciones≤1000}, config_barrido/config_sensor/config_simulacion/config_general JSON, version_software VARCHAR(64), version_firmware VARCHAR(40), eliminada_en DATETIME NULL)`, con índices en `iniciada_en`, `(modo, paso_mm, medio, origen)` y `eliminada_en` (migraciones 003 y 005). `config_general` (migración 009) es la copia de la clave `general` (punto de inicio de la medición); solo en sesiones `hw`, NULL en las simuladas y en las anteriores a la 009.
- `configuracion(clave VARCHAR(40) PK, valor JSON, actualizado_en DATETIME, actualizado_por FK a usuarios NULL con ON DELETE SET NULL)` (migración 003).
- `mediciones(id, sesion_id FK con ON DELETE CASCADE, seq INT NULL, x_mm, y_mm, z_mm, bx, by, bz, magnitud FLOAT (bx/by/bz/magnitud NULL si saturó), raw_x/raw_y/raw_z SMALLINT NULL, saturado BOOL, timestamp DATETIME(3), ts_dispositivo DATETIME(3) NULL)`, con índice en `sesion_id` y `UNIQUE(sesion_id, seq)` (migración 004).
- `dispositivos(id, nombre UNIQUE, token_hash CHAR(64) UNIQUE NULL, activo, creado_en, ultimo_latido DATETIME(3), ip, firmware, rssi, uptime_s)`, con la fila `pico-w-1` (migración 004).
- **La migración 004 ya se aplicó en la base local** (2026-11-10, con `tms_user`; respaldo previo en `~/tms-respaldos/tms_db_antes_fase4.sql`). La Pico `pico-w-1` quedó sin token.
- `usuarios(id, usuario VARCHAR(32) UNIQUE, nombre VARCHAR(100), rol ENUM('admin','operador','observador'), hash_password, activo BOOL, debe_cambiar_password BOOL, preferencias JSON NULL, creado_en DATETIME, ultimo_acceso DATETIME NULL)` (migración 002).
- `sesiones_login(id CHAR(64) PK = SHA-256 del token, usuario_id FK con ON DELETE CASCADE, creada_en, expira_en, ultimo_uso, ip VARCHAR(45), user_agent VARCHAR(255))`, con índices en `usuario_id` y `expira_en` (migración 002).
- **La migración 002 ya se aplicó en la base local del usuario** (2026-11-09, con `tms_user`, que ahí todavía tiene ALL PRIVILEGES). Existe el usuario `admin` / `admin` (ver la sección 1).
- **La migración 003 ya se aplicó en la base local** (2026-11-10, igual que la 002). Las 24 sesiones existentes quedaron como `sim`, 5 mm y campo magnético. Al arrancar por primera vez, el servidor cerró las sesiones 16 y 28, que seguían abiertas desde junio. Como la migración 001 no se ejecutó, su `terminada_en` (hora UTC de la última medición) queda unas 6 h después de su `iniciada_en` (hora local).
- Desde la migración 005 las columnas numéricas de `mediciones` son **DOUBLE**. Las filas guardadas antes conservan su error de float32 (`2.3410000801086426`); las nuevas no. Las sesiones anteriores a la 005 tienen `puntos_esperados` y `puntos_recibidos` rellenados por la migración, pero `huecos` NULL (no calculados).
- **La migración 005 ya se aplicó en la base local** (2026-11-10; respaldo previo en `~/tms-respaldos/tms_db_antes_fase5.sql`).
- **Todo se guarda en UTC.** Las sesiones creadas antes de la Fase 1 en la BD local del usuario siguen en hora local: la migración 001 **no se ha ejecutado** y la decide el usuario.
- En `setup_db.sql`, el usuario de la aplicación (`tms_user`) tiene solo `SELECT, INSERT, UPDATE, DELETE`, así que **las migraciones se ejecutan como root** (`sudo mysql tms_db < archivo.sql`). En la máquina de desarrollo del usuario, `tms_user` puede tener todavía `ALL PRIVILEGES` de la versión anterior. **Pide confirmación antes de ejecutar migraciones sobre su base**, o pídele que las ejecute.

---

## 4. Convenciones de código

- Nombres de variables, funciones, archivos, columnas y comentarios **en español**, como el resto del proyecto (`iniciarSesion`, `obtenerSesiones`, `sesion_id`).
- Backend en ESM (`import`/`export`).
- **Capas:**
  - Las **rutas** solo declaran.
  - Los **middleware** validan y dejan los valores ya convertidos en `req.<algo>`.
  - Los **controladores** contienen la lógica HTTP.
  - Los **modelos** contienen todo el SQL, con `pool.execute` y parámetros `?`.
  - La lógica que comparten varios controladores va en `services/` (por ejemplo, la ingesta y difusión de mediciones, el simulador o el estado del dispositivo).
- **Respuestas:** siempre JSON `{ ok: true, ... }` o `{ ok: false, error, errores? }`.
  - 400: falta algo o el formato es inválido.
  - 401: sin sesión de usuario.
  - 403: el rol no tiene permiso.
  - 404: el recurso no existe.
  - 409: conflicto de estado (sesión cerrada, modo incorrecto, ya hay una sesión activa).
  - 422: valores inválidos.
- **Unidades:** posiciones en **mm**, campo en **µT**, tiempos en **UTC**. En la API, los instantes van como ISO 8601 con `Z` o como epoch en ms.
- **Redondeo:** solo para mostrar. Nunca se redondea antes de guardar.
- Las migraciones son archivos `server/migrations/NNN_descripcion.sql`, numerados, con comentarios que explican qué hacen y cómo ejecutarlas. Cuando cambie el esquema, actualiza **también** `setup_db.sql`, para que una instalación limpia quede igual que una migrada.
- **No guardes secretos** en el código ni en archivos versionados. Las contraseñas y los tokens se guardan como hash.

---

## 5. Cómo ejecutar y verificar

```bash
# Backend (lee server/.env; PORT=4000)
cd server && npm run dev            # o: node server.js

# Para pruebas sin chocar con el servidor del usuario, usa otro puerto:
cd server && PORT=4100 node server.js

# Frontend en desarrollo (el proxy /api va a 127.0.0.1:4000)
cd frontend && npm run dev          # http://localhost:5173

# Compilar sin tocar ../dist (que es la ruta de producción)
cd frontend && npx vite build --outDir <directorio-temporal> --emptyOutDir
```

- **Verifica la API con `curl`** contra el servidor real y la MariaDB local, que está activa en 127.0.0.1:3306. **Borra las sesiones de prueba que crees** y deja la base como la encontraste.
- **Verifica el frontend en el navegador integrado:** levanta el backend y Vite en segundo plano, abre `http://localhost:5173` y revisa la consola. Al terminar, detén los procesos.
- `cd server && npm test` (= `npm run test:unit`) ejecuta `node --test`, que encuentra solo los `*.test.js`: 66 pruebas sin base de datos (2026-11-23; el firmware tiene 28 en `firmware/pruebas_pc` y 21 en `firmware_hall_1d/pruebas_pc`, y la app se comprueba con `npm run typecheck`). La lógica pura va en módulos que no importan `config/database.js`; `validadores.test.js` pone variables `DB_*` de relleno antes de importar (el pool no se conecta hasta la primera consulta).
- `npm run test:integracion` levanta `app.js` en un puerto aleatorio contra **`tms_db_test`** (nunca `tms_db`; el helper lo impide), vacía sus tablas y crea admin/operador/observador. Sin la base, las pruebas se omiten con el comando para crearla. Variables: `TEST_DB_HOST`, `TEST_DB_PORT`, `TEST_DB_USER`, `TEST_DB_PASSWORD`, `TEST_DB_NAME`.
- **Sin sudo** (la contraseña de sudo no está disponible para Claude), los tests de integración se pueden correr con una MariaDB temporal del usuario: `mariadb-install-db --no-defaults --datadir=<dir>` y `mariadbd --no-defaults --datadir=<dir> --socket=~/.cache/tmsdb/sock --port=3307` (el socket debe tener una ruta de menos de 108 caracteres), luego `sed 's/CAMBIA_ESTA_CONTRASENA/x/' tests/setup_test_db.sql | mariadb -S ~/.cache/tmsdb/sock -u root` y `TEST_DB_PORT=3307 TEST_DB_PASSWORD=x npm run test:integracion`. Así se verificaron en la Fase 8.

---

## 6. Estado de las fases

| Fase | Estado | Resumen |
|---|---|---|
| 1. Base del backend | ✅ Hecha (commit `Fase1`) | Router en `/api` y `/`; CORS sin 500; pool en UTC; validación de entradas con 400/422; 404 y 409 para sesiones; errores en JSON; credenciales solo en `.env` y `.env.example`; migración 001; Bootstrap empaquetado; `npm audit fix`. |
| 2. Login y usuarios | ✅ Hecha (sin commit todavía) | Tablas `usuarios` y `sesiones_login` (migración 002 y `setup_db.sql`); contraseñas con scrypt; cookie `tms_sesion` HttpOnly con token hasheado; 5 intentos por usuario+IP en 15 min (429); roles admin/operador/observador en todas las rutas (solo `/status` es público); cambio de contraseña forzado; protección del último admin; `npm run crear-admin`; limpieza horaria. Frontend: `AuthContext`, `LoginPage`, `CambiarPasswordPage`, `api/cliente.js` (401 → login), botones ocultos por rol y "Salir" en la Navbar. Verificado con 73 pruebas de curl y en el navegador. |
| 3. Configuración, modos y simulador en el servidor | ✅ Hecha (sin commit todavía) | Migración 003: tabla `configuracion` y `sesiones.origen/paso_mm/medio`. Configuración en memoria con validación por clave y SSE. Una sola sesión abierta; cierre de huérfanas al arrancar. Simulador en el servidor (espira exacta con K y E por AGM, mulberry32, Box–Muller, huecos y saturaciones) a través de `services/ingesta.js`. Parámetros por sesión (7.0): velocidad, paso de 0,5/1/2 cm en X, Y y Z, y medio; filtros en el historial. Frontend sin simulación: todo por SSE, barra de configuración de la medición, etiqueta SIMULACIÓN/REAL y selector para admin. 10 tests con `npm test`; 66 comprobaciones con curl; probado en el navegador con dos pestañas. |
| 4. Pico W como cliente | ✅ Hecha (sin commit todavía) | Migración 004 (`dispositivos`; `seq`, crudos, `saturado` y `ts_dispositivo` en `mediciones`, `UNIQUE(sesion_id, seq)`). Token de la Pico como SHA-256 (`requiereDispositivo`), latido con `sesion_activa` y `ultimo_seq`, lotes idempotentes en una transacción con `FOR UPDATE`, conversión cuentas → µT con offset, −4096 → saturado. Estado en línea con temporizador de 1 s y `event: dispositivo`. `POST /mediciones` responde 410. Emulador (`npm run emular-pico`), `docs/firmware-pico-w.md` y ejemplo en MicroPython. Frontend: `useStream` (un EventSource), `useDispositivo`, indicador en la Navbar (solo modo real) y panel provisional del token. 23 tests; verificado con curl, el emulador (pérdida 0,3 y duplicados: 147 seq sin huecos ni duplicados) y el navegador. |
| 5. Datos y trazabilidad | ✅ Hecha (sin commit todavía) | Migración 005 (DOUBLE; `usuario_id`, `notas`, puntos esperados/recibidos, `huecos`, copias de configuración, versiones, `eliminada_en`). `services/version.js` (versión real en `/status`). Copias de la configuración al iniciar (el simulador usa las de la sesión); huecos y puntos recibidos al cerrar (también las huérfanas). Borrado lógico y restaurar, notas con permisos, `GET /sesiones/activa`, SSE con ids, búfer de 2000, `Last-Event-ID`, `retry`, `drain` y `resincronizar`; CSV en streaming con metadatos. Frontend (hecho junto con la Fase 6): carga de lo ya medido, historial con id real, origen, puntos, huecos, notas, eliminar con modal, ver eliminadas y restaurar. 33 tests; verificado con curl (845/147/32 puntos, huecos con `prob_hueco` 0,05, roles, reconexión del SSE) y en el navegador. |
| 6. Frontend funcional | ✅ Hecha (sin commit todavía) | Reorganización en `pages/`, `components/layout/`, `context/` (Auth y Config) y hooks (`useStream`, `useSesionActiva`, `useDispositivo`, `useNavegacion`, `useTokensTema`); `useAcquisition` y `constants/system.js` eliminados. Navegación en la URL con la History API. Menú lateral accesible. Configuración por secciones (Barrido, Sensor, Simulación, Dispositivo con token, Visualización, Usuarios). Tema oscuro/claro/sistema con persistencia en el usuario y en localStorage (sin parpadeo). Gráficas corregidas (7.5). `plotly.js` → `plotly.js-gl3d-dist-min` cargado aparte. Bundle: de 5 746 kB (1 731 kB gzip) a 860 kB (247 kB gzip) inicial + 1 707 kB (542 kB gzip) diferido. Verificado en el navegador (ver notas). |
| 7. Accesibilidad y diseño (skills) | ✅ Hecha (sin commit todavía) | Revisión con `web-design-guidelines` y correcciones con `frontend-design`; informe, plan, tokens finales y tabla de contraste AA en [docs/fase7-revision-diseno.md](docs/fase7-revision-diseno.md). Fuentes con @fontsource (sin CDN). Filtros del historial en la URL, foco al primer error, aviso de cambios sin guardar, `scroll-padding-top`, áreas seguras, `translate="no"`, espacios de no separación. Bx claro → `#0062A8`. El plan no esperó aprobación porque el usuario pidió trabajar sin pausas. |
| 8. Tests y despliegue | ✅ Hecha (sin commit todavía) | `app.js` separado de `server.js`. Tests unitarios de validadores (400/422/403/404), contraseñas y límite de intentos (53 en total). Tests de integración (5) contra `tms_db_test`: CSV contra el simulador con semilla fija (1e-9), Pico emulada con pérdidas y duplicados, roles, borrado lógico y 409; pasan contra una MariaDB temporal. `setup_db.sql` limpio = base migrada (esquemas comparados tabla por tabla). COMANDOS.md reescrita para una Raspberry Pi 5 limpia; `deploy/tms-server.service`; README real; `mnt/` borrada. Despliegue probado sin root: `npm ci --omit=dev`, build a `<raíz>/dist`, servidor en producción y Nginx con una **copia** de `tms.conf` en puertos altos (HTTPS por IP y por `.local`, redirección, cookie `Secure`, SSE). |

**Notas que deja la Fase 2 para las siguientes:**
- El observador ve la barra de parámetros de la medición deshabilitada, sin Iniciar ni Detener. El menú lateral y los permisos finos de la interfaz llegan en la Fase 6.
- Las páginas de login y cambio de contraseña usan clases nuevas (`.auth-*`, `.campo-tms`, `.navbar-usuario`, `.btn-logout`) al final de `global.css`, solo con las variables existentes. Su diseño final y el tema claro son de las Fases 6 y 7.
- `PATCH /api/auth/preferencias` ya guarda el tema, pero la interfaz todavía no lo usa (Fase 6).
- En desarrollo, la consola muestra dos 401 de `/api/auth/yo` al abrir la página sin sesión (React StrictMode lo llama dos veces). Es el comportamiento esperado.
- Los tests de `services/passwords.js` y `services/limiteIntentos.js` se probaron a mano con `node:assert`; pasarlos a `server/tests/` queda para la Fase 8 (o antes, si una fase crea la carpeta).

**Notas que deja la Fase 3 para las siguientes:**
- **Límite del sensor:** la ingesta rechaza (422) cualquier componente por encima del **fondo de escala del ADC**, 2047 / `lsb_por_ga` × 100 µT (249,6 µT con el 1,9 Ga por defecto; 187,8 µT con 1,3 Ga), no del rango nominal. Así lo hace el HMC5883L real: por encima, el registro desborda (−4096).
- **Rango por defecto 1,9 Ga (decisión del usuario, 2026-11-10).** Con `campo_centro_ut` 120, radio 25 mm y standoff 5 mm, el campo junto al hilo de la espira en Z = 0 llega a 213 µT. Con 1,3 Ga (fondo 187,8 µT) se perdían 4 de los 845 puntos; con 1,9 Ga (249,6 µT) no satura ninguno y un barrido de 0,5 cm guarda los 845 (verificado). Ya está cambiado en la migración 003, en `setup_db.sql`, en `POR_DEFECTO` y en la base local.
- **Saturación inyectada** (`prob_saturacion`): el simulador pone `bz` = ±1,5 × el fondo de escala; desde la Fase 4 la ingesta lo guarda marcado como `saturado` (bz NULL, crudo −4096).
- **Semilla:** desde la Fase 5 se guarda con la sesión en `config_simulacion`, y el simulador usa esa copia.
- `PUT /api/configuracion/:clave` usa siempre el cuerpo `{ "valor": … }`, porque `express.json` no acepta un texto suelto. En `sensor`, `lsb_por_ga` se recalcula del rango y no se puede fijar a mano.
- **Recarga a mitad del barrido:** resuelto en las Fases 5 y 6 con `GET /sesiones/activa` (se dibujan todos los puntos anteriores y el "% del plano" es exacto).
- El modal de inicio es una **confirmación** con el resumen (velocidad, paso, medio, malla y total). Desde la Fase 6 los modales se abren con refs (sin globales de `window`).
- El historial muestra el id real desde la Fase 5 y filtra en el servidor (el día se filtra en el navegador, en la zona horaria de `datos.zona_horaria`).

**Notas que deja la Fase 4 para las siguientes:**
- **Saturación (decisión):** el eje que vale −4096 se guarda NULL, con su crudo, y la lectura `saturado = 1`; `magnitud` también queda NULL. Las saturadas **no cuentan** para MAX ni MIN (`CASE WHEN saturado = 0`), y `GET /sesiones` devuelve además `saturadas`. El simulador hace lo mismo: un eje por encima del fondo de escala ya no se rechaza (422), se guarda como saturado con crudo −4096 (los demás crudos quedan NULL).
- `seq`: el simulador lo numera desde 1 por sesión en `services/ingesta.js` (contador en memoria que se inicializa con `MAX(seq)`); los huecos del simulador **no** dejan saltos en `seq`. La Pico manda su propio `seq` y, si se reinicia, sigue desde `ultimo_seq + 1` del latido.
- Solo hay un dispositivo "principal" (el de menor id): el estado en línea, el token y `PATCH /dispositivo` actúan sobre él. La tabla admite más, pero la interfaz no.
- Las sesiones `hw` **se cierran solas** desde el 2026-11-13 (pedido del usuario: el botón Detener seguía activo al terminar): cuando los seq guardados llegan a `puntos_esperados × lecturas_por_punto` (copia del sensor de la sesión), `POST /dispositivo/mediciones` las finaliza con motivo `completa` antes de responder. Con lecturas rechazadas no se completan y las cierra el operador. El firmware todavía imprime «Falta que el operador la cierre» (texto viejo, sin efecto).
- El latido se escribe en la BD como máximo cada 30 s si no cambia nada importante (firmware, IP o volver a estar en línea). El desfase de reloj (servidor − Pico) se guarda en memoria (`desfase_ms` en el estado) y se registra en el log cuando cambia más de 1 s.
- `frontend/src/hooks/useStream.js` ya es el EventSource único que pide la Fase 6. El panel del token es provisional (dashboard, admin y modo real); pasa a Configuración › Dispositivo en la Fase 6.
- `.claude/launch.json` tiene las entradas `backend` y `frontend` para el navegador integrado.
- Para matar el emulador desde un comando, no uses `pkill -f emular-pico` en la misma línea que lo lanza: el patrón coincide con la propia shell. Guarda el PID con `$!`.

**Notas que deja la Fase 5 para las siguientes:**
- `huecos` se guarda como objeto `{total, posiciones}` (no una lista sola) para que el total no se pierda cuando hay más de 1000. Un punto cuenta como medido si tiene al menos una lectura **no saturada** a menos de 1 mm (`TOLERANCIA_POSICION_MM`); por eso una lectura saturada deja un hueco.
- `puntos_recibidos` es el número de filas guardadas (incluye las saturadas).
- `version_firmware` sale del último latido al iniciar; si la sesión real se crea antes del primer latido, se completa con el primero que llegue (`sesiones.anotarFirmware`).
- Los ids del SSE empiezan en `Date.now()` al arrancar el proceso: un `Last-Event-ID` de un proceso anterior siempre queda fuera del búfer y recibe `resincronizar`.
- Borrado definitivo: no está en la API. COMANDOS.md documenta la consulta SQL (sesiones eliminadas hace más de 30 días).
- Las sesiones eliminadas responden 404 en `/mediciones` y `/csv` para todos; un admin debe restaurarlas antes de exportar.

**Notas que deja la Fase 6 para las siguientes:**
- **Ajustes del tema claro (contraste AA, documentado):** Bz `#007A55` → `#00704D` (sobre la superficie `#EDEFF2` no llegaba a 4,5:1) y Bx `#007C8C` → `#0062A8` (azul: el verde azulado no se distinguía de Bz en la gráfica; ajuste de la Fase 7). Texto secundario claro `#5C6273`. El oscuro no cambió (se verificó con un diff del bloque `:root`).
- **Mapa 3D:** mapeo diestro laboratorio (x, y, z) → Three.js (x − c, z, −(y − c)) y vector (Bx, Bz, −By); antes era un espejo. Ejes: X cian, Y magenta, Z verde (como Bx, By, Bz). Flechas de 1,5 a 9 mm según |B| / |B| máximo de la sesión, con leyenda. El canvas se crea dentro del efecto (tras `forceContextLoss` no se puede reutilizar y StrictMode monta dos veces). Materiales compartidos por plano; nunca se liberan las geometrías de `ArrowHelper`.
- **Gráfica de líneas:** eje X = índice del punto en la malla (`indiceEnMalla`), así los huecos se ven como cortes.
- **Superficie:** se redibuja como máximo cada 350 ms; `cmin`/`cmax` de toda la sesión; `uirevision` conserva la cámara.
- `frontend/.npmrc` tiene `legacy-peer-deps=true` para que npm no instale `plotly.js` (dependencia par de react-plotly.js); con eso desaparecen las vulnerabilidades críticas de `maplibre-gl`.
- El historial descarta respuestas viejas (condición de carrera al cambiar varios filtros seguidos; encontrada y corregida al verificar).
- "Medir cero" del sensor queda **pendiente**: el backend no lo soporta.
- Medición de rendimiento: durante un barrido de 845 puntos a 20 ms/punto no hubo ninguna tarea larga (> 50 ms) en el hilo principal. El panel del navegador estaba oculto, así que no se pudo medir el tiempo entre cuadros.
- Los mensajes 422 del servidor nombran el campo técnico (`umbral_desconexion_s debe ser…`); el formulario los muestra junto al campo.

**Notas que deja la Fase 7:**
- Escala tipográfica: Rajdhani 700 para títulos (h1 1,6 rem; h2 1,15–1,2 rem), Inter 400/500 para la interfaz (13–14 px, minúscula normal, sin mayúsculas espaciadas ni «//»), Share Tech Mono solo en cifras con `tabular-nums`. Mínimo 12 px.
- Un solo movimiento con sentido: el destello de la fila nueva de la tabla (más el punto de «Adquiriendo»). Todo se apaga con movimiento reducido.
- `--text-dim` y `--guinda-bright` del tema oscuro no llegan a AA como texto: no se usan para texto (solo bordes, iconos y fondos de botón con texto blanco).
- Títulos en mayúscula inicial (norma del español), no *Title Case*.

**Cuestiones abiertas que el usuario todavía no ha confirmado:**
- Si la solución salina con voltaje debe simularse con otra física (hoy es la misma espira; el medio solo es una etiqueta).
- Quién controla los motores y quién informa la posición. Hasta saberlo, se asume que la Pico W manda `xMM`, `yMM` y `zMM` con cada lectura.
- Cómo se mueve el eje Z.
- La dirección I2C real del sensor.

**Cambios posteriores a la Fase 8 (2026-11-10, pedidos por el usuario):**
- **Paso libre** (ver 7.0): migración 006, `erroresDePaso`, `indicePlano`, campo del panel, filtro del historial y paso predeterminado numérico en Configuración › Barrido. `opciones` de `GET /configuracion` ahora trae `pasos_sugeridos_mm`, `paso_min_mm` y `max_puntos_sesion` (antes `pasos_mm`). Los colores de los planos se repiten cada 5 (`clasePlano`). 54 tests unitarios y 6 de integración. ⚠ **La migración 006 NO se aplicó en la base local** (el clasificador de permisos lo bloqueó): hay que ejecutarla con `sudo mysql tms_db < server/migrations/006_paso_libre.sql`; sin ella, un paso decimal se trunca en la base. Se verificó contra una MariaDB temporal (migración idempotente, simulador con 12,5 mm, Pico emulada con 7,5 mm, filtro del historial).
- **Zona de muestreo por sesión y límites de la base** (ver 7.0): migración 007, `mallaDeZona`/`limitesDeBarrido`/`erroresDeZona` (servidor y frontend), `zonaDeSesion`/`mallaDeSesion` en `config/barrido.js`, mallas rectangulares en el mapa 3D, la superficie y la gráfica de líneas; CSV con `# zona_mm`; latido con `zona_mm`, `grid_nx` y `grid_ny` (ya no `grid_n`). 55 tests unitarios y 7 de integración. ⚠ **La migración 007 tampoco se aplicó en la base local**: ejecuta la 006 y luego la 007 (`sudo mysql tms_db < server/migrations/007_zona_muestreo.sql`). Sin la 007 el servidor falla al crear sesiones (no existen las columnas de zona). Verificado contra una MariaDB temporal (esquema migrado = `setup_db.sql`, migración idempotente, sesión 40 × 20 × 10, Pico emulada 30 × 15 × 5, límites de la base 422).
- **Login obligatorio al entrar:** cada pestaña nueva y cada navegador recién abierto piden usuario y contraseña. La marca `tms_login_pestana` vive en `sessionStorage` (por pestaña; sobrevive a la recarga, así que recargar a mitad de un barrido no saca al usuario). La cookie ya no lleva `Max-Age`, y al iniciar sesión el servidor borra la sesión de login anterior de ese navegador.

**Firmware de la Pico W (2026-11-10, pedido por el usuario; desde el 2026-11-12 manda lo de «Firmware cliente final» más abajo):**
- Hardware confirmado: NEMA 17 con drivers **TB6600** y sensor **HMC5883L** (después se supo que el módulo es un **QMC5883P**, ver abajo). Los pines, micropasos, recorridos, finales de carrera, modo de Z y la posición de la bobina siguen como `PENDIENTE` en `firmware/config.py`.
- Diseño: bucle cooperativo en `main.py`; homing y barrido son generadores. Los pulsos los genera el PIO (1 MHz) y un canal DMA le pasa los segmentos de la rampa, así que un lote sale mientras la mesa se mueve (necesita MicroPython ≥ 1.22). Coordenadas: `x_máquina = X_BOBINA_MM − zona.x/2 + xMM` y `z_máquina = Z_CERO_MM + zMM` (Z_CERO_MM es una constante de calibración agregada; vale 0 por defecto).
- Reanudación con `lecturas_por_punto = N`: el seq s es la lectura (s − 1) % N del punto (s − 1) // N.
- Verificado solo en el PC (`firmware/pruebas_pc/`): 9 pruebas de lógica (la malla coincide punto por punto con `services/geometria.js`) y el firmware completo contra el servidor con una MariaDB temporal: 2 × 2 × 1, 2 lecturas por punto con reinicio a mitad (60 seq sin huecos ni duplicados), caída de Wi-Fi, parada del operador, zona fuera del recorrido y 401. **Sin probar en la Pico ni con la mesa.**
- Segunda vuelta (aprobada por el usuario el mismo día): el latido acepta `estado` (`espera`/`homing`/`midiendo`/`error`) y `error` (≤ 300), guardados solo en memoria y expuestos como `estadoPico`/`errorPico`; la Navbar muestra la Pico **en los dos modos** («en línea · midiendo», punto amarillo con error) y la página un aviso con el error. **Corregido un fallo previo:** el servidor solo difundía `event: dispositivo` en los cambios en línea ↔ sin señal, y el navegador marcaba «sin señal» 15 s después aunque llegaran latidos; ahora se difunde en cada latido.
- Firmware: watchdog **apagado por defecto** (`USAR_WATCHDOG = False`, decisión del usuario: no quiere que la Pico se reinicie al detener el programa). El homing deja la mesa en **0, 0, 0** (el origen está `HOMING_SEPARACION_MM` delante del disparo del final; `Z_CERO_MM` y `MARGEN_ORIGEN_MM` pasan a 0). Al completar, detener o fallar una sesión, la mesa vuelve a 0, 0, 0. LED: parpadeo desde que se alimenta, **fijo** con el servidor conectado, tres destellos con error, parpadeo lento con 401. Verificado en el navegador con el firmware corriendo en el PC (en línea en simulación, aviso de zona fuera del recorrido, «midiendo», Detener → origen).

**Sensor real y firmware del Hall de un eje (2026-11-11 y 2026-11-12):**
- El HMC5883L nunca respondió porque el módulo es un **QMC5883P** (0x2C). Se borraron las pruebas del HMC5883L (`prueba_sensor.py` y `prueba_sensor_adafruit.py`, recuperables desde git) y se agregaron las del QMC5883P que hizo funcionar el usuario. Se probaron en el PC con un bus simulado.
- **Hecho el 2026-11-12: firmware cliente de `firmware/` con el QMC5883P** (detalle en `docs/sensor-qmc5883p.md`, sección 6, y en «Firmware cliente final» abajo).
- **Servidor adaptado el 2026-11-12** (ver «Servidor y página: QMC5883P y serpentina» abajo). El firmware funciona con los dos modelos: si `sesion_activa.sensor.modelo == "QMC5883P"` manda cuentas crudas del QMC con `sensor.rango_g` y `"saturado"` por lectura (opción **b**); con `"HMC5883L"` manda «cuentas HMC» (opción **a**, ±249,6 µT con 1,9 Ga).
- **`firmware_hall_1d/`:** firmware completo para el Hall 49E de un eje, copiado de `firmware/`.
  - **Sensor:** `sensor_hall.py` calibra el cero al arrancar (BOOTSEL en espera lo recalibra).
  - **Unidades:** como el servidor solo acepta cuentas HMC, con `UNIDAD_ENVIO = "mT"` **el número que muestra el dashboard (rotulado µT) son mT** (±249,6 con 1,9 Ga). Bx = By = 0.
  - **Sin finales de carrera:** la posición al arrancar es el origen 0, 0, 0, y los límites de software son X 0–410, Y 0–562, Z 0–88 mm (los midió el usuario con `prueba_calibracion.py`).
  - **Zona:** empieza en `ORIGEN_ZONA_*_MM` (por defecto, el origen).
  - **Drivers y origen:** los drivers quedan habilitados todo el tiempo. La mesa vuelve al origen al terminar, al detener, ante un error y con Ctrl+C; nunca se reinicia sola.
  - **Motores:** 50 pulsos/mm y velocidad máxima de 60 mm/s.
  - **Verificación:** en el PC, contra una MariaDB temporal (50 puntos sin huecos; Ctrl+C a mitad del barrido → origen). **Sin probar en la Pico con la mesa.**
**Firmware cliente final: QMC5883P y serpentina (2026-11-12, pedido por el usuario):**
- `firmware/` se comporta ahora como `firmware_hall_1d/` (que no se tocó): sin finales de carrera (origen = posición al arrancar; el código de homing con finales sigue en `motores.py`), límites X 0–410, Y 0–562, Z 0–88 mm, zona desde `ORIGEN_ZONA_*_MM` (ya no `X_BOBINA_MM`/`Z_CERO_MM`), drivers habilitados todo el tiempo, regreso al origen al completar, detener, fallar, ante un 401 y con Ctrl+C (`apagar()`), sin `machine.reset()` ni watchdog, aviso de modo simulación, 50 pulsos/mm y 60 mm/s. Se quitó `MODO_Z = "manual"`. `firmware/secretos.py` es una copia del de `firmware_hall_1d/` (ignorado por git).
- **Sensor (`sensor.py`, clase `QMC5883P`):** GP0/GP1, 0x2C, 100 kHz; Chip ID; promedio de `PROMEDIO_QMC` (10) con DRDY cediendo (100 ms) y OVFL; un reinicio del chip ante `OSError`. El **fondo** se mide al arrancar (100 lecturas en 30 G, bobina apagada) y con BOOTSEL en espera; se imprime para copiarlo en `offset_ut`. `RESTAR_FONDO_EN_PICO = False` por defecto.
- **Formato de envío según `sesion_activa.sensor.modelo`:** `"QMC5883P"` → rango `rango_g`, `raw` crudo del QMC y `"saturado": bool`; otro → 30 G y «cuentas HMC» con `lsb_por_ga`, −4096 en los tres ejes si hay OVFL o no cabe. **Decisión tomada (difiere de `sensor_hall.a_cuentas`):** la Pico **no** suma `offset_ut` a las cuentas, para que el servidor sí reste el fondo copiado ahí.
- **Búfer:** el bit de saturado va en los bits 30 (lleva saturado) y 29 (valor) del campo `seq` (8 enteros por lectura, igual que antes); `lote()` manda `saturado` solo en modo QMC.
- **Serpentina** (`barrido.indices`/`punto`): contrato en `docs/firmware-pico-w.md`, sección 7 (vector 3 × 2 × 2). La reanudación no cambia. Desde el 2026-11-12 el servidor, el simulador, el emulador y la gráfica de líneas usan el mismo orden (ver la nota siguiente).
- **Holgura por eje** (`"holgura_mm"` en cada `EJE_*`, 0,5 mm): se mantuvo; agrega unos 0,06–0,07 s por punto en las filas que van en X− (≈ 5 % de un barrido de 845 puntos). Pregunta al usuario antes de quitarla.
- **Verificación (solo en el PC):** 23 pruebas en `firmware/pruebas_pc/prueba_logica.py` (conjunto de puntos igual al de `geometria.js`, vector del contrato, vecinos ±1 en un índice, límites, holgura, sensor y formatos, búfer); las de `firmware_hall_1d/` siguen pasando. De punta a punta contra una MariaDB temporal y el servidor de hoy: 12 puntos en el orden exacto del contrato; 147 puntos con Ctrl+C a mitad de un movimiento (vuelve al origen), caída de Wi-Fi, reanudación en `ultimo_seq + 1` y 3 % de OVFL (147 seq sin huecos ni duplicados, saturadas con −4096); 401 a mitad del barrido → origen. **Sin probar en la Pico con la mesa ni con el QMC5883P real; el modo QMC solo con pruebas unitarias (el servidor de hoy no lo acepta).**

- **Para que la Pico alcance el backend de la laptop**, arráncalo con `cd server && HOST=0.0.0.0 npm run dev`. El `.env` tiene `HOST=127.0.0.1`, y dotenv no pisa una variable que ya existe. La Pico usa `SERVIDOR = "http://<IP de la laptop>:4000"`.
  - Red del laboratorio: `TP-LINK_5D41`; la laptop tenía la IP 192.168.0.186 (puede cambiar).
  - Las credenciales y el token están en `firmware_hall_1d/secretos.py` (ignorado por git). **No los copies a otros archivos.**

**Pico 2 W: cuelgue al detener a mitad de un movimiento (2026-11-18, corregido a pedido del usuario; `FIRMWARE = "pico-tms-2.3"`):**
- **Síntoma** (en la mesa, con la Pico 2 W): al pulsar Detener mientras un eje se movía, el log terminaba en «Parada: … vuelve a la posición de arranque», la mesa no regresaba, Thonny no mostraba nada, el LED seguía parpadeando (lo mueve un `Timer`) y el servidor marcaba la Pico desconectada (sin latidos).
- **Causa:** `Eje.detener()` escribía la máscara del canal en `0x50000444` y esperaba a que el bit se borrara. Esa es la dirección de CHAN_ABORT del **RP2040**; en el **RP2350** CHAN_ABORT está en `0x50000464` y `0x444` es TIMER1, que guarda lo escrito, así que el `while` no terminaba nunca. Solo pasaba al detener durante un movimiento (no entre puntos).
- **Corrección** (`firmware/motores.py`): `es_rp2350()` (por `sys.implementation._machine`) elige la dirección, y la espera tiene un límite de 10 ms (`_ESPERA_ABORT_US`) con un aviso en el log. Las direcciones del PIO (TXF) y los DREQ de PIO0/PIO1 son iguales en los dos chips. Prueba nueva `test_detener_no_se_cuelga` (28 pruebas en el PC). **Pendiente: probarlo en la mesa** (detener a mitad de un movimiento y comprobar que vuelve al descanso).
- **Problema físico resuelto el mismo periodo (no era del firmware):** reinicios y desconexiones USB a mitad de una medición por el cableado del shield (bus de tierras recableado); al corregir el cableado, todo funcionó.

**Descanso en (0, 562, 88) y medición desde el origen (2026-11-14, pedido por el usuario; reemplaza parte de las dos notas siguientes):**
- ⚠ **Superado en el descanso:** el código vigente (`pico-tms-2.3`) descansa en **(0, 0, 0)**; lo demás de esta nota (nombres de los ejes, inicio, sentidos y orden de los ejes) sigue vigente. Ver la sección 0.
- **Qué pasaba:** el firmware suponía el arranque en X = 0 (eje largo), Y = 410 (eje corto), pero la mesa real descansa con el eje corto en 0 y el largo en su máximo. Al medir (y en la prueba de banco), el eje corto empujaba contra su tope.
- **Firmware (`firmware/config.py`, `FIRMWARE = "pico-tms-2.2"`):** se deshizo el intercambio X ↔ Y: **X = eje corto** (GP10/GP11, `LIMITE_X_MM = 410`) e **Y = eje largo** (GP12/GP13, `LIMITE_Y_MM = 562`), los nombres de `prueba_calibracion.py` y del instructivo. `POSICION_ARRANQUE_*` = **(0, 562, 88)** («descanso»), `INICIO_MEDICION_MM` = **(0, 0, 0)**, `SENTIDO_X/Y/Z` = **+1, +1, +1** (el plano z = 0 es el más bajo). Sin inversiones (`"invertir": False` en los tres ejes; se probó invertir Y y Z, pero el usuario había probado sin cargar los archivos nuevos y pidió volver a `False`). Pendiente: la prueba de banco con los archivos de este día cargados.
- **Orden de los ejes** (`motores.Mesa.mover_a`): si Z baja, primero X e Y y después Z; si Z sube, primero Z. Así, al ir del descanso al origen, la mesa no cruza con el sensor abajo. Prueba nueva `test_orden_de_los_ejes`.
- **Servidor y página:** `general` por defecto (0, 0, 0) en `POR_DEFECTO`, migración 009 (solo afecta instalaciones nuevas), `setup_db.sql` y `setup_test_db.sql`; Configuración › General: ayuda con X 0–410, Y 0–562, descanso (0, 562, 88) y X+, Y+, Z+; el botón ahora es «Usar el origen (0, 0, 0)». En la base local se cambió `general` a (0, 0, 0) con la API (no había sesión abierta).
- **Verificado:** 27 pruebas del firmware en el PC (más las de `firmware_hall_1d/`), 66 unitarias y 10 de integración del servidor; de punta a punta con el firmware en el PC contra un servidor de prueba: inicio (0, 0, 0) del servidor, 147 puntos en X 0–60, Y 0–60, Z 0–20 y regreso a (0, 562, 88); una zona que no cabe (inicio X = 380) se rechazó sin mover nada. **Sin probar en la mesa.**

**Firmware: ejes intercambiados, posición de arranque y punto de inicio de la medición (2026-11-13, pedido por el usuario; el intercambio, el arranque y los sentidos se cambiaron el 2026-11-14, ver arriba):**
- **X ↔ Y:** en `firmware/config.py`, X es el eje largo (GP12/GP13, `LIMITE_X_MM = 562`) e Y el corto (GP10/GP11, `LIMITE_Y_MM = 410`); Z sigue en 0–88. `prueba_calibracion.py` y las tablas del instructivo conservan los nombres viejos (su X es la Y del firmware); el instructivo lo avisa.
- **Posición de arranque** (`POSICION_ARRANQUE_*_MM` = 0, 410, 88; en cada eje como `arranque_mm`): la mesa está ahí al arrancar el programa (Y en su máximo, Z arriba). `Mesa.homing()` sin finales lleva cada eje a `arranque_mm` (Z primero), y la mesa vuelve ahí al completar, detener, fallar, ante un 401 y con Ctrl+C. `Mesa.en_arranque()`, `posicion_arranque_mm()`. `banco.origen()` pasó a `banco.arranque()`, y `banco.ir(x, y)` sin z ya no mueve Z.
- **Punto de inicio de la medición:** la Pico lee `sesion_activa.inicio_medicion = {x_mm, y_mm, z_mm}` (coordenadas de máquina) del latido; si no viene, usa `INICIO_MEDICION_MM` (= posición de arranque); si viene con otro formato, rechaza la sesión con error. **Sentido fijo** en el firmware (`SENTIDO_X/Y/Z` = +1, −1, −1): `x_máq = inicio.x + xMM`, `y_máq = inicio.y − yMM`, `z_máq = inicio.z − zMM` (el plano z = 0 es el más alto). `errores_de_zona` valida la zona desde el inicio y en su sentido contra 0–límite. Ya no existen `ORIGEN_ZONA_*_MM`. `FIRMWARE = "pico-tms-2.1"`.
- **Servidor y página: hechos el mismo día** (ver «Servidor y página: punto de inicio de la medición» abajo). Contrato en `docs/firmware-pico-w.md`, sección 1.3.
- **Verificado en el PC** (26 pruebas en `firmware/pruebas_pc/prueba_logica.py`; las de `firmware_hall_1d/` siguen pasando) y de punta a punta con el servidor actual y una MariaDB temporal: sin `inicio_medicion` (desde 0, 410, 88), con `--inicio 100 300 50` de `ejecutar_pc.py` (147 puntos, Ctrl+C a mitad de un movimiento, reanudación, OVFL) y una zona que no cabe (rechazada sin mover nada). Siempre volvió a (0, 410, 88). **Sin probar en la mesa.**
- Observado al verificar: el servidor actual **cierra solas** las sesiones `hw` al completar la malla («finalizada (completa)»); el mensaje del firmware se ajustó.

**Servidor y página: punto de inicio de la medición (2026-11-13, pedido por el usuario):**
- **Clave `general`** = `{inicio_medicion: {x_mm, y_mm, z_mm}}` (mm de máquina; por defecto 0, 0, 0 desde el 2026-11-14; antes 0, 410, 88). Validación en `validacionConfiguracion.js` (números de 0 a `INICIO_MAXIMO_MM` = 1000 con un decimal, sin campos de más; 422), valor parcial mezclado como las demás claves, 409 con una sesión abierta. Si falta en la tabla, `cargar()` guarda el valor por defecto (`POR_DEFECTO.general`).
- **Copia por sesión:** `sesiones.config_general` (JSON NULL), guardada al iniciar solo las sesiones `hw` (en simulación la zona va centrada bajo la bobina y el punto no aplica). No se manda al navegador (`conGeometria` la quita). `generalDeSesionAbierta()` en `services/sesiones.js`.
- **Latido:** `sesion_activa.inicio_medicion` = `inicioMedicionDe(copia)` (los tres números); sin copia o incompleta no se manda y la Pico usa su predeterminado.
- **CSV:** `# inicio_medicion_mm: x, y, z` cuando la sesión tiene copia. Nada más cambia: las lecturas siguen en coordenadas de la zona.
- **Página:** Configuración › **General** (primera de la lista, `bi-crosshair`; la sección por defecto sigue siendo Barrido) con `SeccionFormulario`: tres campos (X, Y, Z del inicio), el botón «Usar el origen (0, 0, 0)» (antes «Usar la posición de arranque»; prop nueva `relleno`: escribe los valores, no guarda), la ayuda de la mesa y el aviso de 409. Solo lectura para quien no es admin.
- **Migración 009** (`server/migrations/009_inicio_medicion.sql`): columna `config_general` (`ADD COLUMN IF NOT EXISTS … AFTER config_simulacion`) y clave `general` (`INSERT IGNORE`); idempotente; `setup_db.sql` y `tests/setup_test_db.sql` igual (esquema y configuración comparados con una base migrada: iguales). **Aplicada en la base local el 2026-11-13** con `tms_user` (respaldo previo de `sesiones` y `configuracion` en `~/tms-respaldos/tms_db_antes_009.sql`). **El servidor de esta versión la necesita**: sin la columna falla al arrancar (cierre de sesiones huérfanas) y al abrir, cerrar o exportar sesiones. El servidor ya guardó la clave `general` en la base local al reiniciarse con nodemon (es el valor por defecto, igual al de la migración).
- **Verificado:** 66 tests unitarios (validador de `general`: válido, 400, 422, mezcla parcial; `inicioMedicionDe` con copia, NULL e incompleta) y 10 de integración (422/400/mezcla, 409 con sesión abierta, latido con la copia, CSV con la línea, sin línea en simulación) contra una MariaDB temporal. Firmware real en el PC (servidor de prueba en el 4100, sin `--inicio`): con el valor por defecto, «inicio de la medición en X=0.0 Y=410.0 Z=88.0 mm de máquina (del servidor)», 12 puntos; con (100, 300, 50) guardado desde la página, 147 puntos con destinos X 100–160, Y 240–300, Z 30–50 y regreso a (0, 410, 88); con (540, 410, 88) y zona de 60 mm, la Pico rechazó la sesión («X: desde el inicio 540.0 mm la zona llega a 600.0 mm…») y el aviso salió en el dashboard. En el navegador, la sección como admin (guardar, botón) y como observador (solo lectura). **Sin probar en la mesa.**

**Servidor y página: QMC5883P y serpentina (2026-11-12, pedido por el usuario):**
- **Dos modelos de sensor**, elegidos por `sensor.modelo` (la copia de la sesión manda: la usan el latido y los lotes):
  - **`QMC5883P`** (por defecto; `setup_db.sql` y migración 008): `{modelo, rango_g ∈ {2, 8, 12, 30}, cuentas_por_g (derivado: 15000/3750/2500/1000), lecturas_por_punto, offset_ut}`. `raw` de −32768 a 32767; µT = raw / cuentas_por_g × 100 − offset. Fondo de escala 32767 / cuentas_por_g × 100 (3276,7 µT con 30 G). −4096 es una cuenta válida.
  - **`HMC5883L`** (igual que antes; lo usa `firmware_hall_1d/`): `rango_ga`, `lsb_por_ga`, −4096 = saturado.
  - **`saturado` en la lectura** (opcional, booleano; en los dos modelos): `true` → bx, by, bz y |B| NULL, crudos conservados, `saturado = 1`.
  - **Al cambiar de modelo** (`PUT /configuracion/sensor {"valor":{"modelo":…}}`), `mezclarSensor` parte de `SENSOR_POR_MODELO` (QMC 30 G o HMC 1,9 Ga) y conserva `lecturas_por_punto` y `offset_ut`; las cuentas por gauss siempre se recalculan del rango. Un `sensor` sin `modelo` pero con `rango_ga` se lee como HMC5883L. Con una sesión abierta, 409 (como antes).
  - **Simulador con QMC5883P:** la saturación inyectada (`prob_saturacion`, bz = 1,5 × fondo) se guarda con `saturado = 1`, bx/by/bz NULL y los crudos de los tres ejes recortados a 16 bits (`utACrudo`); las lecturas sin saturar siguen sin crudos (NULL). Con HMC5883L, como antes.
  - **CSV:** agrega `# sensor_modelo:`.
  - **Interfaz:** Configuración › Sensor tiene un selector de modelo aparte (`SelectorModeloSensor`, botón «Cambiar modelo») y debajo el rango y la calibración del modelo vigente; `opciones.rangos_qmc5883p` y `modelos_sensor` en `GET /configuracion` (se conserva `ganancias_hmc5883l`).
  - ⚠ **Hall 49E:** con el modelo QMC5883P, `firmware_hall_1d/` no encuentra `lsb_por_ga`, usa 820 y manda cuentas HMC que el servidor dividiría entre `cuentas_por_g` (valores mal, sin error). **Antes de usar el Hall, pon el modelo HMC5883L** (lo dice la página y `docs/sensor-qmc5883p.md`). Protección (aprobada y hecha el mismo día): `pareceLoteHMC` en `conversionSensor.js`; si con QMC5883P todas las cuentas de un lote caben en −4096..2047 y alguna vale −4096, `ingesta.js` escribe un aviso en el log del servidor (`[ingesta] … pon el modelo HMC5883L`). Solo avisa: no rechaza nada, y si el Hall no satura no salta.
- **Serpentina** en `services/geometria.js` (`indicesDeSerpentina`, `serpentinaDeIndices`, `puntoDeMalla`, `indiceDeMalla`) y `frontend/src/utils/geometria.js` (`indiceEnMalla`): el contrato de `docs/firmware-pico-w.md`, sección 7. El simulador y el emulador recorren igual que la Pico; los huecos se listan en ese orden; la gráfica de líneas ya no tiene huecos falsos.
- **Migración 008** (`server/migrations/008_sensor_qmc5883p.sql`): solo cambia `configuracion.sensor` a QMC5883P de 30 G conservando `lecturas_por_punto` y `offset_ut`; idempotente. ⚠ **No se aplicó en la base local** (la 006 y la 007 sí estaban). Sin ella el sistema sigue con HMC5883L.
- **Verificado** (MariaDB temporal y servidor de prueba): 64 tests unitarios (vector 3 × 2 × 2, ida y vuelta con un plano, `ny = 1`, `nx = 1`, conversión y saturado de los dos modelos, normalización) y 9 de integración (CSV contra el simulador, Pico emulada con pérdidas, duplicados y saturadas en los dos modelos y en serpentina, simulador QMC con saturadas). Con curl: QMC con −4096 no saturado, bit saturado, `saturado` inválido rechazado solo en esa lectura, HMC con −4096, 409, CSV con el modelo. Firmware real en el PC: QMC5883P (441 seq = 147 puntos × 3, orden del contrato, µT exactos, saturadas con `saturado = 1`), modo HMC (96 seq, −4096) y `firmware_hall_1d/` con HMC5883L (96 seq); las 23 pruebas de `firmware/pruebas_pc` y las de `firmware_hall_1d` pasan. En el navegador: Configuración › Sensor en los dos modelos y una simulación de 147 puntos con la gráfica sin cortes (índice = seq − 1 en las 147).
- **Mapa 3D de puntos medidos** (2026-11-13, pedido del usuario): `Canvas3D` ya no dibuja flechas; pone un punto (esfera, color del plano) en cada posición con alguna lectura, saturadas incluidas, para ver qué zonas ya se sondearon. Sin |B| ni dirección.
- `firmware/pruebas_pc/prueba_logica.py` (`test_mismo_conjunto_que_el_servidor`) todavía compara solo el **conjunto** de puntos con `geometria.js`; ahora podría compararlos punto por punto (es del firmware: pendiente de la decisión del usuario).

**Tiempo estimado y sábana 3D (2026-11-13, pedido del usuario; solo frontend, sin endpoints ni cambios en la base):**
- **Tiempo estimado** (`hooks/useTiempoEstimado.js`, debajo de la barra de progreso del `ControlPanel`): sin barrido, «Duración estimada del barrido elegido»; con barrido, «Tiempo restante» con la hora de fin y una cuenta atrás de 1 s. Ritmo histórico = mediana de duración / puntos recibidos de las últimas 20 sesiones cerradas del mismo origen (en simulación, de la misma velocidad) con ≥ 10 lecturas, leída de `GET /api/sesiones`; ritmo actual = tiempo entre la primera y la última lectura de la sesión (usa `tsDispositivo` si viene, porque el servidor pone la misma hora a un lote). Pasa del histórico al actual en las primeras 20 lecturas. En la base local (2026-11-13): Pico ≈ 0,6–0,95 s por lectura (mediana con arranque incluido 0,96 s), simulación 0,07 s (DC) y 0,13 s (AC).
- **Sábana 3D** (`Superficie3D.jsx`, antes «Superficie de |B| por plano»): en tema claro, figura blanca (planos `#F8F9FA`, rejilla `#CCCCCC`, Arial 11–12 px `#111111`); en tema oscuro, la misma sobre negro (planos `#0E1014`, rejilla `#3A3F47`, texto `#E6E8EC`; se exporta con el tema que se ve); sin contornos sobre la superficie, selector de magnitud (|B| con Viridis; Bx, By, Bz con RdBu de ColorBrewer simétrico en 0), barra de color con unidad (thickness 16, len 0,75), `uirevision: 'true'`, aspecto de la zona con z 0,7, PNG con escala 3 (botón de la cámara) y SVG (botón propio; la escena WebGL va como imagen dentro del SVG). **Ya no usa `visualizacion.escala_superficie`**: la opción se quitó de Configuración › Visualización (el servidor todavía guarda y valida la clave, sin efecto). **Girar durante el barrido:** antes no se podía porque Plotly se redibujaba ~11 veces por segundo (objetos `data`/`layout` nuevos en cada render y un `malla` nuevo del dashboard en cada cuadro) y cortaba el arrastre; ahora `data`, `layout` y `config` van memorizados sobre valores numéricos (~3 redibujos por segundo) y no se actualiza nada mientras el usuario arrastra o rueda sobre la figura (0 redibujos; al soltar se pone al día y `uirevision` conserva la cámara). Se mantiene `plotly.js-gl3d-dist-min` (la variante aprobada; trae `surface`).
- **Historial:** botón «Ver sábana 3D» en cada sesión desplegada con lecturas: pide `GET /api/sesiones/:id/mediciones` y usa el mismo componente (carga diferida de Plotly).
- Verificado en el navegador: estimación previa en modo real (0,96 s por punto, 17 sesiones), cuenta atrás en una simulación de 845 puntos (borrada después; el modo volvió a real), |B| y Bz, exportación SVG y PNG (`toImage`), sábana de la sesión 74 (real) desde el historial; sin errores en la consola ni en el servidor.

**Notas que deja la Fase 8 (pendientes y mejoras futuras):**
- ⚠ **Contraseña publicada:** el `.env` local usa `DB_PASSWORD=tms_password`, que aparece en el historial de git (commit `22d3e7f`, quitada en `010cb13`). No se reescribió el historial. En la Raspberry usa otra contraseña (COMANDOS.md 3.1); si el repositorio es público, cámbiala también en local.
- **Acceso desde el hotspot (comprobado con Nginx y una copia de `tms.conf`):** por HTTPS funciona con la IP o cualquier nombre, porque `tms.conf` es el único servidor en el 443. Por HTTP, el sitio `default` de Raspberry Pi OS captura `http://<IP>`; la guía lo deshabilita y recomienda el nombre de host `tms` → `https://tms.local` por mDNS. `tms.ipn.local` no se resuelve por mDNS (dos etiquetas).
- La versión en `/status` es `3.0.0+desconocido` si `/opt/tms` no es un repositorio git (por ejemplo, copiado con rsync); el unit de systemd agrega `safe.directory` para el caso con git.
- Pendiente con hardware: probar el firmware de `firmware/` con la Pico W, la mesa y el QMC5883P real (ver «Firmware cliente final»).
- Pendiente de decidir: «Medir cero» del sensor (necesita un endpoint), qué hacer con `lecturas_por_punto > 1` (promediar en la Pico o en el servidor), y las cuestiones abiertas de abajo.
- Mejoras posibles: pasar Lighthouse o axe cuando se puedan instalar; mostrar en el historial la superficie de una sesión pasada; paginar `GET /sesiones` si el historial crece mucho; traducir a lenguaje llano los mensajes 422 del servidor.

**Vulnerabilidades que quedan:**
- En producción (`npm audit --omit=dev`): **0** en el servidor y **0** en el frontend (2026-11-10).
- Solo de desarrollo: 2 moderadas en `nodemon` → `minimatch` (`npm audit fix` no las resuelve) y `esbuild`/`vite` en el frontend (corregirlas exige subir Vite de versión mayor, y no se hace). No llegan a la Raspberry: allí se instala con `--omit=dev` y Vite solo se usa para compilar.
- `plotly.js` → `maplibre-gl` desapareció en la Fase 6 (`plotly.js-gl3d-dist-min` + `.npmrc` con `legacy-peer-deps`).

---

## 7. Especificación acordada (lo que falta construir)

### 7.0 Parámetros de cada medición (requisito del usuario, 2026-11-09)

Al iniciar una sesión, en la barra de **configuración de la medición** del panel de control, el operador elige tres cosas. Se guardan **con la sesión** en la base de datos y son **filtros** en Mediciones pasadas:

| Parámetro | Valores | Columna en `sesiones` |
|---|---|---|
| Velocidad | **DC — rápida** o **AC — normal** (ya existía) | `modo ENUM('DC','AC')` |
| Paso de medición | **Libre, en mm** (decisión del usuario, 2026-11-10): de 1 mm en adelante, con un decimal; 5, 10 y 20 mm son solo sugerencias. Se aplica igual a X, Y y Z | `paso_mm DECIMAL(4,1) UNSIGNED NOT NULL DEFAULT 5.0` (migración 006) |
| Medio | **Campo magnético** o **Solución salina con voltaje** (solo se guarda el medio, sin el valor del voltaje) | `medio ENUM('campo_magnetico','solucion_salina') NOT NULL DEFAULT 'campo_magnetico'` |

- `POST /api/sesiones {modo, paso_mm, medio}`. Si faltan `paso_mm` o `medio`, se usan los predeterminados de la configuración (`barrido.paso_predeterminado_mm`, y `campo_magnetico`).
- **Zona de muestreo** (decisión del usuario, 2026-11-10; migración 007): el operador elige en el panel, junto a velocidad, paso y medio, el tamaño de la zona en X, Y y Z (mm, un decimal; botón «Toda la base»). Se guarda en `sesiones.zona_x_mm/zona_y_mm/zona_z_mm`. No puede pasar de los **límites de la base** (`barrido.limite_x_mm/limite_y_mm/limite_z_mm`, Configuración › Barrido, solo admin; se cambian si se cambia de base) → 422. Coordenadas de la zona: x 0..zona.x, y 0..zona.y, z 0..zona.z; la zona va **centrada bajo la bobina** (el simulador pone el eje en zona/2).
- **Geometría** (`mallaDeZona`): `grid_nx = floor(zona.x / paso) + 1`, `grid_ny = floor(zona.y / paso) + 1`, `z_levels = 0, paso, 2·paso …` hasta `zona.z`, `puntos = grid_nx × grid_ny × planos`; las posiciones se redondean a décimas. Si el paso no divide la zona, el último punto queda antes del borde. La validación de `zMM` usa los planos **de la sesión**, con tolerancia de coma flotante (`indicePlano`).
- **Límites del paso** (`services/geometria.js` y `frontend/src/utils/geometria.js`): mínimo 1 mm (el posicionamiento tiene ±1 mm de error), máximo el tamaño de la placa, un decimal, y como máximo **25 000 puntos** por sesión (`MAX_PUNTOS_SESION`: el mapa 3D dibuja una flecha por punto). Con la placa de 60 mm y z_max 20 el paso mínimo práctico es unos 1,5 mm. Fuera de eso, 422.
- En el dashboard el paso se escribe en un campo (mm) con un botón de 5 mm al lado (pedido del usuario: sin botones de 10 y 20); debajo se ve la malla y el total. En el historial el filtro de paso es un campo libre con sugerencias (los más usados y los que ya hay en el historial); `GET /sesiones?paso_mm=7.5` acepta punto o coma.
- La **física del simulador es la misma** en los dos medios; el medio es una etiqueta de la sesión. (Que la solución salina con voltaje se simule distinto queda como pregunta abierta.)
- La Pico W recibe `paso_mm` y `medio` en `sesion_activa` del latido (Fase 4), para saber qué malla recorrer.
- Las sesiones anteriores a la migración 003 quedan como `paso_mm = 5` y `medio = 'campo_magnetico'`.
- El historial permite filtrar por **modo**, **paso**, **medio**, origen y fecha.

### 7.1 Usuarios y login (Fase 2)
- **Roles:**
  - `admin`: todo, incluidos los usuarios y la configuración del sistema.
  - `operador`: inicia y detiene barridos, edita las notas de sus sesiones y exporta.
  - `observador`: solo mira y exporta.
- **Tabla `usuarios`:** `id, usuario UNIQUE, nombre, rol ENUM, hash_password, activo BOOL, debe_cambiar_password BOOL, preferencias JSON` (por ejemplo, el tema), `creado_en, ultimo_acceso`.
- **Tabla `sesiones_login`:** `id` (hash SHA-256 del token, CHAR(64) PK), `usuario_id, creada_en, expira_en, ultimo_uso, ip, user_agent`. El nombre evita confundirla con la tabla `sesiones` de medición.
- **Contraseñas:** `crypto.scrypt` con una sal aleatoria de 16 bytes, guardadas como `scrypt$N$r$p$salHex$hashHex`. La comparación se hace con `timingSafeEqual`. Mínimo 8 caracteres.
- **Cookie** `tms_sesion`: `HttpOnly; SameSite=Strict; Path=/`, y `Secure` cuando `NODE_ENV=production`. Expira a las 12 h y se renueva con el uso. Se lee a mano desde `req.headers.cookie`, sin cookie-parser.
- **Límite de intentos:** 5 fallidos por usuario e IP en 15 minutos, guardados en memoria; después responde 429. Detrás de Nginx, la IP real llega por `X-Real-IP`, así que se usa `app.set('trust proxy', 'loopback')`.
- **Endpoints:**
  - `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/yo`, `POST /api/auth/cambiar-password`, `PATCH /api/auth/preferencias`.
  - Solo para admin: `GET/POST /api/usuarios`, `PATCH /api/usuarios/:id` (nombre, rol, activo) y `POST /api/usuarios/:id/restablecer-password`.
- **Protección:**
  - `GET /api/status` es la única ruta pública.
  - Todo lo demás exige sesión, incluido el SSE. EventSource manda la cookie porque es del mismo origen.
  - El dispositivo (Fase 4) se autentica con un token aparte.
- **`server/scripts/crear-admin.js`:** crea o restablece el usuario `admin` pidiendo la contraseña por terminal y lo marca con `debe_cambiar_password`. Con `--predeterminado` lo deja como admin / admin sin cambio obligatorio.
- No se puede desactivar ni degradar al último admin activo.

### 7.2 Configuración y modos (Fase 3)
- **Tabla `configuracion`:** `clave VARCHAR PK, valor JSON, actualizado_en, actualizado_por`. Los valores por defecto se cargan en la migración.

  | Clave | Valor por defecto |
  |---|---|
  | `general` | `{ inicio_medicion: { x_mm: 0, y_mm: 0, z_mm: 0 } }` (migración 009; el origen de la mesa, desde el 2026-11-14): punto de inicio de la medición en mm de máquina. Números de 0 a 1000 con un decimal; los límites reales de la mesa (410/562/88) los valida la Pico. Se copia en `sesiones.config_general` al iniciar una sesión `hw` y la Pico lo recibe en `sesion_activa.inicio_medicion` |
  | `modo_operacion` | `'simulacion'` o `'real'` |
  | `barrido` | `{ limite_x_mm: 60, limite_y_mm: 60, limite_z_mm: 20, standoff_mm: 5, paso_predeterminado_mm: 5 }` (límites de la base; antes de la migración 007 era `{grid_size_mm, z_max_mm, …}`, que el validador todavía convierte) |
  | `sensor` | `{ modelo: 'QMC5883P', rango_g: 30, cuentas_por_g: 1000, lecturas_por_punto: 1, offset_ut: {x:0,y:0,z:0} }` (desde la migración 008). Con `modelo: 'HMC5883L'`: `{ rango_ga: 1.9, lsb_por_ga: 820, … }` (1,9 Ga por decisión del usuario, 2026-11-10: con 1,3 Ga saturaban 4 puntos) |
  | `simulacion` | `{ ms_por_punto: {DC:60, AC:120}, semilla: 12345, ruido_sigma_ut: 0.25, radio_bobina_mm: 25, campo_centro_ut: 120, prob_hueco: 0, prob_saturacion: 0 }` |
  | `dispositivo` | `{ intervalo_latido_s: 5, umbral_desconexion_s: 15 }` |
  | `visualizacion` | `{ ventana_grafica: 80, filas_tabla: 60, decimales: 3, escala_superficie: 'Jet', rotacion_auto: true, reducir_animaciones: false }` |
  | `datos` | `{ zona_horaria: 'America/Mexico_City' }` |

  Las ganancias válidas del HMC5883L son:

  | Rango (Ga) | LSB/Ga |
  |---|---|
  | 0,88 | 1370 |
  | 1,3 | 1090 |
  | 1,9 | 820 |
  | 2,5 | 660 |
  | 4,0 | 440 |
  | 4,7 | 390 |
  | 5,6 | 330 |
  | 8,1 | 230 |

- **Servicio `services/configuracion.js`:** guarda la configuración en caché en memoria (se carga al arrancar y se actualiza al cambiarla) y la difunde por SSE (`event: configuracion`). `config/barrido.js` deja de tener constantes fijas y lee de este servicio.
- **Endpoints:** `GET /api/configuracion` (cualquier usuario con sesión) y `PUT /api/configuracion/:clave {valor}` (solo admin, con validación por clave). Cambiar `general`, `modo_operacion`, `barrido` o `sensor` con una sesión abierta responde 409.
- **Sesiones:** se agregan las columnas `origen ENUM('sim','hw') NOT NULL`, `paso_mm` y `medio` (ver 7.0). Todas las sesiones existentes son `'sim'`, de 5 mm y de campo magnético. Solo puede haber **una sesión abierta a la vez**: si ya hay otra, responde 409.
- **El simulador pasa al servidor** (`services/simulador.js`):
  - Arranca al crear una sesión en modo simulación y se detiene al cerrarla. Al recorrer todos los puntos de la malla de la sesión (845 con el paso de 5 mm), cierra la sesión solo.
  - Inserta y difunde a través del **mismo servicio de ingesta** que usa la API (`services/ingesta.js`).
  - Usa la física de una espira exacta, con integrales elípticas K(k) y E(k) calculadas por AGM, normalizada para que |B| en el centro con z = 0 sea `campo_centro_ut`, y con z_real = z + standoff.
  - Usa una semilla (mulberry32) y ruido gaussiano (Box–Muller) con σ igual a `ruido_sigma_ut`.
  - Inyecta huecos y saturación según las probabilidades configuradas.
- En modo simulación, `POST /api/mediciones` desde fuera responde 409.
- El frontend deja de generar muestras: solo crea o cierra la sesión y dibuja lo que llega por SSE.

### 7.3 Pico W (Fase 4)
- **Tabla `dispositivos`:** `id, nombre, token_hash, activo, creado_en, ultimo_latido DATETIME(3), ip, firmware, rssi, uptime_s`.
- **Token:** lo genera un admin con `POST /api/dispositivo/token`, que lo muestra **una sola vez**. Se guarda como SHA-256. El dispositivo lo envía como `Authorization: Bearer <token>`. Se revoca con `DELETE /api/dispositivo/token` (agregado en la Fase 4).
- **Latido:** `POST /api/dispositivo/latido {firmware, rssi, uptime_s, ts_dispositivo_ms}` cada `intervalo_latido_s`. Responde `{ ok, modo_operacion, sesion_activa: {id, modo, paso_mm, medio, zona_mm, grid_nx, grid_ny, z_levels_mm, puntos_esperados, ultimo_seq, barrido, sensor, inicio_medicion?} | null, intervalo_latido_s, servidor_ts_ms }`. Así la Pico sabe cuándo empezar a enviar sin necesidad de otra tecnología, y `ultimo_seq` le permite seguir numerando tras un reinicio.
- **Ingesta por lotes:** `POST /api/dispositivo/mediciones {sesionId, lecturas:[{seq, xMM, yMM, zMM, raw:{x,y,z}, saturado?, ts_ms}]}`.
  - Solo en modo real y con la sesión abierta.
  - El servidor convierte las cuentas a µT con la copia del sensor de la sesión y resta el offset (QMC5883P: `cuentas_por_g`; HMC5883L: `lsb_por_ga`).
  - Marca `saturado` si la lectura trae `saturado: true` (los dos modelos) o, con HMC5883L, si algún eje vale −4096.
  - Es idempotente gracias a `UNIQUE(sesion_id, seq)`.
  - Responde `{aceptadas, duplicadas, rechazadas:[{seq, error}]}`.
- **Columnas nuevas en `mediciones`:** `seq INT NULL, raw_x/raw_y/raw_z SMALLINT NULL, saturado BOOL NOT NULL DEFAULT 0, ts_dispositivo DATETIME(3) NULL`, más `UNIQUE(sesion_id, seq)`. El simulador también numera `seq`.
- **Estado:** `services/dispositivo.js` guarda el último latido. Un temporizador de 1 s detecta el paso a desconectado según `umbral_desconexion_s` y lo difunde (`event: dispositivo {enLinea, ultimoLatido, firmware, rssi, ip}`). `GET /api/dispositivo/estado` lo devuelve para quien tenga sesión.
- **Herramientas:**
  - `server/scripts/emular-pico.js` simula la Pico (latido y lotes) para probar sin hardware.
  - `docs/firmware-pico-w.md` documenta el protocolo y las notas del sensor.
  - `firmware/pico_w_cliente_ejemplo.py` es un ejemplo en MicroPython de referencia.

### 7.4 Datos y trazabilidad (Fase 5)
- Las columnas numéricas de `mediciones` pasan de FLOAT a **DOUBLE**.
- **`sesiones` gana:** `usuario_id` (quien la inició), `notas TEXT`, `puntos_esperados`, `puntos_recibidos`, `huecos JSON` (posiciones que faltan, calculadas al cerrar), `config_barrido JSON`, `config_sensor JSON`, `config_simulacion JSON` (copias de la configuración al iniciar), `version_software` (versión de `package.json` más el commit de git si existe), `version_firmware` y `eliminada_en` para el **borrado lógico**.
- `DELETE` hace borrado lógico; solo un admin puede restaurar con `POST /api/sesiones/:id/restaurar`. `PATCH /api/sesiones/:id {notas}`.
- `GET /api/sesiones/activa` devuelve la sesión abierta con todas sus mediciones, para quien abre el dashboard tarde.
- **SSE con `id:`** en cada evento y un búfer circular de unos 2000 eventos, para reenviar desde `Last-Event-ID` al reconectarse.
- **CSV generado en el servidor** (`GET /api/sesiones/:id/csv`): un encabezado de metadatos con líneas `# clave: valor` y columnas con su unidad: `timestamp_utc, seq, x_mm, y_mm, z_mm, bx_uT, by_uT, bz_uT, magnitud_uT, raw_x, raw_y, raw_z, saturado`.

### 7.5 Frontend (Fases 6 y 7)
- **Login** antes de todo. Si hay `debe_cambiar_password`, se fuerza el cambio.
- **Menú lateral** que se abre con el botón ☰ de la barra superior. Contiene:
  - el usuario y su rol;
  - el **modo de operación** (Simulación o Real — Pico W → servidor), solo para admin;
  - el **tema** (Oscuro, Claro o Sistema);
  - la navegación: Dashboard en vivo, Mediciones pasadas y Configuración (Barrido, Sensor, Simulación, Dispositivo, Visualización y Usuarios, esta última solo para admin);
  - Cerrar sesión.
- **Barra superior:** etiqueta visible de **SIMULACIÓN** cuando corresponda, estado del servidor y, **solo en modo real**, el estado de la **Pico W**: "en línea · hace 2 s", "sin señal hace 40 s" o "nunca conectada".
- **Tema claro** (propuesta; el contraste se verifica en la Fase 7):

  | Token | Oscuro (no cambia) | Claro |
  |---|---|---|
  | Fondo | `#0d0d0f` | `#F4F5F7` |
  | Tarjeta | `#1a1a20` | `#FFFFFF` |
  | Texto | `#eef0f5` | `#1B1D23` |
  | Bx | `#00e5ff` | `#007C8C` |
  | By | `#ff00c8` | `#A3007F` |
  | Bz | `#00ffa3` | `#007A55` |
  | \|B\| | `#ffe600` | `#7A6500` |
  | Guinda | `#c0233f` | `#8b1a2f` |

  Se activa con `data-theme` en `<html>` y con `data-bs-theme` para Bootstrap. Chart.js, Three.js y Plotly leen los colores de los tokens.
- **Navegación en la URL** con la History API (`?vista=dashboard|historial|configuracion&seccion=…`), sin react-router.
- **Gráficas:** se mantienen las cinco, con los ajustes de la Fase 6 (ver el prompt correspondiente).

### 7.6 Hallazgos de la auditoría (todos atendidos)

| Hallazgo | Cómo quedó |
|---|---|
| Datos simulados y reales mezclados (C1) | Resuelto: `origen` por sesión, modo de operación bloqueado con una sesión abierta, etiqueta SIMULACIÓN, filtro por origen (Fases 3 y 5). |
| Unidades y calibración (C3) | Resuelto: µT en toda la API, cuentas crudas guardadas, conversión con ganancia y offset en el servidor, copias de la configuración del sensor por sesión (Fases 3 a 5). |
| Pérdida silenciosa de muestras (C4) | Resuelto: `seq` idempotente con reintentos, huecos calculados y listados, SSE recuperable con `Last-Event-ID` (Fases 4 a 6). |
| Inyección y borrado sin autenticación (A3) | Resuelto: login con roles (Fase 2), token de la Pico (Fase 4), borrado lógico (Fase 5). |
| Simulador incorrecto (A5) | Resuelto en la Fase 3 (espira exacta, verificado contra la fórmula en el eje). |
| Ningún test (A6) | Resuelto: 53 unitarios y 5 de integración (Fase 8). |
| Metadatos de reproducibilidad (A7) | Resuelto: configuración, semilla, versiones de software y firmware con cada sesión; CSV con encabezado (Fase 5). |
| Precisión float32 (M1) | Resuelto para los datos nuevos (DOUBLE, Fase 5); los viejos conservan su error. |
| Gráficas engañosas (M2–M4) | Resuelto: eje X por posición con huecos visibles, escala de color fija por sesión, flechas relativas al máximo y orientación diestra (Fase 6). |
| Condiciones de carrera (M5) | Resuelto: cola de sesiones, transacción con `FOR UPDATE` en los lotes, guardia contra doble inicio, respuestas viejas descartadas en el historial (Fases 3 a 6). |
| Ritmo marcado por el navegador (M6) | Resuelto en la Fase 3. |
| Rendimiento (M7) | Resuelto: un render por cuadro, Plotly diferido y limitado, Three.js bajo demanda, bundle inicial de 860 kB (Fase 6). |
| SSE sin ids (M8) | Resuelto en la Fase 5. |
| CSV sin metadatos (M10) | Resuelto en la Fase 5. |
| KPI desfasado (B1) | Resuelto: el KPI muestra la última lectura recibida (Fase 6). |
| Documentación y carpeta `mnt/` (B5) | Resuelto: COMANDOS.md, README, firmware y diseño documentados; `mnt/` borrada (Fase 8). |

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

### Regla del usuario sobre el grafo (2026-11-10)

- **Antes de cualquier Glob o Grep, lee primero `graphify-out/GRAPH_REPORT.md`.** Esta regla del usuario tiene prioridad sobre la indicación anterior de leerlo "solo para revisiones de arquitectura". Después puedes afinar con `graphify query`, `path` o `explain`.
- Graphify está instalado en un entorno virtual propio (`~/.local/share/graphify/venv`, enlazado en `~/.local/bin/graphify`), porque Debian bloquea `pip install` en el Python del sistema (PEP 668). Si `graphify` no está en el PATH de una shell, usa esa ruta.
- Los hooks de git (`post-commit`, `post-checkout`, `post-merge`, `post-rewrite`) reconstruyen el grafo **solo con los cambios de código** (AST, sin costo). Los cambios en documentos (`CLAUDE.md`, `COMANDOS.md`, `docs/`) necesitan `/graphify . --update`, que vuelve a pasar esos archivos por un subagente. El log de los hooks queda en `~/.cache/graphify-rebuild.log`.
- Lo que Graphify no lee está en `.graphifyignore` (incluye `.env`, certificados, `node_modules`, `package-lock.json` y `mnt/`).
