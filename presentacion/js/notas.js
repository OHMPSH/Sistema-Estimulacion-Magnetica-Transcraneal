/* Notas del orador: guion de la defensa (unos 18–19 min a 130 palabras por minuto).
   Sale del guion que preparó la sesión de la tesis, ajustado al texto que tiene cada
   diapositiva. [AVANZAR] = pulsar para el siguiente paso de la diapositiva.
   Solo se ven en la ventana del orador (tecla N), nunca en la presentación. */
window.NOTAS = {
  1: `(0:25)
Buenos días. Somos Cristián Gonzalo Pérez Nava y Marcopolo Silva Hernández, de Ingeniería en Comunicaciones y Electrónica. Presentamos el diseño de un Sistema Automatizado de Adquisición y Visualización de Datos para la medición y caracterización de equipos de estimulación magnética transcraneal, o TMS. Nuestros asesores son el doctor Pedro Martínez Ortiz y la ingeniera María Ivonne Gutiérrez Villalba.`,

  2: `(0:15)
Primero planteamos el problema, la justificación y los objetivos. Después mostramos el sistema funcionando, cómo está construido y qué tecnologías usa. Cerramos con los problemas que enfrentamos, los costos, las conclusiones y el trabajo a futuro.`,

  3: `(1:00)
Para caracterizar un equipo de TMS hay que medir las tres componentes del campo magnético, Bx, By y Bz, y los voltajes que el campo induce.
Hoy esa medición es secuencial: se mide un eje a la vez, cada ciclo toma unas tres horas y no hay telemetría; nadie puede seguir la medición a distancia.
El Internet de las cosas y el cómputo en el borde permiten otra forma de trabajar: adquirir las tres componentes a la vez, barrer de forma autónoma y ver los datos desde otro equipo.
Esa es nuestra propuesta, el SAVD: una Raspberry Pi Pico 2 W, una Raspberry Pi 5, Node.js, MariaDB y React.`,

  4: `(0:35)
Aquí se ven tres geometrías de bobina: la anular, la de ocho y la de doble D. [AVANZAR] Sobre cada una aparece su sábana, que es la superficie de la componente Bz sobre el plano de medición. Cada geometría produce un campo distinto, y por eso hay que mapearlo punto por punto. Ese mapa, en una malla y con sus tres componentes, es lo que el sistema tiene que obtener. Y cuantos más puntos tiene la malla, más pesa el tiempo de cada uno.`,

  5: `(1:00)
El problema tiene tres partes.
La primera es el tiempo. El procesamiento es secuencial: Bx, By y Bz se miden por separado, unas tres horas por componente; en promedio, unas nueve horas para tener las tres. Y todo ese tiempo alguien tiene que estar presente.
La segunda es que no hay telemetría en tiempo real: no se ven los vectores mientras se mide, y los datos solo se consultan al terminar el barrido.
La tercera son los datos: no hay una base de datos relacional ni una interfaz web para organizarlos, exportarlos o consultar mediciones anteriores.`,

  6: `(1:00)
Lo que más justifica el proyecto es la reducción del tiempo. En lugar de medir un eje a la vez, el magnetómetro entrega las tres componentes en una sola lectura, y la mesa recorre la malla sola. Con eso, una medición pasa de unas nueve horas a cerca de treinta minutos.
En infraestructura, pasamos de un equipo aislado a una arquitectura distribuida: un servidor central en la Raspberry Pi 5, con Node.js, Express y el patrón modelo-vista-controlador.
Y en visualización, un Dashboard en React permite seguir el campo en tiempo real desde cualquier equipo de la red local y ajustar los parámetros a distancia.`,

  7: `(0:35)
El objetivo general fue diseñar un Sistema Automatizado de Adquisición y Visualización de Datos con arquitectura IoT para caracterizar el campo magnético de equipos de TMS. [AVANZAR] El sistema despliega una interfaz telemétrica web que permite ver los datos en tiempo real y ejecutar el barrido espacial de forma autónoma, sin supervisión presencial. El modelo 3D muestra justo eso: la mesa lleva el sensor a cada punto y mide. Es decir, posicionar, medir, guardar y mostrar en una sola cadena.`,

  8: `(1:00)
Para lograrlo nos fijamos cinco objetivos específicos.
Uno: un módulo de adquisición con la Pico 2 W que obtenga las tres componentes en una sola lectura y reduzca el tiempo de caracterización.
Dos: un esquema relacional en MariaDB que asegure la integridad de los datos, conserve la memoria histórica y optimice las consultas SQL.
Tres: un backend en la Raspberry Pi 5 con Node.js, Express y el patrón MVC, como nodo central de ingesta y de peticiones.
Cuatro: un frontend en React que muestre los vectores y la telemetría en tiempo real por la red local.
Y cinco: una aplicación móvil multiplataforma para ajustar los parámetros a distancia y ejecutar el barrido sin supervisión presencial.
Los tres primeros cubren la cadena de datos, de la Pico al servidor; los dos últimos, la forma en que el usuario la ve y la controla.`,

  9: `(1:10)
Así se ve el sistema mientras mide. Arriba está la barra de control: el operador elige la velocidad, el paso, el medio y la zona, y la interfaz calcula cuántos puntos tiene la malla. Debajo están los indicadores: el estado de la sesión, el plano Z, la magnitud del campo y la posición de la última lectura.
[AVANZAR] Esta es la gráfica de Bx, By y Bz en vivo. El eje horizontal es el número de punto de la malla, no la hora; así, si falta un punto, se ve el hueco.
[AVANZAR] A la izquierda, el mapa 3D marca cada punto ya medido, con un color por plano, y sirve para seguir la cobertura del barrido. A la derecha, la sábana 3D se construye conforme llegan los puntos, sin interpolar. Todo llega por Server-Sent Events: si recargamos la página a la mitad, el barrido se reconstruye completo. Los botones de iniciar y detener solo aparecen para operadores y administradores.`,

  10: `(0:40)
Cada barrido queda guardado como una sesión. En el historial se filtran por velocidad, paso, medio, origen y día. Cada tarjeta muestra los puntos recibidos sobre los esperados y los huecos.
[AVANZAR] Al abrir una sesión se ve su sábana 3D, con el mismo componente del Dashboard. También se puede exportar a CSV: el archivo lleva en su encabezado la configuración, las versiones y la completitud, para analizarlo en otra herramienta sin consultar la base. El borrado es lógico: el administrador puede consultar y restaurar una sesión eliminada.

[CAMBIO DE PRESENTADOR]`,

  11: `(0:35)
Este es el sistema completo, en cuatro bloques. Primero, el entorno físico: la bobina, la mesa de tres ejes y el sensor. Segundo, la Pico 2 W, que mueve la mesa, lee el sensor y envía las lecturas por Wi-Fi. Tercero, el servidor en la Raspberry Pi 5, con el backend y la base de datos. Y cuarto, la visualización en el navegador y en la app. Veamos cada bloque.`,

  12: `(0:45)
El campo que se caracteriza lo genera la bobina de TMS. La mesa es cartesiana, de tres ejes: cada eje tiene un motor NEMA 17, un controlador TB6600 y un husillo T8. El sensor es un magnetómetro QMC5883P. Se comunica por I2C, en la dirección 0x2C, y lo configuramos en el rango de ±30 gauss. Lo importante es que entrega Bx, By y Bz en una sola transacción: las tres componentes de un punto salen del mismo ciclo de conversión, y no de tres recorridos distintos.`,

  13: `(1:00)
La Pico 2 W corre un firmware en MicroPython. Los pulsos de los motores los generan las máquinas PIO, alimentadas por DMA, sin ocupar al procesador. La mesa recorre cada plano en serpentina, así que entre dos puntos solo se mueve un eje. En cada punto, la Pico promedia diez lecturas y marca si alguna se saturó. Cada lectura lleva un número de secuencia y se guarda en un búfer. La Pico envía un lote cuando junta 25 lecturas o cuando la más antigua lleva tres segundos esperando. Si la red falla, reintenta con los mismos números, y el servidor no duplica nada. Y si la Pico se reinicia, reanuda en la lectura siguiente a la última que el servidor confirmó. Cada cinco segundos, la Pico manda un latido con su estado.`,

  14: `(0:45)
En la Raspberry Pi 5 corre el backend en Node.js con Express, organizado con el patrón MVC. Valida cada lectura, convierte las cuentas crudas a microteslas, calcula la magnitud y controla las sesiones de medición. Las contraseñas se guardan con scrypt, la sesión viaja en una cookie HttpOnly y hay tres roles. MariaDB guarda sesiones, mediciones, configuración y usuarios, con todas las horas en UTC. Nginx funciona como proxy inverso con HTTPS para los navegadores. Además, al arrancar, el servidor cierra cualquier sesión que haya quedado abierta por un reinicio o un corte de luz.`,

  15: `(0:30)
Cada lectura nueva se difunde de inmediato por Server-Sent Events a todos los equipos conectados. El Dashboard en React y Vite muestra Bx, By y Bz en vivo, el mapa 3D y la sábana 3D, además del historial y la exportación a CSV. La app para Android, hecha con React Native, usa la misma API: con ella se configura, se inicia y se sigue el barrido.`,

  16: `(0:30)
En resumen, el software: Node.js y Express en el backend; React y Vite en el frontend, con Chart.js para las gráficas, Three.js para el mapa 3D y Plotly para la sábana; y React Native para la app. La base es MariaDB con InnoDB, seis tablas y transacciones. El firmware está en MicroPython, y la comunicación es HTTP y JSON sobre Wi-Fi, con token y SSE.`,

  17: `(0:30)
En hardware: la Pico 2 W, con el chip RP2350, Wi-Fi nativo, I2C y PIO. El sensor es el magnetómetro QMC5883P de tres ejes, en el rango de ±30 gauss. El servidor es una Raspberry Pi 5 de 8 GB. La mesa usa motores NEMA 17, controladores TB6600 y husillos T8. Y aprovechamos el equipo que ya existía en el laboratorio: el generador y las bobinas de TMS, entre otros.`,

  18: `(0:45)
La base tiene seis tablas relacionadas. Usuarios guarda las cuentas con su rol. Sesiones_login guarda los accesos abiertos, con el token cifrado como hash. Cada barrido es una fila de sesiones, con su zona, su paso, su medio y una copia de su configuración. Mediciones guarda la posición, las tres componentes y la magnitud en microteslas, las cuentas crudas y la hora. Las cuentas crudas se guardan junto con los valores convertidos, para conservar la trazabilidad. El número de secuencia es único por sesión, y eso impide guardar una lectura dos veces. Configuración y dispositivos completan el esquema.`,

  19: `(1:00)
Estos fueron los problemas principales. El más importante fue el sensor: lo compramos como HMC5883L y nunca respondió en su dirección. Al escanear el bus encontramos un chip en 0x2C: era un QMC5883P. Tuvimos que reescribir el controlador del sensor y adaptar el servidor a los dos formatos de cuentas.
Los demás: la Pico se reiniciaba y perdía la conexión USB a mitad del barrido, y lo resolvimos rehaciendo el cableado de tierras. Se colgaba al detener porque el firmware abortaba el DMA en la dirección del RP2040; ahora detecta el chip. Unas seis peticiones Wi-Fi por segundo la saturaban, y las limitamos a una. Y la escala de los rieles salía al doble, lo que corregimos en la interfaz. Seguimos estudiando unos apagones esporádicos de la Pico.`,

  20: `(0:25)
Estimamos lo que costaría desarrollar el SAVD si se contratara formalmente. El total es de 156,172.71 pesos. La mayor parte, 128,496, es el sueldo de los dos autores durante seis meses, a cuatro horas diarias. El equipo de cómputo y el hardware suman 25,221.88, y la luz y el internet, 2,454.83.`,

  21: `(1:30)
En conclusión, se cumplió el objetivo general: el SAVD barre, mide y muestra en tiempo real el campo, de forma autónoma y con arquitectura IoT. Por objetivo:
Uno: el módulo de adquisición con la Pico 2 W obtiene Bx, By y Bz a la vez con el QMC5883P, sobre la mesa de tres ejes.
Dos: el esquema relacional en MariaDB guarda sesiones, mediciones y configuración, con integridad y sin duplicados.
Tres: el backend en la Raspberry Pi 5, con Node.js, Express y MVC, es el nodo central de datos.
Cuatro: el frontend en React muestra Bx, By, Bz, el mapa 3D y la sábana 3D en tiempo real por la red local.
Cinco: la aplicación móvil ajusta los parámetros, inicia el barrido y lo sigue sin supervisión.
Nuestro barrido real más grande fue de 777 puntos en 9.4 minutos. En resumen, aproximadamente pasamos de unas nueve horas a cerca de treinta minutos por medición. Y algo que aprendimos: la mayor parte del beneficio no viene de medir más rápido, sino de organizar el proceso. Las tres componentes salen en un solo recorrido, la mesa no regresa al inicio de cada fila, la Pico se recupera sola y cada sesión queda guardada con todo lo necesario para revisarla después.`,

  22: `(0:50)
Hacia adelante hay tres frentes. En la mesa: agregar finales de carrera, para que la mesa encuentre su origen sola, y medir el error posicional frente a la meta de ±1 milímetro, junto con la holgura de los husillos. En la medición: integrar el sensor Hall de tres ejes para registrar los pulsos de la bobina, medir el voltaje inducido en el modelo de solución salina, y promediar varias lecturas por punto y fijar el cero del sensor desde la interfaz. Y en software y validación: llevar el previsualizador de la bobina a la app, comparar en el laboratorio contra el método actual y llevar el sistema a internet, para consultar las mediciones fuera de la red local.`,

  23: `(0:25)
El trabajo se presentó en la modalidad de póster en el 3.er Congreso Multidisciplinario IEEE Cinvestav, CMIC 2026, en el Simposio de Propagación y Antenas, el 16 de octubre de 2026. El póster se tituló «Arquitectura integral para la automatización y monitoreo remoto de mediciones electromagnéticas en experimentos de estimulación magnética transcraneal».`,

  24: `(0:10)
Este es el reconocimiento que nos otorgó la Rama Estudiantil IEEE del Cinvestav Zacatenco. Muchas gracias por su atención; quedamos atentos a sus preguntas.

PREGUNTAS PROBABLES DEL JURADO
1. ¿Por qué el QMC5883P no sirve para medir una bobina de TMS? Muestrea a 200 Hz con un fondo de escala de 30 G: no resuelve la forma de onda de un pulso de TMS y con un campo alterno da lecturas falsas por aliasing. Fue un sensor de prueba; cambiarlo es trabajo a futuro.
2. ¿Cómo garantizan que no se pierdan ni se dupliquen lecturas? Número de secuencia por lectura; la Pico la conserva en un búfer hasta que el servidor confirma el lote y reintenta; el servidor descarta las repetidas con un índice único por sesión y secuencia; tras un reinicio, la Pico reanuda en la siguiente a la última guardada.
3. ¿Por qué SSE y no WebSocket? Los datos solo van del servidor al navegador; SSE usa una respuesta HTTP normal, se reconecta solo y, con Last-Event-ID, el servidor reenvía lo perdido.
4. ¿Qué precisión tiene la mesa? 50 pulsos por mm: 0.02 mm por pulso. El ±1 mm es un requisito de diseño que todavía no se mide con calibrador (trabajo a futuro).
5. ¿Por qué no midieron el voltaje inducido? No se pudo replicar en este trabajo; el sistema ya lo prevé con el campo «medio» de cada sesión, su selector y su filtro.
6. ¿Qué pasa si se va la luz a mitad de un barrido? InnoDB conserva lo ya confirmado; al arrancar, el servidor cierra la sesión abierta y calcula sus huecos; en su siguiente latido la Pico se detiene y vuelve al descanso.
7. ¿Por qué una Raspberry Pi 5? Computadora de placa única de bajo consumo que puede quedar fija en el laboratorio, con Raspberry Pi OS de 64 bits.
8. ¿Qué datos guarda cada sesión? Cuentas crudas y valores en µT, copias de la configuración, versiones del software y del firmware, la hora de cada lectura y la lista de huecos; el CSV lleva todo eso en su encabezado.`
};
