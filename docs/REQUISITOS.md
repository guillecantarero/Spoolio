# Spoolio — Requisitos y decisiones

Actualización de interfaz (9 de diciembre de 2026): en el alta de bobina, ubicación, formato y cantidad se presentan en una fila con proporción 1:1:2. La ubicación usa el icono de la ficha: pulsación corta abre las ubicaciones y pulsación larga muestra el nombre elegido. La lista de filamentos gana altura. Al editar una bobina, la ubicación sigue cambiándose desde su ficha.

La ficha de bobina muestra cuatro acciones en una fila: ubicación, cantidad aproximada con franja del color correspondiente, edición y retirada. Los datos de ubicación, formato y cantidad dejan de repetirse encima. El editor de filamentos muestra los acabados como botones con muestras de espiral; las bobinas de ejemplo y los iconos del catálogo aplican las capas de los SVG de acabados. Los acabados y la translucidez se comparten por marca, material y variante. La migración de persistencia remota `202612090002_filament_finishes.sql` quedó aplicada el 9/12/2026.

El editor de filamentos sigue este orden: marca/material, variante y botón de muestra, nombres en español e inglés, previsualización, sólido/gradiente, colores, transparencia, acabados y guardar/eliminar. El acabado es de selección única; la translucidez es independiente. Mármol y Sparkle permiten elegir el color de sus vetas y destellos, negro y plateado por defecto. El color elegido también se comparte por marca, material y variante.

Los campos obligatorios del editor muestran un asterisco rojo; los opcionales no llevan texto adicional. Los nombres visibles de los acabados `sparkle`, `silk` y `glow` son Sparkle, Silk y Glow. Galaxy conserva sus motas; Sparkle tiene menos destellos y más grandes; Mármol utiliza vetas. CF, GF y Madera emplean patrones diferentes, con fibras de carbono gris oscuro y fibras de vidrio gris claro. La integración remota de estos cambios y de NFC, pedidos y compra se documenta en `docs/MIGRACIONES_PENDIENTES.md`.

Estado de entregas, desarrollo y validación: consultar [ESTADO_ACTUAL.md](ESTADO_ACTUAL.md). Este documento conserva las decisiones de negocio; las referencias a entregas anteriores en requisitos REL son decisiones históricas, no la versión instalada actual.

Última actualización: 17 de diciembre de 2026.

Este documento recoge las decisiones del usuario y los requisitos del documento inicial que siguen vigentes. Las aclaraciones posteriores prevalecen sobre el texto inicial. Se actualizará conforme se acuerden nuevos requisitos; las cuestiones pendientes no son decisiones cerradas.

## 1. Objetivo y alcance

- **OBJ-01.** La aplicación se llama **Spoolio**.
- **OBJ-02.** Gestiona un inventario compartido de unidades de filamento para un pequeño grupo dedicado a impresión 3D.
- **OBJ-03.** La prioridad actual es una **app Android**, en español, distribuida como APK de uso personal. No se publicará inicialmente en una tienda.
- **OBJ-04.** Habrá una base de datos alojada provisionalmente en **Supabase**, con PostgreSQL y Supabase Auth. Preparar la arquitectura para una futura migración a un Intel NUC con Docker, sin implementar ese despliegue ahora.
- **OBJ-05.** La primera versión tendrá una interfaz sencilla y funcional. El diseño visual y UX se perfeccionarán con el usuario.
- **OBJ-06.** El documento original incluía una web adaptable; posteriormente el usuario acotó el trabajo actual a la app. Una web independiente no es un entregable de esta fase. Una vista de desarrollo en navegador puede servir para validar la interfaz, pero no sustituye las pruebas Android/NFC.

## 2. Personas, cuentas y ubicaciones

- **ACC-01.** Usuarios iniciales: el usuario promotor, Juan y Óscar. El promotor usa el nombre visible Guillermo.
- **ACC-07.** Configuración permite cambiar contraseña indicando la actual y dos veces la nueva. Validar coincidencia, mínimo 8 caracteres y contraseña distinta; el servidor verifica la actual. Aviso flotante de éxito y campos vacíos al guardar. Solo cuentas reales.
- **ACC-02.** Inicio de sesión individual mediante correo y contraseña.
- **ACC-06.** Conservar la sesión en el dispositivo y renovar sus credenciales automáticamente; cerrar sesión desde Configuración. No guardar la contraseña. El usuario confirmó las cuentas reales de Juan y Óscar el 19/11/2026; example.com solo se conserva como marcador en ejemplos/pruebas.
- **ACC-03.** Todos los miembros autorizados pueden crear, modificar y retirar bobinas, y gestionar perfiles del catálogo.
- **ACC-04.** Registrarse no concede automáticamente acceso al inventario compartido. Mantener autorización de miembros y políticas RLS, sin añadir complejidad innecesaria al uso privado.
- **ACC-05.** Nunca incluir claves privilegiadas de Supabase en la app. Un UID NFC identifica una bobina, no autentica a una persona.
- **UBI-01.** Las bobinas **no tienen propietario ni responsable** en el modelo de la aplicación: tienen una **ubicación actual**.
- **UBI-02.** Ubicaciones iniciales: con el usuario promotor, con Juan, con Óscar y en Fablab.
- **UBI-03.** Fablab es una ubicación compartida, no una cuenta que deba iniciar sesión.
- **UBI-04.** Las ubicaciones correspondientes a personas se vinculan a sus cuentas para poder mostrar «Mis bobinas» y ofrecerlas en el selector de ubicación.
- **UBI-05.** El usuario que registra un movimiento es un dato distinto de la ubicación de origen o destino.

## 3. Navegación

| ID | Sección | Comportamiento acordado |
| --- | --- | --- |
| NAV-01 | Mis bobinas | Solo unidades activas que están con el usuario conectado. No implica propiedad. |
| NAV-02 | Inventario | Todas las unidades activas, mostrando dónde están. Permite consultar las de otras personas y Fablab mediante filtros. |
| NAV-03 | Escanear | Leer NFC y abrir las acciones correspondientes a una etiqueta conocida o desconocida. |
| NAV-04 | Catálogo | Consultar, añadir y modificar perfiles de filamento, tengan o no unidades en inventario. Mostrar si la muestra está hecha. |
| NAV-05 | Configuración | Acceso mediante engranaje desde Mis bobinas, Inventario, Catálogo y Pedidos; no desde Escanear. Volver retorna a la pestaña de origen. |
| NAV-10 | Pedidos | Quinta pestaña, con icono de paquete, calculadora de producción, pedidos en curso e historial. |

- **NAV-06.** El botón octogonal inicia directamente la lectura NFC y muestra la animación decorativa Benchy y el estado de lectura por separado. Durante una lectura activa no muestra botones. Si falla (NFC apagado, error o tiempo agotado), muestra «Volver a intentar»; al reintentar se oculta mientras lee. Salir cancela la lectura automáticamente. En navegador se indica la indisponibilidad de NFC; el Benchy sigue animándose como decoración. Escanear no ofrece alta manual: esta se inicia mediante un botón de bobina neutra con + a la derecha del título de Mis bobinas e Inventario, igual que el alta de filamentos del catálogo. Se mantiene el alta desde un perfil de catálogo y desde una etiqueta desconocida.
- **NAV-07.** Buscar y filtrar inventario por marca, material, color y ubicación. Las unidades retiradas quedan fuera de las vistas activas.
- **NAV-08.** Navegación fija inferior en este orden: Mis bobinas, Inventario, Escanear, Catálogo, Pedidos. Escanear es el botón central más grande, con forma de octógono de esquinas redondeadas e icono NFC minimalista sin texto visible. Los cuatro botones laterales son cuadrados; los adyacentes se ajustan al contorno del octógono.
- **NAV-09.** La barra inferior ocupa todo el ancho de la pantalla, sin marco ni contenedor exterior redondeado y sin márgenes laterales. Mantener el área segura inferior del dispositivo.
- **UI-01.** Modo oscuro predeterminado. Configuración incluye un botón a la derecha del título, en la misma posición y tamaño que las altas de bobinas y filamentos. Sin texto visible: SVG minimalista de sol en modo oscuro (cambia a claro) y luna en modo claro (cambia a oscuro), con nombre accesible. Sustituye al panel Apariencia y conserva la preferencia en el dispositivo.

- **UI-02.** Base visual neutra (negros, grises y blancos). Acentos por sección: Mis bobinas azul, Inventario verde, Catálogo naranja y Pedidos rojo. Configuración usa texto y superficies neutros: claro sobre oscuro y oscuro sobre claro. Los colores reales de los filamentos se conservan. El botón Escanear es claro en modo oscuro y oscuro en modo claro, independiente del acento de sección.

- **UI-03.** Interfaz minimalista: eliminar lemas y subtítulos decorativos. Geometría más cuadrada, con radios pequeños en tarjetas, campos y botones. Mantener los círculos que representan filamento y el octógono de escaneo. Usar la paleta de referencia del usuario para azul, verde, naranja y rojo, con variantes legibles por tema. Catálogo usa el naranja de la referencia (#FF9800 como base), sustituyendo el amarillo anterior.

- **UI-04.** Cambiar perfil solo en Configuración. Solo en Inventario y Mis bobinas, el orden es título, contadores y buscador; los contadores se sitúan debajo del título y reducen su altura aproximadamente un 10 %. Son exactamente dos columnas: primero las unidades activas con el usuario conectado y después el total de unidades activas del inventario, independientemente de la sección o filtros.

- **UI-05.** Catálogo no muestra los contadores. El botón octogonal combina bobina SVG neutra y símbolo NFC con fondo transparente, superpuesto en su esquina inferior izquierda, y centraliza escaneo y alta manual. La pantalla de escaneo usa el lector nativo en Android e indica su indisponibilidad en navegador; nunca simular una lectura en la app.

- **UI-16.** Los avisos de éxito (incluido guardar bobinas y filamentos) se muestran como notificación flotante, sin desplazar la interfaz, con cierre automático a los 5 segundos y botón × a la derecha. Cada nuevo aviso reinicia el tiempo, aunque repita el texto. Mantener errores visibles y la excepción de ubicación sin aviso (HIS-05).

- **UI-15.** Variante actual: Escanear muestra un Benchy en perspectiva de tres cuartos, con volúmenes blancos y grises y sin contorno, inspirado en la referencia visual aportada (estilo Sin contorno), en SVG ligero, con balanceo y ondas en bucle. Sustituye al símbolo de lectura y a la estantería para reducir elementos dibujados. La flotación combina elevación y balanceo leves con ciclos diferentes; con NFC apagado o no disponible en Android, el barco aparece inclinado y quieto sobre un banco de arena. Consulta del estado al entrar y al volver a la app. Control temporal eliminado de la entrega 0.2.0; el estado depende únicamente del NFC real; respetar movimiento reducido. La versión con estantería queda guardada en Git (315176e).

- **CFG-01.** Configuración muestra estado real NFC (activado, desactivado, no compatible o error de consulta) y versión. En web indica que NFC no está disponible y muestra la versión del paquete como desarrollo; Android muestra solo la versión de la app instalada. Actualizar el estado al volver a la app y mediante botón; no iniciar lecturas al consultar.

- **UI-14.** Las tarjetas del catálogo muestran siempre la variante debajo del nombre (Basic, Matte, Silk, etc.) y añaden Translúcido cuando corresponde. Si no se ha definido variante ni translucidez, muestran «Sin variante»; no inferir una familia del material.

- **UI-14.** La pantalla de etiqueta nueva no muestra subtítulo bajo el encabezado. En el botón central de navegación, el símbolo NFC se superpone abajo a la derecha de la bobina, coherente con los demás iconos compuestos.

- **UI-13.** El formulario del catálogo ofrece botones con hélice para Sólido y Gradiente (excluyentes) y un botón independiente Translúcido (activable/desactivable con cualquiera). La selección queda resaltada y los SVG muestran cada efecto. Al guardar sólido se conserva solo el primer color; al alternar antes de guardar se mantienen los colores en el formulario. Los perfiles antiguos multicolor se presentan como gradiente y conservan su valor si no se cambia la distribución explícitamente.

- **UI-12.** Las acciones de cada tarjeta del catálogo muestran hélice neutra con lápiz para editar y bobina neutra con + para añadir unidad, sin texto visible y con nombres accesibles. Las tarjetas del catálogo mantienen la misma altura, con hélice arriba y botones alineados abajo; Muestra y su indicador quedan también anclados abajo, justo encima de la línea divisoria. El espacio sobrante queda entre el texto del perfil y este bloque inferior.

- **UI-11.** En la ficha y en el formulario de alta de bobina, añadir etiqueta NFC se representa con un circuito NFC circular SVG minimalista con dos trazos de antena, chip pequeño sin conexiones y símbolo +, con fondo transparente y nombre accesible «Añadir etiqueta NFC» en la ficha; en el alta indica leer primera, segunda u otra etiqueta según las ya registradas.

- **UI-10.** Los símbolos de los botones tienen fondo transparente, incluidos los superpuestos de lápiz, papelera y añadir. Conservar los SVG y el fondo propio del botón.

- **UI-09.** El editor de bobinas permite buscar y seleccionar perfiles por ambos idiomas, marca y material; cambiar el perfil registra la edición. El selector es una lista siempre visible con la hélice del catálogo, nombre, marca y material, con altura para tres filas y desplazamiento vertical; el buscador filtra la lista y seleccionar no la cierra. La vista previa no muestra texto opaco/translúcido. La ubicación se omite al editar y se cambia desde la ficha; se conserva en el alta. Formato mediante botón SVG neutro que muestra el formato contrario al actual (el destino al pulsarlo) y alterna carrete/refill; la vista previa conserva el formato actual. Cantidad mediante deslizador de cuatro posiciones con puntos y los niveles aproximados acordados. El deslizador y su punto activo usan la misma escala del inventario: 100 verde, 75 verde amarillento, 50 ámbar y 25 rojo.
- **UI-17.** Inventario y Mis bobinas alternan cuadrícula/lista con un único botón: cuatro cuadrados en vista cuadrícula y líneas horizontales en vista lista. El nombre accesible indica la acción contraria. Conservar la preferencia local.
- **TEC-09.** Agrupar cambios en PC/web y generar una APK solo cuando el usuario lo solicite explícitamente.

- **UI-08.** En la ficha, editar se representa con bobina neutra y lápiz; retirar con carrete vacío y papelera, sin textos visibles pero con etiquetas accesibles. Retirar conserva la confirmación. El botón de ubicación usa bobina y nombre actual, y permite elegir otra ubicación.

- **UI-07.** El botón de añadir filamento de la cabecera del catálogo muestra la hélice neutra con un símbolo + superpuesto, sin texto visible, conservando el nombre accesible «Añadir filamento». Se sitúa en la misma fila del título, alineado al margen derecho también en móvil.

- **UI-06.** El título de cada pestaña usa su color de acento. Los números y textos de los contadores usan azul para «Contigo» y verde para «Total en inventario», independientemente de la pestaña. Mantener contraste legible en ambos temas.

- **ORD-01.** Inventario y Mis bobinas incluyen un botón compacto con icono según la ordenación y desplegable de nombre A–Z/Z–A, marca, material, ubicación, menor cantidad y más recientes. Nombre es el orden predeterminado. Ubicación solo se ofrece en Inventario; en Mis bobinas se usa Nombre si estaba seleccionada Ubicación. Guardar la preferencia local. Por nombre, marca y material, mantener contiguas las unidades del mismo perfil (también montadas/refill). Por ubicación, ordenar primero ubicaciones y después agrupar perfiles dentro de cada una. Cantidad y recientes conservan el orden por grupos completos según su unidad menos llena o alta más reciente. Aplicar filtros antes de ordenar.
- **FIL-01.** Un botón de embudo abre una ventana de filtros combinables: marca, material, variante (incluida sin variante), muestra hecha/pendiente; para unidades, también con/sin etiqueta NFC y montada en carrete/refill. Inventario añade ubicación; Mis bobinas conserva la ubicación del usuario. Catálogo filtra perfiles, sin atributos de unidades. Cada campo elige un valor y todos los campos se combinan con la búsqueda. Mostrar número de filtros activos y resultados, permitir limpiar; conservar al cerrar la ventana y reiniciar al cambiar de pestaña.

- **UI-14.** La pantalla de etiqueta nueva no muestra subtítulo bajo el encabezado. En el botón central de navegación, el símbolo NFC se superpone abajo a la derecha de la bobina, coherente con los demás iconos compuestos.

- **UI-13.** Los formularios de alta/edición muestran guardar como icono SVG de disquete alineado a la derecha, con nombre accesible. La cabecera incluye flecha para volver; el selector de filamentos muestra scrollbar visible a la derecha. Quitar el acceso a crear un filamento desde añadir bobina; las altas de catálogo se realizan desde Catálogo.
- **NFC-14.** Autorizar temporalmente simulación explícita de etiqueta nueva/conocida en desarrollo web local mediante ?nfcPreview=1 para revisar el diseño; nunca en builds de producción ni con Supabase. Retirar los controles después de la revisión.

## 4. Catálogo de filamentos

- **REL-02.** La entrega 1.0 se instala como segunda app con identidad y firma independientes. Icono inspirado en la bobina SVG con pocos colores. Sustituye la exigencia de firma anterior de REL-01 para esta entrega.

- **ORD-02.** Catálogo incluye botón compacto con icono y desplegable de orden por nombre A–Z/Z–A, fabricante, material y variante. Guardar su preferencia independientemente del orden de bobinas. Aplicar búsqueda y filtros antes de ordenar; nombres según idioma seleccionado, con desempate estable.
- **PERF-01.** Cargar las tarjetas del catálogo progresivamente al acercarse a la zona visible, sin cambiar los SVG aprobados. Reutilizar cálculos de filtros, cantidades y ordenación.
- **PERF-02.** Mostrar la última copia local de los datos remotos mientras se actualiza, separada por proyecto, cuenta e inventario. Eliminarla al cerrar sesión o recibir denegación de acceso; indicar datos posiblemente desactualizados si falla la actualización. No habilitar escrituras offline.
- **PERF-03.** Sincronizar por revisiones independientes de catálogo, inventario y personas/ubicaciones. Conservar comprobación periódica y al recuperar el foco, sin volver a descargar conjuntos sin cambios. Primera consulta resuelve inventario y datos juntos. Historial solicitado al abrir una ficha, excluido de la carga inicial y la caché persistente.
- **REL-01.** Preparar versión 1.0.0 / compilación Android 5 con estas mejoras. Generar APK conectada cuando estén disponibles configuración remota, herramientas Android y firma compatible con la instalación anterior; distinguir preparación de código de APK realmente compilada/probada.

- **IDI-01.** Cada perfil tiene un nombre español (`name`) y un nombre inglés (`nameEn`). Español es el idioma de visualización predeterminado; Configuración permite elegir inglés. La preferencia se guarda por dispositivo en esta demo. La interfaz sigue en español.
- **IDI-02.** Buscar siempre en ambos nombres, además de marca, material y colores, sin depender del idioma visible y sin distinguir mayúsculas o acentos. No traducir automáticamente nombres personalizados. Si falta traducción, mostrar el nombre disponible.
- **IDI-03.** Conservar los nombres existentes al migrar. Solo los ejemplos conocidos y no renombrados reciben traducciones preparadas. Los formularios permiten mantener ambas versiones explícitamente.
- **VIS-10.** Distribución de color y translucidez son propiedades independientes y explícitas de cada perfil, no se deducen del texto del nombre, del idioma ni del material. Una futura familia podrá proponer valores predeterminados, pero el perfil conservará la configuración final. Esta etapa no añade tablas de familias ni lógica de inferencia.

### Representación visual aprobada

- **VIS-01.** Usar el SVG entregado por el usuario, conservado en `docs/referencias/bobina-minimalista-v2.svg`, y las variantes de `docs/referencias/ejemplos-bobinas-translucidas.png`. Mantener geometría, fondo transparente y laterales opacos blanco roto cálido. Los temas usan variaciones suaves de la misma tonalidad, algo más oscura en modo claro, con contornos contrastados; no cambia el color del filamento.
- **VIS-02.** Inventario y Mis bobinas ofrecen cuadrícula de **tres columnas** o lista con icono a la izquierda. Guardar la preferencia local. Las tarjetas muestran marca, material/variante y nombre. En Inventario también muestran ubicación; en Mis bobinas se omite por redundante. Ambas vistas muestran cantidad aproximada mediante barra horizontal inferior en cuadrícula y vertical en lista, verde para el nivel ≤100 %, pasando por verde amarillento y ámbar hasta rojo para <25 %. La barra no muestra texto: solo relleno de color y tramo restante gris adaptado al tema. El nivel aproximado se conserva en accesibilidad y en la ficha; no implica medición exacta. El resto se consulta al abrir la ficha.
- **VIS-03.** El campo existente `mounted` (montada en carrete) controla ambos laterales. No duplicar este estado.
- **VIS-04.** Añadir `translucent: boolean` a los perfiles, con valor predeterminado `false`. Los datos locales antiguos sin este campo se interpretan como opacos. No hay migración SQL en esta etapa sin backend; el futuro esquema debe incluir un booleano no nulo con default false.
- **VIS-05.** Los colores existentes se reutilizan en su orden: un color uniforme o degradado con paradas equidistantes. En multicolor, la cara circular y la superficie exterior tienen degradados independientes: ambos recorren todos los colores; el exterior sigue la curvatura elíptica de las vueltas y se ajusta al ancho visible con o sin carrete, en lugar de mostrar bandas rectas. Las superficies comparten borde y no se superponen. La distinción del perfil entre gradiente y multicolor simultáneo se conserva, aunque este icono representa ambos mediante degradado según el diseño aprobado.
- **VIS-06.** En translúcidos se dibuja el damero del SVG bajo rellenos de color sin solapamiento con opacidad 0,65. Es una constante visual, no editable. El recorte excluye exterior y agujero; nunca reducir la opacidad global ni la de los laterales.
- **VIS-07.** Componente React SVG inline compartido entre inventario, detalle y formularios, con IDs únicos por instancia, respaldo neutro para colores inválidos, previsualización inmediata y nombres accesibles cuando el icono no sea decorativo.
- **VIS-08.** «Filamento translúcido» se edita en el catálogo. Mostrar indicación textual en ficha, catálogo y formularios; en las tarjetas compactas se incluye en la descripción accesible sin ampliar los tres datos visibles solicitados.
- **VIS-11.** Las tarjetas del catálogo usan la muestra helicoidal aportada en `docs/referencias/helice-limpia.svg`, coloreada con los colores ordenados del perfil y damero para translúcidos. Inventario y Mis bobinas mantienen el SVG de bobina. La hélice representa el perfil, independientemente de si la muestra está hecha. La etiqueta de material del catálogo tiene aproximadamente la mitad de la altura del SVG (38 px frente a 76 px), con texto centrado y más legible.

- **VIS-09.** Añadir ejemplos locales temporales de las ocho combinaciones y colores blanco/negro, inspirados en familias Bambu Lab. Identificarlos internamente y permitir limpiarlos desde Configuración sin borrar unidades creadas por el usuario. Las combinaciones ficticias deben indicarse como tales.

- **CAT-01.** Un perfil del catálogo describe un tipo de filamento, no una unidad física.
- **CAT-02.** Campos: marca, material, variante cuando proceda, nombre comercial del color, tipo de distribución de color y lista ordenada de colores.
- **CAT-03.** Un perfil puede tener **cero, una o varias unidades** asociadas.
- **CAT-04.** Toda unidad del inventario debe estar asociada a **exactamente un perfil** del catálogo. No se admiten unidades sin perfil.
- **CAT-05.** Al registrar una unidad se selecciona un perfil existente o se crea uno nuevo. Los perfiles se reutilizan en compras posteriores.
- **CAT-06.** La marca del filamento se elige de una lista compartida. Las marcas existentes se conservan; Bambu y Bambu lab se unifican como Bambu Lab. Solo el perfil administrador de Guillermo puede añadir marcas desde Configuración. El permiso se vincula a su identificador de cuenta. Las nuevas marcas son visibles para todos y la base de datos rechaza marcas libres enviadas por clientes antiguos.
- **CAT-07.** Cada perfil tiene un indicador compartido **«Muestra hecha / No hecha»**. No se necesita registrar quién tiene la muestra ni dónde está. En las tarjetas se muestra solo un indicador no interactivo: palabra «Muestra» seguida de círculo con marca verde si está hecha, círculo con guion neutro si está pendiente. Se modifica desde el formulario de edición de filamento.
- **CAT-08.** Agotar o retirar una unidad no elimina su perfil ni cambia el indicador de muestra.
- **CAT-09.** No eliminar perfiles con unidades asociadas, incluidas las retiradas, para preservar la integridad del historial.
- **CAT-10.** El 19/11/2026 se autorizó importar las familias solicitadas de Bambu Lab y Winkle PLA HD Texture, a partir de 3dfilamentprofiles.com o fuentes oficiales autorizadas como alternativa. No inventar HEX ni otros datos; listar perfiles incompletos aparte. El usuario confirmó que los datos existentes entonces eran de prueba y autorizó su reemplazo, preservando cuentas y ubicaciones. Se entregó el SQL y el usuario confirmó la carga. No repetir ese reemplazo ni extender la autorización de borrado a datos posteriores; futuras ampliaciones incrementales. Fuentes y pendientes en supabase/catalog/README.md.

### Colores

- **COL-01.** Cada perfil tiene **uno o varios colores**, sin un límite fijo de negocio.
- **COL-02.** Cada color guarda código hexadecimal `#RRGGBB`, orden y nombre opcional heredado. El editor no solicita nombres de componentes: solo códigos hexadecimales. Sólido permite un código; gradiente permite añadir varios. Subir y eliminar colores se representan mediante iconos SVG transparentes. La flecha de subir solo aparece en gradiente.
- **COL-03.** El nombre comercial del color del perfil es independiente del nombre opcional de cada componente.
- **COL-04.** Tipos de distribución: **unicolor**, **gradiente** y **multicolor simultáneo**.
- **COL-05.** Guardar el orden para representar en el futuro un color sólido, un degradado o segmentos. La representación es orientativa, no una predicción exacta del resultado impreso.
- **COL-06.** Los colores se modelan como registros asociados al perfil; no guardar solo un hexadecimal en el perfil.

## 5. Unidades del inventario

- **BOB-01.** Cada «bobina» representa una unidad o carga de filamento con ID interno propio, independiente de sus etiquetas NFC.
- **BOB-02.** Datos necesarios: perfil de catálogo, ubicación actual, si está montada en un carrete o es un refill sin montar y cantidad aproximada restante.
- **BOB-03.** No se necesita registrar peso.
- **BOB-04.** El usuario propuso los niveles `≤100 %`, `<75 %`, `<50 %` y `<25 %`. La presentación y los límites exactos están pendientes de cerrar; no sustituirlos silenciosamente por porcentajes exactos.
- **BOB-05.** Una carga nueva es una unidad nueva, incluso si reutiliza el mismo carrete. No sobrescribir el historial de la anterior.
- **BOB-06.** Cuando se agota una unidad, se elimina de las vistas activas mediante **borrado lógico**. «Agotada» no es un estado visible del inventario activo.
- **BOB-07.** Conservar fecha de retirada, usuario que la realizó y motivo, además de los datos y movimientos anteriores.
- **BOB-08.** Distinguir el agotamiento de otras retiradas manuales. Los controles concretos de la interfaz están pendientes.

- **BOB-09.** Desde Configuración → Unidades retiradas → ficha, permitir recuperar una bobina retirada por error. Mantener ID, perfil, ubicación, formato, cantidad, NFC e historial; limpiar los datos de retirada actuales y registrar la recuperación con fecha y actor. Se puede corregir ubicación/cantidad después. No confundir recuperación con una nueva carga (BOB-05).
- **BOB-10.** Permitir eliminar definitivamente una unidad retirada, con confirmación explícita que indique que se borran unidad, historial y asociaciones NFC. Las etiquetas quedan disponibles; se conserva el catálogo y su muestra. No permitir eliminar unidades activas. Esta decisión sustituye la conservación obligatoria de BOB-07/HIS-08/NFC-11 solo cuando se confirma esta eliminación. Comprobar versión y permisos de forma transaccional.
- **BOB-11.** Mostrar bajo el ID de la unidad el icono de muestra reutilizado del editor de filamentos y su estado hecho/pendiente. Solo lectura; se consulta el perfil asociado, sin duplicar el dato en la bobina.

## 6. Identificación NFC

- **NFC-01.** Leer únicamente el UID de las etiquetas originales Bambu Lab. No descifrar su memoria ni escribir en ellas.
- **NFC-02.** Usar acceso NFC nativo de Android, no Web NFC para estas etiquetas.
- **NFC-03.** El usuario comprobó con NXP TagInfo en un Pixel 9 Pro XL que una misma unidad tiene dos etiquetas MIFARE Classic con UID distintos: `9E:47:5A:93` y `CE:3B:61:93` son un ejemplo aportado, no datos de demostración que deban insertarse automáticamente.
- **NFC-04.** Una unidad puede tener cero, uno, dos o más identificadores. Cada UID normalizado solo puede estar asociado a una unidad del inventario compartido.
- **NFC-05.** Normalizar UID de forma consistente, por ejemplo mayúsculas sin separadores: `9E475A93`. No asumir que todos tienen la misma longitud.
- **NFC-06.** El alta debe guiar el escaneo de ambas etiquetas. Permitir completarla si una o ambas están estropeadas o no disponibles, y añadir etiquetas después.
- **NFC-07.** El detalle de cómo distinguir «estropeada», «ausente» y «pendiente» aún está por decidir.
- **NFC-08.** Etiqueta conocida de unidad activa: abrir su ficha y permitir consultar, editar o cambiar ubicación. Escanear por sí solo no cambia nada.
- **NFC-09.** Etiqueta desconocida: mostrar dos acciones grandes con iconos, leer la otra etiqueta o añadir bobina directamente con la primera. Si la segunda es distinta y desconocida, abrir el alta con ambos UID; rechazar repetir la misma. Si una etiqueta es conocida, navegar a Inventario y abrir su ficha sin asociar automáticamente otra etiqueta. Sustituye el selector de asociación de esta pantalla; se mantiene añadir etiquetas desde la ficha existente.
- **NFC-10.** Impedir asociar una etiqueta ya vinculada a otra unidad y mostrar un mensaje comprensible.
- **NFC-11.** Conservar las etiquetas de unidades retiradas; al escanearlas, informar de que esa unidad fue retirada, sin tratarla como desconocida.
- **NFC-12.** Prever futuras etiquetas propias, posiblemente NTAG213, y la separación entre carrete reutilizable y carga. El sistema de vinculación y reutilización de esas etiquetas se diseñará cuando se incorpore esa función.
- **NFC-13.** Cualquier simulación de escaneo debe estar claramente identificada como simulación y nunca presentarse como lectura real.

## 7. Movimientos, historial y consistencia

- **HIS-01.** Mostrar la ubicación actual en ficha e inventario. Guardar aparte los cambios históricos.
- **HIS-02.** Cada transferencia registra unidad, ubicación de origen, ubicación de destino, fecha del servidor y usuario que realizó la acción.
- **HIS-03.** Actualizar ubicación y crear el evento en una única transacción.
- **HIS-04.** Gestionar modificaciones simultáneas para evitar cambios perdidos e historiales incoherentes.
- **HIS-05.** El botón de ubicación muestra una bobina con el nombre de la ubicación actual y, con pulsación corta, abre un desplegable de botones para todas las personas y Fablab, sin buscador ni confirmación adicional. Elegir un botón guarda automáticamente, sin aviso de guardado correcto; los errores sí se muestran. Mantener pulsado 600 ms mueve directamente a la ubicación del usuario conectado, sin abrir el desplegable al soltar. Desplazar el dedo o cancelar el gesto anula la pulsación larga. Se registra el traslado; seleccionar la ubicación actual no genera movimiento. Sustituye al botón «La tengo yo».
- **HIS-06.** Permitir cambios manuales de ubicación desde la ficha.
- **HIS-07.** Registrar alta y retirada. La retirada y su evento se guardan de manera atómica.
- **HIS-08.** Conservar el historial después de retirar la unidad. La pantalla de consulta de historial y las estadísticas pueden incorporarse más adelante.
- **HIS-09.** No mostrar una operación como guardada si falla la conexión. No se necesitan escrituras sin conexión en esta versión.

## 8. Modelo de datos de referencia

Modelo conceptual del inventario. La referencia técnica completa y vigente está en [BASE_DE_DATOS.md](BASE_DE_DATOS.md), y la aplicación real de cada cambio en [MIGRACIONES_PENDIENTES.md](MIGRACIONES_PENDIENTES.md). Las cuentas se almacenan en Supabase Auth y su pertenencia/nombre visible en sp_members; el diagrama conceptual no implica una tabla separada de perfiles de usuario.

| Entidad | Función |
| --- | --- |
| Inventarios | Grupo de datos compartido. Se usará un inventario inicialmente. |
| Perfiles de usuario | Datos visibles vinculados a Supabase Auth; no guarda contraseñas. |
| Miembros | Acceso autorizado de cada usuario al inventario. |
| Ubicaciones | Personas o lugares donde puede estar una unidad; las personales se vinculan a cuentas. |
| Filamentos | Perfiles del catálogo y estado de muestra hecha. |
| Colores de filamento | Uno o más componentes con hexadecimal y orden por perfil. |
| Bobinas | Unidades físicas con perfil obligatorio, ubicación, formato, cantidad y datos de retirada. |
| Identificadores NFC | UID normalizados vinculados a unidades. |
| Eventos de bobina | Alta, transferencias y retirada, con actor y fecha del servidor. Se puede ampliar a auditoría de ediciones. |

```mermaid
erDiagram
    INVENTARIOS ||--o{ MIEMBROS : autoriza
    PERFILES_USUARIO ||--o{ MIEMBROS : participa
    INVENTARIOS ||--o{ UBICACIONES : contiene
    PERFILES_USUARIO o|--o{ UBICACIONES : vincula
    INVENTARIOS ||--o{ FILAMENTOS : organiza
    FILAMENTOS ||--|{ COLORES_FILAMENTO : define
    FILAMENTOS ||--o{ BOBINAS : describe
    UBICACIONES ||--o{ BOBINAS : situa
    BOBINAS ||--o{ IDENTIFICADORES_NFC : identifica
    BOBINAS ||--o{ EVENTOS_BOBINA : registra
    PERFILES_USUARIO ||--o{ EVENTOS_BOBINA : realiza
    UBICACIONES o|--o{ EVENTOS_BOBINA : origen
    UBICACIONES o|--o{ EVENTOS_BOBINA : destino
```

Las relaciones entre entidades deben pertenecer al mismo inventario. Aplicar esta regla en la base de datos, no solo en la interfaz.

## 9. Tecnología, entregables y validación

- **DOC-01.** Mantener documentación actual por áreas en el repositorio, accesible desde `docs/README.md`: estado, base de datos, migraciones desplegadas, arquitectura, catálogo/inventario, pedidos/compras, Android/NFC, operación y preparación de equipos. Actualizarla junto a cada cambio para permitir continuidad entre equipos y agentes sin depender del chat.
- **DOC-02.** Separar implementación, despliegue confirmado, validación y propuestas. Registrar aplicación de migraciones con fecha/evidencia; no inferirla de un commit, prueba local o pregunta del usuario. Mantener documentos vigentes coherentes y conservar las notas sustituidas como histórico. Incluir código y documentación en el mismo commit al compartir una tarea.


- **REL-03.** Publicar 1.0.0 en main con etiqueta v1.0.0. Reservar main para versiones finales y develop para integración y pruebas; crear ramas por funcionalidad o corrección, compartidas entre equipos. Procedimiento en docs/VERSIONES.md.


- **TEC-01.** React, TypeScript y Vite con Capacitor 8 para Android. Complemento local SpoolioNfc limitado a UID mediante Reader Mode de Android, sin leer memoria ni escribir.
- **TEC-02.** Mantener migraciones SQL versionadas, políticas RLS y funciones transaccionales necesarias.
- **TEC-03.** Proporcionar variables de entorno de ejemplo sin secretos e instrucciones de configuración, ejecución y compilación Android.
- **TEC-04.** Separar datos ficticios de demostración de datos reales.
- **TEC-05.** Incluir pruebas significativas de permisos, asociación de etiquetas y transferencias.
- **TEC-06.** Documentar la exportación de datos para facilitar copias y futura migración.
- **TEC-07.** El Pixel está disponible, pero no puede conectarse por USB al ordenador actual. Las pruebas físicas podrán realizarse desde el ordenador de casa. No se ha confirmado la instalación de Android Studio ni la posibilidad de instalar herramientas aquí.
- **TEC-08.** Proyecto Supabase comunicado el 19/11/2026; URL/clave pública configuradas localmente y esquema inicial confirmado por el usuario; pendiente validación de operaciones autenticadas.
- **TEC-ENV-01.** Mantener reproducible la preparación entre equipos: dependencias y versiones en `package.json` y `package-lock.json`, requisitos externos e instrucciones tras cada pull en README, y obligación de mantenerlos al día en AGENTS.md. Identificador local antes denominado TEC-09, renombrado al integrar el repositorio para evitar colisión con el requisito de generación de APK.

## 10. Recorrido de implementación propuesto

1. Crear documentación, carpeta de proyecto y workspace de VS Code.
2. Preparar modelo de datos, acceso y catálogo.
3. Completar el recorrido manual: iniciar sesión → crear perfil → añadir unidad → verla desde otra cuenta → cambiar ubicación → retirarla manteniendo historial.
4. Incorporar el recorrido NFC: escanear → registrar o asociar ambas etiquetas → consultar → mover explícitamente.
5. Validar entre cuentas y en el Pixel; ajustar UX con el usuario.

El recorrido local está implementado. El 19/11/2026 el usuario autoriza conectar Supabase gratuito, con monitor externo de solo lectura.

### Etapa local autorizada

- **DEMO-01.** Construir el recorrido manual antes de conectar una base de datos externa. Supabase no requiere el NUC. Aplazamiento inicial sustituido por autorización del 19/11/2026 para el plan gratuito alojado.
- **DEMO-02.** Usar almacenamiento local separado, identificado como demostración, para probar el flujo. No es sincronización compartida ni soporte offline de producción.
- **DEMO-03.** Sustituir provisionalmente el inicio de sesión real por selección explícita de perfil demo. No solicitar ni almacenar contraseñas ficticias. Correo y contraseña siguen siendo el requisito para la versión conectada.
- **DEMO-04.** La implementación local usa provisionalmente los cuatro niveles propuestos por el usuario. Su redacción definitiva sigue pendiente.
- **DEMO-05.** La demo registra fechas del dispositivo. La versión conectada debe usar fechas del servidor y validación transaccional de permisos.
- **DEMO-06.** Se incluye consulta básica de unidades retiradas para verificar que el historial se conserva; no se implementan estadísticas.

## 10.1 Pedidos, costes y lista de compra — primera versión

- **NFC-15.** Mis bobinas e Inventario muestran un icono discreto de NFC con X roja solo en unidades sin ninguna etiqueta asociada. Filtro todas/con NFC/sin NFC, compatible con búsqueda, filtros y vistas lista/cuadrícula.
- **PED-01.** Registro compartido por inventario de pedidos: descripción, cliente/destinatario, cantidad, precio por pieza, total calculado como cantidad × precio por pieza, notas y estado. No pedir fecha prevista ni coste de producción en el formulario. Los estados existentes siguen siendo compatibles; Entregado se muestra como Completado en verde, los estados en curso en amarillo y Cancelado en rojo. Conservar completados/cancelados en Historial; permitir edición sin borrado destructivo.
- **PED-03.** Mostrar arriba de Pedidos el total pendiente de cobro: suma de cantidad × precio por pieza de todos los pedidos en curso, excluyendo Completado (Entregado) y Cancelado. Independiente de búsqueda y vista; no añadir marca de cobrado ni pagos parciales. Completado basta para excluirlo del pendiente, según decisión del usuario del 17/12/2026.
- **PED-02.** Calculadora de costes del lote: gramos × €/kg ÷ 1000; horas × vatios ÷ 1000 × €/kWh; horas × tarifa de máquina; horas manuales × tarifa manual; extras. Mostrar desglose, total y coste por pieza. Tarifas aportadas por el usuario, sin valores de mercado ni impuestos/márgenes añadidos. Trasladar cantidad y coste redondeado a céntimos al crear pedido; el precio de venta se introduce aparte. Esta primera versión guarda el coste total, no las entradas de la calculadora.
- **COM-01.** Carrito junto al alta de filamento en Catálogo abre la lista de compra compartida. Todos los miembros del mismo inventario ven y modifican los mismos pendientes. Se añaden desde las tarjetas de filamento; el carrito de la tarjeta se vuelve naranja y la cantidad adopta el color del texto del tema. La lista muestra también cuántas bobinas activas hay de cada filamento y permite cambiar cantidad, quitar y actualizar. El nombre se conserva como copia aunque el perfil cambie o se elimine. No se crean bobinas automáticamente. La interfaz de notas, artículos libres y comprados queda para una fase posterior.
- **COM-02.** Al retirar por agotamiento la última bobina activa de un filamento, advertir que no quedan existencias y ofrecer dos acciones con iconos: añadir una unidad a la lista de la compra y retirar, o retirar sin añadir. Si quedan otras bobinas o el motivo no es agotamiento, conservar la confirmación normal.
- **UI-10.** En Android, mantener la actividad principal en orientación vertical.
- **DAT-01.** Guardar pedidos/compras con control de versión, fecha y actor del servidor, RLS de miembros y registro transaccional de cambios. Sin escrituras offline ni datos remotos en almacenamiento persistente del navegador. La demo conserva los registros en una clave local separada. Migración aditiva; no repetir bootstrap ni reemplazar catálogo. Publicar una migración no equivale a aplicarla al Supabase real.

## 11. Futuro y fuera de alcance actual

- Dispositivo ESP32 para registrar bobinas.
- Migración y despliegue en NUC con Docker.
- Automatización de compras y conexión con tiendas (la lista manual COM-01 ya está autorizada).
- Representación visual más elaborada de colores y muestras.
- Carretes reutilizables identificados con etiquetas propias.
- Estadísticas y pantalla específica de historial.
- Integración con impresoras, consumo automático, reservas y tienda.

## 12. Cuestiones pendientes

- Confirmar los niveles y presentación de cantidad aproximada.
- Decidir cómo registrar incidencias o ausencia de etiquetas.
- Confirmar si se necesita un campo de notas por unidad; no se ha acordado después de simplificar la ficha.
- Definir el alta inicial y gestión de miembros autorizados.
- Validar operaciones autenticadas en Supabase; preparar herramientas Android y firma en el equipo de casa.
- Elegir dependencias tras verificar su compatibilidad.
- Completar los 17 perfiles pendientes del catálogo (el SQL inicial ya está cargado según el usuario); mantenimiento posterior mediante cargas incrementales.
- Propuesta pendiente: eliminar automáticamente las bobinas a los 30 días de su retirada. No activar ni programar sin cerrar esta decisión.
- La selección de varios valores dentro de un mismo campo de filtro no forma parte del alcance confirmado; los distintos campos sí se combinan (FIL-01).

## 13. Registro de cambios

2026-12-17: Confirmado botón único de vista con cuatro cuadrados en cuadrícula y líneas en lista (UI-17). Autorizadas generación de APK y publicación Git de la entrega 1.2.0 / versionCode 9.


2026-12-17: Confirmados filtros combinables, ventana única y botón de orden con iconos (FIL-01, ORD-01/02). Ubicación pasa a tener prioridad sobre la agrupación global por perfil; se agrupa dentro de cada ubicación. Sustituye el aplazamiento anterior de filtros.

2026-12-17: Confirmada documentación mantenida por áreas y continuidad entre equipos/agentes (DOC-01/02). Índice, estado vigente, mapa técnico de base de datos y arquitectura; registro remoto separado y notas antiguas archivadas.

2026-12-17: Confirmadas recuperación y eliminación definitiva de unidades retiradas (BOB-09/10), muestra de solo lectura bajo ID (BOB-11) y total pendiente arriba en Pedidos sin estado de cobro adicional (PED-03). Borrado automático a 30 días solo propuesto; filtros avanzados aplazados para diseño conjunto.

2026-12-04: Editor de filamento con botón de muestra e icono, papelera a la izquierda de guardar y aviso cuando el perfil conserva bobinas asociadas.

2026-12-04: Autorizados indicador/filtro sin NFC, Configuración en cabeceras, pestaña Pedidos con calculadora e historial y lista de compra desde Catálogo (NFC-15, NAV-05/08/10, PED-01/02, COM-01, DAT-01).

2026-12-04: Eliminado subtítulo de etiqueta nueva y alineado símbolo NFC inferior derecho (UI-14). Indicador de bobinas sin NFC todavía pendiente de elegir.

2026-12-04: Simplificados formularios y pantalla de etiqueta desconocida; autorizada simulación temporal web para revisión (UI-13, NFC-09, NFC-14).

2026-12-04: Acordado flujo de versiones main/develop y ramas por tarea; publicación 1.0.0 con etiqueta v1.0.0 (REL-03).

| Fecha | Cambio |
| --- | --- |
| 2026-11-19 | Autorizadas ordenación del catálogo y mejoras de carga/caché/sincronización (ORD-02, PERF-01/03); preparación de APK 1.0 (REL-01). |
| 2026-11-19 | Catálogo oficial preparado (270 perfiles / 292 colores, 17 pendientes), reemplazo de datos de prueba autorizado; carga remota confirmada por el usuario. Cambio de contraseña y tema SVG en Configuración. Guardar/subir Git para continuar en casa; nueva APK solo bajo petición posterior. |
| 2026-11-19 | Autorizados Supabase gratuito, cuentas reales e inventario compartido; monitor de solo lectura en otro mini PC, sin garantía de evitar pausas. |
| 2026-11-18 | Avisos de éxito flotantes con cierre automático a los 5 segundos y × manual. Cambio web pendiente de APK. |
| 2026-11-17 | Próxima APK: Escanear sin botón de cancelar; reintento solo tras fallo de lectura. Cambio web posterior a 0.2.1. |
| 2026-11-17 | Autorizada APK 0.2.1 (código 4) con selector de ubicación táctil corregido, pulsación larga y guardado sin aviso. |
| 2026-11-17 | Corregida apertura táctil del selector de ubicación y eliminado su aviso de guardado correcto. |
| 2026-11-17 | Ubicación en ficha: pulsación corta despliega botones con guardado inmediato; larga mueve al usuario conectado. Cambio web posterior a APK 0.2.0. |
| 2026-11-17 | Autorizada APK 0.2.0 (código 3), sin controles temporales, con documentación de continuidad desde casa. |
| 2026-11-17 | Benchy con volumen y perspectiva según referencia del usuario, en blancos y grises sin contorno. |
| 2026-11-17 | Versión de estantería guardada en 315176e; nueva variante ligera de escaneo con Benchy animado. |
| 2026-11-17 | Estantería decorativa adaptable con bobinas aleatorias del catálogo en el espacio libre de Escanear. |
| 2026-11-17 | Configuración incorpora estado NFC y versión de app; integración nativa pendiente de próxima APK autorizada. |
| 2026-11-17 | El alta de bobinas reutiliza el botón SVG de circuito NFC con + para registrar etiquetas. |
| 2026-11-17 | Alta manual trasladada de Escanear a las cabeceras de Mis bobinas e Inventario, con bobina neutra y +. |
| 2026-11-17 | Alta del catálogo a la derecha del título y bloque Muestra anclado al pie de las tarjetas junto a las acciones. |
| 2026-11-17 | Añadir unidad desde catálogo usa bobina neutra con +; editar perfil conserva la hélice con lápiz. |
| 2026-11-17 | Flecha de colores solo en gradiente; etiqueta Muestra delante del indicador y línea de variante en todas las tarjetas del catálogo. |
| 2026-11-17 | Códigos de color sin nombres de componentes; uno en sólido, varios en gradiente; acciones de subir y eliminar mediante SVG. |
| 2026-11-17 | Botones SVG para sólido/gradiente y translucidez independiente en el editor del catálogo. |
| 2026-11-17 | Tarjetas del catálogo de altura uniforme, hélices y botones alineados y espacio flexible antes de la división de acciones. |
| 2026-11-17 | Acciones del catálogo con hélice y lápiz/+; muestra como indicador visual que se cambia desde el editor. |
| 2026-11-17 | Escaneo directo desde el botón central, símbolo NFC con ondas animadas durante lectura y alta manual debajo; cancelación al salir o abrir el formulario. |
| 2026-11-17 | Añadir etiqueta NFC mediante icono SVG de circuito circular con antena, chip y símbolo +. |
| 2026-11-17 | Símbolos de botones con fondo transparente, sin recuadros detrás de las superposiciones. |
| 2026-11-17 | Selector de filamentos del editor como lista visual de tres filas con hélice, desplazamiento y búsqueda. |
| 2026-11-17 | El botón de formato muestra el destino contrario al actual y el deslizador comparte la escala de colores del inventario. |
| 2026-11-17 | Editor visual con búsqueda de catálogo, formato SVG y deslizador de cantidad. Se pausa la generación de APK hasta nueva petición explícita. |
| 2026-11-17 | El usuario confirma que NFC funciona en el Pixel. Acciones de ficha con SVG y selector de ubicación en lugar de «La tengo yo». |
| 2026-11-17 | Se autoriza una APK Android para probar alta y consulta por NFC en Pixel sin USB. Persistencia local, dos etiquetas opcionales, vinculación a unidades existentes y protección de UID duplicados, incluidas retiradas. |
| 2026-11-17 | Botón de alta del catálogo con hélice y símbolo + en lugar de texto. |
| 2026-11-17 | El catálogo usa el SVG helicoidal aportado, con colores y translucidez del perfil. |
| 2026-11-16 | Se acuerda documentar y mantener las dependencias y la preparación de cada equipo después de un pull (TEC-ENV-01). |
| 2026-11-16 | SVG aprobado para bobinas y refills, translucidez, vistas cuadrícula/lista y lote visual temporal con limpieza segura. |
| 2026-11-16 | Se eliminan lemas y subtítulos decorativos, se reducen radios y se ajustan acentos a la referencia visual. |
| 2026-11-16 | Base neutra, acentos distintos por sección y botón de escaneo con contraste inverso al tema. |
| 2026-11-16 | Navegación inferior con escáner octogonal central y botones laterales; tema oscuro predeterminado y selector claro/oscuro persistente en Configuración. |
| 2026-11-16 | Documento inicial que consolida la conversación: prioridad Android, cinco secciones, ubicación sin propiedad, catálogo obligatorio por unidad, colores múltiples ordenados, muestras compartidas y retirada con historial. |
| 2026-11-16 | Se aplaza la base de datos y se implementa el recorrido manual como demostración local con perfiles de prueba, persistencia en navegador y sin lectura NFC ni autenticación real. |

Al incorporar decisiones nuevas, actualizar la sección afectada, conservar los identificadores y añadir una entrada aquí. Marcar explícitamente los requisitos sustituidos cuando sea necesario para evitar contradicciones.
