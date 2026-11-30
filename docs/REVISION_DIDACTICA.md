# Guía de estudio multipágina

## Revisión del 30 de noviembre de 2026

El proyecto de Training Consulting funciona con el VirtualHost de WAMP ya existente. La portada presenta el objetivo del módulo, una web de ejemplo y un índice organizado por tareas. Las nueve secciones tienen documentos HTML independientes en la raíz. El navegador puede recargar una lección, volver con Atrás o abrir una definición por su dirección. En el móvil, «Elegir otro tema» despliega el índice.

El taller de bicicletas tiene dos páginas y una hoja de estilos. La carpeta de ejemplo se puede visitar en la guía. El ZIP descargable contiene los tres archivos listos para extraer y usar sin conexión. Las cinco actividades explican los pasos y la observación que permite comprobar cada resultado. Las cuatro casillas recuerdan el avance durante la sesión de esa pestaña.

Los generadores de sitemap, robots y etiquetas cargan sus propios scripts. Las piezas comunes están en `js/script.js`. El tablón se conecta únicamente al abrir su página. La analítica opcional se carga tras aceptar en el origen público. La portada y las lecciones usan enlaces nativos, recursos de estilo locales y una política de seguridad de contenido que restringe la ejecución de scripts. La carpeta de preparación `dist/` está protegida del acceso a través del VirtualHost.

## Pruebas de esta revisión

- Edge en WAMP. Enlaces directos, Atrás, navegación de lectura con JavaScript desactivado, filtro de glosario y retorno al término enlazado. Formularios de mapa, rastreo y etiquetas, eliminación de entradas, descarga XML, dirección canónica y caracteres especiales. Las casillas conservaron su estado durante la navegación.
- Tablón. Lectura y actualización con el PHP y la base de datos reales del aula. Envío, lectura posterior y fallo de red comprobados con datos de respuesta de prueba para conservar el contenido del aula. El aviso de Supabase se comprobó con el origen público simulado. La conexión remota sigue pendiente.
- Legibilidad. En trece páginas y dos preferencias de color se comprobaron 2 504 muestras de texto y campos. El contraste mínimo observado fue 5,06 a 1. Las trece páginas se abrieron a 320 y 390 píxeles sin desbordamiento horizontal del documento. Se inspeccionaron capturas de la portada y las lecciones y se comprobó el foco con el teclado. Son verificaciones sobre estas pantallas y estados.
- Copia estática. Se generó localmente con `node scripts/build-pages.mjs` y se sirvió temporalmente bajo `/guia-publicacion-web/`. Pasaron los recorridos de navegador y el índice móvil con teclado. Se verificaron 399 referencias locales, incluidos destinos de fragmentos y recursos, los identificadores de las etiquetas de formulario y los tres archivos del ZIP. El artefacto excluye los archivos del servidor y su configuración.
- Apache respondió 403 a peticiones de prueba de SQL, configuración de ejemplo, documentación interna y la carpeta de preparación. El módulo `mod_headers` está desactivado en este equipo. Las directivas HTTP condicionales de `.htaccess` requieren ese módulo, incluida la restricción sobre quién puede enmarcar la página. La política de scripts incluida en el HTML actúa en el navegador. El VirtualHost conserva su configuración.

Para reproducir los recorridos se usan `node tests/browser.cjs http://guia-publicacion-web/` y `node tests/lectura-contraste.cjs http://guia-publicacion-web/` con Playwright y Edge disponibles. La segunda prueba guarda las capturas y el informe de contraste en `test-results/lectura/`. La prueba independiente `tests/wamp_integration.py` sí escribe mensajes en la base de prácticas.

## Registro anterior

### Revisión didáctica y de lectura de la web

15 de noviembre de 2026. Cambios aplicados al sitio local guia-publicacion-web. Los dos DOCX de la entrega anterior no se han modificado. No se han hecho commits, push ni publicaciones.

## Contenidos

Se han reescrito Inicio, Subir archivos, Sitemap, Robots.txt, Metaetiquetas, Comandos, Actividades y Tablón con lenguaje de estudio para principiantes adultos. Se explican los términos al aparecer, se indica qué hacer y se describe qué debería observarse. Las actividades incluyen propósito, preparación, pasos y notas para estudiar; las cuatro casillas recuerdan lo practicado durante la visita, sin evaluar ni enviar resultados.

El tablón explica el alias ficticio, el mensaje, la conexión utilizada, el código de aula y CAPTCHA cuando proceden, el guardado, la actualización, la recarga, el límite de diez y cómo actuar ante un aviso. Sus datos siguen en el servidor; no se cambia de proveedor automáticamente.

Se han añadido Servidor local, para explicar WAMP, Apache, PHP, las bases de datos y la diferencia con Live Server; y Glosario, con 63 entradas, buscador y enlaces desde las explicaciones. Se mantienen los generadores y sus controles. Los campos tienen etiquetas y ayudas; prioridad, frecuencia, palabras clave y las URL de ejemplo se contextualizan.

## Estilos y navegación

css/style.css, que ya tenía cambios locales, se conserva. La nueva capa css/aula.css fija una paleta clara para el área de estudio, fuentes de lectura, fondos y colores coherentes, formularios y estados de foco. Evita la mezcla de colores automáticos oscuros con fondos claros y los títulos que no heredaban el color de su cabecera. La medición de contraste considera texto, ayudas, marcadores de campo, controles y avisos, con preferencia clara y oscura del sistema.

Bootstrap 5.3.2 e iconos 1.11.0, las versiones que ya utilizaba el sitio, se sirven ahora desde archivos locales en css/vendor y js/vendor. No se ha migrado de herramienta ni instalado un framework nuevo. La navegación oculta las secciones inactivas también mediante el atributo hidden y mantiene la información accesible de las pestañas. Se ha corregido un nombre mal escrito de la función de plantilla robots y se ha evitado marcar como activos todos los botones del recorrido visitados.

## Archivos de esta revisión

- index.html: textos, explicaciones, actividades, glosario, etiquetas y recursos locales.
- css/aula.css: contraste y lectura; css/style.css anterior se conserva.
- js/aula.js: búsqueda del glosario, enlaces a términos y navegación con teclado.
- js/script.js: estados de pestañas, mensajes de ayuda y etiquetas de botones de borrado.
- js/board.js: avisos de conexión explicados para el alumno, sin cambiar la lógica de guardado.
- css/vendor/bootstrap.min.css, css/vendor/bootstrap-icons.css y sus dos fuentes: recursos de presentación locales.
- js/vendor/bootstrap.bundle.min.js: misma versión de Bootstrap ya utilizada, servida localmente.
- tests/lectura-contraste.cjs: prueba reproducible de lectura, contraste, navegación y tamaño móvil.
- tests/browser.cjs: adaptación de la intercepción de prueba para resolver las nuevas rutas locales anidadas. La simulación solo comprueba el aviso de Supabase sin configurar; no representa una conexión real.
- docs/REVISION_DIDACTICA.md: este registro.

## Comprobaciones ejecutadas

En Edge, sobre http://guia-publicacion-web/: diez secciones, 28 estados incluyendo generadores y aviso de cookies, preferencias clara y oscura, y pantalla móvil de 390 píxeles. La pasada final midió 2 872 instancias de texto y campos visibles y no detectó ninguna por debajo de 4,5:1. El menor contraste medido fue aproximadamente 6,09:1. Se revisaron también capturas, etiquetas del formulario, búsqueda con y sin resultados, enlace directo al término Apache y ausencia de desbordamiento horizontal. Esto es una comprobación concreta de lectura y contraste, no una certificación completa de accesibilidad.

La prueba bloqueó peticiones externas y confirmó que la guía, sus pestañas y sus generadores mantienen la presentación con recursos locales. Se comprobó también la lectura en un servidor estático de ensayo: allí el tablón muestra el aviso de que debe abrirse WAMP, en lugar de fingir una conexión.

Las pruebas funcionales comprueban canonical, escape de caracteres, generación XML, agrupación robots, casillas, escritura y lectura real del tablón en WAMP, persistencia al recargar, HTML mostrado como texto y error de conexión visible. Supabase continúa sin datos de proyecto configurados; no se afirma una prueba remota.

Durante la revisión los servicios de WAMP estuvieron detenidos. Se comprobó su estado sin modificarlos y el propietario volvió a arrancarlos. La pasada final se hizo después de recuperar HTTP 200. No se ha cambiado la configuración global.

Se ha regenerado dist únicamente en local mediante el empaquetador existente. No se ha ejecutado ningún despliegue.

Para repetir en un entorno con Playwright y Edge disponibles:

```powershell
node tests/lectura-contraste.cjs http://guia-publicacion-web/
node tests/browser.cjs http://guia-publicacion-web/
node scripts/build-pages.mjs
```

La segunda prueba inserta un mensaje ficticio QA; utilízala solo con la base de prácticas. Las capturas y el informe JSON de la primera se guardan en test-results/lectura, excluido del control de versiones por la regla existente.

Referencia de contraste consultada: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html . Esta revisión ha usado 4,5:1 como umbral de comprobación para todos los textos medidos, incluidos títulos, sin relajar el criterio para texto grande.
