# Publicación con GitHub Pages WAMP y Supabase

Esta guía explica el mismo tablón en dos entornos. WAMP ejecuta nuestra API PHP y guarda datos en MySQL. GitHub Pages entrega los archivos estáticos y JavaScript llama a Supabase. La versión remota está preparada, pero necesita crear y configurar los servicios que se indican. No hay sincronización.

## Navegador y servidor

El navegador interpreta HTML, aplica CSS y ejecuta JavaScript. fetch realiza una petición HTTP; no convierte el navegador en un servidor PHP ni en una base de datos. En WAMP, Apache recibe la petición, PHP valida los datos y PDO envía consultas preparadas a MySQL o MariaDB. PDO es la interfaz de PHP para acceder a bases de datos. Solo la respuesta JSON vuelve al navegador; no vuelve la contraseña de la base.

Abrir index.html como archivo permite ver contenido estático, pero no ejecuta PHP. Live Server sirve archivos y facilita la recarga durante el desarrollo; por sí solo tampoco ejecuta PHP ni MySQL. GitHub Pages es alojamiento estático: no ejecuta nuestra API PHP ni ofrece un servicio MySQL. Un proceso de construcción puede generar HTML antes de publicarlo, pero no procesa cada envío del tablón.

Esto no define todos los planes gratuitos. GitLab Pages también es estático. Cloudflare Pages permite funciones de servidor sobre el entorno Workers, con sus propias cuotas; no equivale a copiar nuestro PHP y ejecutarlo. Como ejemplo de alojamiento con PHP, alwaysdata ofrece ejecución PHP y bases de datos y un plan gratuito para usos personales con límites. Comprueba sus condiciones para uso docente antes de elegirlo. Esta práctica no se ha desplegado en esos servicios.

## Archivos y conexiones del proyecto

index.html contiene una única interfaz; js/board.js elige el adaptador indicado en js/board-config.js para location.origin. El origen incluye protocolo, dominio y puerto. El mapa tiene una entrada WAMP para http://guia-publicacion-web y otra Supabase para https://ifcd0110valladolid2025.github.io. Una URL alternativa como localhost, un puerto distinto o HTTPS local necesita una entrada explícita.

En WAMP, el adaptador llama a ./api/messages.php del mismo sitio. En Pages llama a las rutas REST de Supabase: lectura de board_messages y escritura mediante post_board_message. No hay enlaces de ejecución PHP en la versión publicada. Un fallo se muestra al usuario; no se envía el mensaje a otra base como alternativa.

Se guardan alias, texto, ID y fecha UTC del servidor. El navegador muestra la fecha en su zona horaria. El ID creciente decide cuáles son los diez más recientes, incluso cuando coinciden las fechas. La operación de servidor inserta y elimina sobrantes dentro de la misma transacción y con bloqueo común para todos los escritores.

## Crear el proyecto remoto

1. Accede al panel de Supabase con tu cuenta de administración y crea un proyecto nuevo en tu organización. Elige región y una contraseña de base de datos robusta. Esa contraseña es privada y no va al cliente ni a Git.
2. Espera a que el proyecto esté disponible. Abre SQL Editor y ejecuta el contenido completo de sql/supabase.sql una vez en el proyecto nuevo. El script usa CREATE TABLE sin reemplazar tablas existentes para evitar sobrescrituras silenciosas. Si falla por objetos existentes, revisa el estado; no borres tablas a ciegas.
3. Comprueba public.board_messages, el esquema board_private y la función public.post_board_message(text,text,text). La tabla pública tiene RLS habilitado y una única política de lectura. RLS significa seguridad por fila: limita qué filas puede usar cada rol. anon y authenticated pueden leer, pero no insertar, actualizar ni borrar directamente.
4. Comprueba que EXECUTE sobre post_board_message solo se concede a authenticated. La función es SECURITY DEFINER, ejecuta con privilegios de su propietario y fija search_path vacío. Todas las tablas y funciones sensibles están cualificadas con su esquema. No concedas acceso cliente a board_private, a la secuencia ni a operaciones de escritura directa.
5. En Authentication, habilita Allow anonymous sign-ins. No exige nombres, correo ni contraseña al alumno. Desactiva proveedores de correo que no vayas a utilizar. No se ha implementado envío de correos ni recuperación de cuentas.
6. Crea un widget Cloudflare Turnstile para ifcd0110valladolid2025.github.io. En Supabase Auth activa la protección CAPTCHA y guarda allí su clave secreta. La site key del widget es pública; la secret key nunca debe aparecer en JavaScript.
7. Revisa los límites de Auth: los inicios anónimos tienen un límite por IP, relevante cuando toda el aula comparte conexión. A fecha de consulta el valor por defecto documentado es 30 por hora. Planifica las sesiones y evita recargar repetidamente para crear usuarios anónimos nuevos. No desactives CAPTCHA para resolver el límite.
8. En el diálogo Connect o en Project Settings y API Keys, según el panel, copia Project URL y la publishable key pública. También se admite la clave heredada anon. No copies sb_secret ni service_role: omiten protecciones y no son datos de navegador.
9. Completa exclusivamente url, publicKey y captchaSiteKey de la entrada Supabase en js/board-config.js. Usa la URL https://referencia.supabase.co sin barra final. Las cadenas vacías actuales provocan un aviso claro y mantienen operativo el resto de la guía.

## Abrir y cerrar una sesión de aula

El SQL deja la escritura cerrada. El docente abre una consulta privada del SQL Editor, genera por un medio seguro un código aleatorio de al menos 16 caracteres y ejecuta el ejemplo comentado al final de sql/supabase.sql, sustituyendo solo el código. La consulta calcula un hash bcrypt, fija un vencimiento de tres horas y reinicia los contadores. Ejecuta también la limpieza de board_private.throttle indicada allí. No guardes ni compartas esa consulta en Git, capturas o documentación pública.

Entrega el código al grupo por un canal de aula. El alumno escribe alias, mensaje y código; completa CAPTCHA y pulsa Guardar mensaje. La primera escritura crea una sesión anónima; el token permanece solo en memoria. Al recargar o caducar la sesión debe repetir CAPTCHA. Los mensajes siguen en el servidor. No se usa localStorage ni IndexedDB para guardar mensajes.

La función exige sesión autenticada, código correcto y aula abierta. Valida longitudes de nuevo en servidor, limita intentos por usuario a uno cada quince segundos, a 300 por hora en el aula y a una escritura global por segundo. Los intentos con código incorrecto consumen cuota; no se confía en el navegador. El límite de usuarios nuevos se complementa con CAPTCHA y los controles de Auth. El código de aula es un control compartido para una práctica temporal, no una identificación individual ni una garantía contra un alumno que lo difunda. Si hay abuso, cierra la sesión, cambia el código y revisa el uso antes de abrir otra.

Para cerrar, ejecuta la sentencia comentada de cierre en SQL Editor: cambia expires_at a clock_timestamp(). La lectura de los diez mensajes remotos sigue siendo pública. Utiliza únicamente datos ficticios. El docente debe eliminar usuarios anónimos antiguos desde las herramientas administrativas y revisar las cuotas; no confundir los diez mensajes retenidos con todos los registros de autenticación del proveedor.

## Comprobar permisos y funcionamiento remoto

Primero verifica que la lectura con clave pública devuelve como máximo diez mensajes. Con esa clave y sin sesión, una llamada a post_board_message debe denegarse por permisos. Con una sesión, un intento de INSERT, UPDATE o DELETE directo sobre la tabla debe fallar; no añadas permisos para hacer que funcione. Con código incorrecto, caducado o mensaje vacío debe recibirse error y no una inserción.

Abre el aula, completa CAPTCHA y guarda mensajes ficticios. Comprueba la fila en Table Editor, recarga y lee desde otro navegador. Envía más de diez mensajes respetando los intervalos y consulta count(*) y los ID desde SQL Editor. Para probar concurrencia usa dos sesiones que envíen a la vez: puede rechazarse una por el límite global, pero nunca debe quedar un undécimo mensaje. Comprueba que un texto como <script>alert(1)</script> aparece literalmente y no se ejecuta. Estas pruebas remotas están pendientes porque no se ha proporcionado un proyecto real ni credenciales públicas de conexión.

## Plan gratuito y disponibilidad

Consulta oficial realizada el 15 de noviembre de 2026. El plan Free de Supabase anuncia dos proyectos activos, 500 MB de base de datos por proyecto, 1 GB de almacenamiento de archivos, 5 GB de transferencia saliente y 50 000 usuarios activos mensuales. Son cuotas del servicio, no un permiso para publicar datos reales del alumnado. Revisa el panel y la tarifa oficial antes de usar el aula: las condiciones pueden cambiar.

Los proyectos gratuitos con poca actividad pueden pausarse tras una semana. Antes de la sesión abre el panel, restaura el proyecto pausado y espera a que responda. Si falla, comprueba estado del proyecto, cuotas y registros. No hagas peticiones artificiales para ocultar la inactividad. El almacenamiento de archivos y Realtime no se utilizan en este tablón; no hace falta activarlos.

## Git y artefacto publicado

En Git entran HTML, CSS, JavaScript, PHP, esquemas SQL sin datos privados, ejemplos de configuración, pruebas y documentación técnica. Se excluyen secretos, archivos privados, volcados, registros y dist mediante .gitignore. Si un secreto ya estaba versionado, .gitignore no lo retira del historial: hay que revocarlo y tratar su retirada aparte.

Publicar es una operación distinta. scripts/build-pages.mjs copia una lista cerrada a dist: index.html, css, js, media, public y sitemap.xml, además de .nojekyll. Comprueba antes de publicar que no hay PHP, SQL, pruebas, documentos internos ni credenciales. Los DOCX de esta entrega están fuera del repositorio y del artefacto. robots.txt de la carpeta del proyecto se conserva como ejemplo y se omite del artefacto: la política efectiva pertenece a la raíz del dominio github.io.

En este equipo no se ha hecho commit, push ni despliegue. La web publicada original respondió HTTP 200; GitHub informó de un workflow dinámico pages-build-deployment. No había workflows locales. El endpoint de configuración de Pages no fue accesible sin autorización administrativa, por lo que el propietario debe comprobar Settings → Pages y anotar rama y carpeta si usa publicación desde rama.

La plantilla docs/pages-workflow.example.yml no está activa. Tras revisar los cambios, el propietario puede copiarla a .github/workflows/pages.yml, seleccionar GitHub Actions en Settings → Pages y ejecutarla manualmente. Construye dist y publica solo ese artefacto. No requiere un secreto de Supabase porque el navegador utiliza solo datos públicos; la contraseña de la base, service_role y la secret key de Turnstile permanecen fuera del repositorio. Antes de su primer despliegue revisa también los recursos de public y media que quieras hacer públicos.

## Recuperar el funcionamiento

Si aparece origen sin configurar, comprueba la URL y el mapa de board-config.js. Si Supabase no está configurado, completa sus tres valores públicos. Si hay error de red, revisa conexión, URL y pausa del proyecto. Un 401 o 403 requiere revisar clave pública, sesión, grants y RLS. Si CAPTCHA falla, comprueba dominio del widget, claves emparejadas y protección Auth. Si el código no se acepta, revisa vencimiento y apertura del aula desde SQL Editor, sin mostrar el código en registros. Un límite de frecuencia requiere esperar, no conceder más permisos.

Después de un error ambiguo al guardar, pulsa Actualizar mensajes antes de reenviar: una respuesta perdida no demuestra que la transacción no se ejecutara. El sistema no promete entrega exactamente una vez frente a reintentos. Ante una caída de WAMP no se escribirá en Supabase, ni a la inversa. Restaura la conexión configurada y comprueba los mensajes de esa base.

## Evidencias del alumno

Entrega una captura con la URL del entorno y un mensaje ficticio leído tras recargar, otra con el límite de diez mensajes, el resultado de una validación y una explicación breve de dónde están los datos. Añade la comprobación de permisos remotos si se ha activado Supabase. No incluyas contraseña, código de aula, token, claves secretas ni datos personales en las evidencias.

## Fuentes oficiales consultadas

Fecha de consulta: 15 de noviembre de 2026. Las instrucciones del proyecto concretan estas referencias; los menús del proveedor pueden cambiar.

- GitHub Pages y lenguajes admitidos: https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
- Origen de publicación: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- GitLab Pages: https://docs.gitlab.com/user/project/pages/
- Cloudflare Pages Functions: https://developers.cloudflare.com/pages/functions/
- alwaysdata y tecnologías admitidas: https://www.alwaysdata.com/en/ y https://www.alwaysdata.com/en/offers/
- Supabase funciones: https://supabase.com/docs/guides/database/functions
- Supabase RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Sesiones anónimas: https://supabase.com/docs/guides/auth/auth-anonymous
- CAPTCHA: https://supabase.com/docs/guides/auth/auth-captcha
- Límites Auth: https://supabase.com/docs/guides/auth/rate-limits
- Planes: https://supabase.com/pricing
- Pausas: https://supabase.com/docs/guides/platform/free-project-pausing
