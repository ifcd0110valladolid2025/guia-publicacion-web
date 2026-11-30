# Práctica del tablón con WAMP

## Qué hace cada componente

Apache recibe peticiones HTTP y sirve archivos o deriva la ejecución a PHP. PHP se ejecuta en el servidor: valida el alias y el mensaje, aplica límites y usa PDO para consultar la base. MySQL o MariaDB guarda los datos en tablas y los mantiene cuando cierras el navegador o paras el servicio. PHP devuelve JSON, un formato de datos que JavaScript convierte en elementos de la página.

Abrir index.html como archivo permite ver el contenido estático. Live Server ofrece un servidor para el trabajo con HTML, CSS y JavaScript, con recarga cómoda. Por sí solo no interpreta PHP ni proporciona MySQL. WAMP reúne Apache, PHP y uno o varios motores de base de datos en Windows. No exige utilizar MySQL y MariaDB a la vez: elige uno y configura su puerto.

Resultado esperado: puedes explicar esta secuencia con tus palabras: navegador → Apache y PHP → base de datos → respuesta JSON → navegador. Guarda un esquema sencillo como evidencia.

## Comprobar el entorno antes de configurar

Abre WAMP y revisa el icono y el estado concreto de los servicios. Verde indica que los servicios supervisados están activos; naranja indica funcionamiento parcial y rojo que están detenidos. No basta el color para demostrar que nuestra aplicación conecta a la base. Comprueba localhost, el VirtualHost y el tablón por separado. Si falta un permiso de administrador, detente y solicita ayuda al docente o a la persona responsable del equipo.

En el equipo revisado están instalados WAMP 3.3.0, Apache 2.4.54.2, MySQL 8.0.31 en el puerto 3306 y MariaDB 10.10.2 en 3307. La configuración general y la respuesta HTTP de la API identifican PHP 8.1.13 en Apache. La captura conservada con PHP 8.2.0 documenta otra selección de aquel entorno; no es una recomendación actual de versión. No se han actualizado los componentes globales. Para una instalación nueva el docente debe elegir versiones mantenidas compatibles con la práctica.

Resultado esperado: anota motor elegido, puerto y versión de PHP que usa Apache. La versión de php en la terminal puede ser distinta; no cambies la configuración global para que coincidan sin revisar otras aplicaciones.

## Crear o comprobar el VirtualHost

Las capturas anteriores muestran el procedimiento de WAMP. Si ya aparece guia-publicacion-web, compruébalo antes de crear otro. El nombre se escribe sin tilde, sin espacios y sin guion bajo. La raíz de documentos debe ser la carpeta que contiene index.html y api, no una carpeta interior ni un archivo.

En este proyecto la carpeta está en Documents, dentro de DOCENTE, IFCD0110-TRAINING-CONSULTING, MF0952_2 y guia-publicacion-web. Copia la ruta absoluta desde el Explorador para evitar errores de escritura. Crear el VirtualHost, cambiar hosts o reiniciar servicios puede requerir autorización de administrador. Usa las opciones normales de WAMP con permiso; no intentes eludir los controles.

Abre http://guia-publicacion-web/ en la barra de direcciones. Resultado esperado: aparece la guía y la pestaña Tablón. Si aparece otro sitio, comprueba nombre y DocumentRoot. Si no resuelve, comprueba la entrada del nombre local y el reinicio DNS de WAMP. Reiniciar DNS no sustituye arrancar Apache ni reiniciar una base de datos. El VirtualHost existente tiene Require local: conserva esa restricción durante la práctica.

## Entrar en phpMyAdmin y elegir la base

Desde localhost o el menú de WAMP abre phpMyAdmin. Esta herramienta administra bases; no es la base de datos ni se necesita para cada envío de un mensaje. Conéctate con la cuenta de administración facilitada por el docente y elige el motor y puerto correctos. No publiques sus datos de acceso ni uses la cuenta de administración en la aplicación.

En una instalación nueva crea el usuario guia_app con host 127.0.0.1 y contraseña aleatoria, sin privilegios globales. En la pestaña Importar selecciona sql/mysql.sql y ejecútalo como administrador. También puedes pegar su contenido en SQL. El script crea guia_tablon, board_messages y board_lock, con motor InnoDB para admitir transacciones. Concede SELECT, INSERT y DELETE sobre los mensajes, y SELECT y UPDATE sobre el bloqueo. La aplicación no necesita CREATE, DROP, GRANT ni acceso a otras bases.

En el equipo de esta entrega esos objetos ya se han creado y probado en MySQL. No los dupliques ni importes encima sin inspeccionar. Para otra instalación o MariaDB, repite los pasos allí y cambia el puerto en la copia privada. La compatibilidad con MariaDB no se ha probado en esta entrega.

Resultado esperado: en phpMyAdmin ves ambas tablas y la fila id=1 en board_lock. No debes editar ni borrar esa fila: coordina las escrituras simultáneas. La tabla de mensajes puede estar vacía al instalar o contener mensajes ficticios QA después de las pruebas. Entrega una captura de la estructura sin credenciales ni datos personales.

## Configurar la conexión fuera de la web

El archivo server/config.example.php es solo un ejemplo versionado. Cópialo con el nombre guia-tablon.private.php a la carpeta padre de guia-publicacion-web, fuera de la raíz que sirve Apache. En este equipo esa carpeta padre es MF0952_2. Introduce en esa copia privada la contraseña real de guia_app, el puerto y el nombre de la base. No pongas la copia dentro de public, api, server ni la raíz web. No la subas a Git ni a Pages.

La API busca ese archivo externo. También admite una ruta privada definida por BOARD_CONFIG_PATH en el entorno del servidor. No es necesario configurar esa alternativa para este VirtualHost. En js/board-config.js ya existe la entrada explícita para http://guia-publicacion-web con proveedor php y endpoint ./api/messages.php. Si usas otro origen, configúralo también y actualiza origin en la copia privada: el control de solicitudes cruzadas compara ese valor exacto.

Resultado esperado: la pestaña Tablón indica conexión php y permite escribir. Si la copia privada falta o está mal, muestra un error de configuración o de acceso a base sin revelar contraseña, ruta interna ni consulta SQL. Verifica también PDO MySQL y mbstring en el PHP utilizado por Apache.

## Guardar y leer un mensaje

Escribe un alias inventado de 1 a 40 caracteres y un mensaje de 1 a 500. Pulsa Guardar mensaje una vez. El servidor asigna la fecha UTC y un ID creciente. JavaScript muestra la hora en tu zona horaria y el texto literalmente. No se exige nombre real ni correo y la práctica no envía mensajes de correo.

Resultado esperado: aparece confirmación de guardado y el mensaje figura al principio del listado. En phpMyAdmin, Examinar board_messages debe mostrar la misma información. No cambies manualmente la fecha o el ID para forzar el orden. Si hay dos marcas de tiempo iguales, el ID conserva un orden inequívoco.

Escribe después un mensaje ficticio con <b>prueba</b> o <script>alert(1)</script>. Debe mostrarse con sus signos, sin negrita añadida ni ejecución. Comprueba también que un mensaje vacío no puede guardarse y que las longitudes excesivas son rechazadas por el servidor aunque alguien intente saltarse el formulario. La API utiliza consultas preparadas y crea elementos con textContent, no con HTML aportado por el usuario.

## Comprobar persistencia y retención

Recarga la página y abre Tablón. Abre otra ventana o navegador y entra en el mismo VirtualHost. El registro debe seguir visible porque está en el servidor, no en localStorage o IndexedDB. Cerrar una pestaña no borra la base. Anota el ID de un mensaje antes y después de recargar.

Para probar el límite, crea doce mensajes ficticios numerados. Respeta al menos diez segundos entre envíos de la misma sesión. Tras el décimo, cada inserción nueva desplaza al mensaje con ID menor. En phpMyAdmin ejecuta SELECT COUNT(*) FROM board_messages; el resultado no debe superar diez. El listado va por ID descendente. El borrado de sobrantes se hace en el servidor, no por decisión del navegador.

La API bloquea una fila común antes de insertar y podar, todo en una transacción. Una transacción confirma todos sus cambios juntos o los deshace si hay error. Así dos sesiones no pueden dejar once mensajes por comprobar el límite a la vez. El script tests/wamp_integration.py realizó quince envíos concurrentes con sesiones nuevas y verificó diez registros finales. Es una prueba para una base de ensayo; sus mensajes pueden desplazar los anteriores.

## Detener servicios y recuperar la práctica

Haz estas comprobaciones solo con autorización y sin interrumpir otras prácticas del equipo. Anota los mensajes antes. Para la base elegida, detén únicamente su servicio desde WAMP y pulsa Actualizar mensajes. Con Apache activo la guía sigue cargando, pero el tablón debe informar de que no puede acceder a la base. Arranca de nuevo el servicio, espera y actualiza: los datos deben reaparecer.

Después detén Apache y vuelve a cargar desde el servidor, evitando confundir una copia ya abierta con una respuesta nueva. El navegador no podrá obtener una respuesta HTTP nueva del sitio. La base de datos no desaparece. Arranca Apache y recarga: el tablón debe leer los mismos datos. Reiniciar DNS no arregla un servicio detenido.

Resultado esperado: distingue un fallo del servidor web de un fallo de la base, y recuperas los datos tras restaurar los servicios. Si el intento de guardar terminó con un error de conexión ambiguo, actualiza el listado antes de reenviar: puede haberse guardado aunque no recibieras la confirmación. No hay reenvío automático a otra base.

## Incidencias frecuentes

Si localhost falla, comprueba Apache y su puerto con las herramientas de WAMP. Si funciona localhost pero no el nombre del proyecto, comprueba la resolución del VirtualHost y su raíz de documentos. No cambies puertos ni permisos a ciegas.

Un 403 puede deberse a reglas de acceso, directorio incorrecto, documento inicial ausente con listado desactivado, autenticación o permisos. Revisa URL, índice y registros. El proyecto deniega deliberadamente el acceso web a SQL, configuración de ejemplo, Git y documentación interna. Ese 403 es esperado y no se resuelve concediendo permisos amplios.

Si la API responde con texto PHP en lugar de JSON, PHP no se está ejecutando: no sigas utilizando esa publicación hasta corregir el servidor. Si responde 503, comprueba motor, puerto, nombre de base, copia privada y permisos del usuario. Si rechaza la sesión o CSRF, actualiza los mensajes y comprueba que origin coincide con la URL. CSRF es una protección frente a envíos desde otro sitio que intenten aprovechar tu sesión. Si aparece un límite de frecuencia, espera el tiempo indicado.

HTTP local no cifra el tráfico y el aviso del navegador no garantiza seguridad. Un servidor local puede ser atacado por software del equipo o por la red si está expuesto; el ordenador puede tener Internet aunque el nombre solo resuelva localmente. Conserva acceso local, evita datos reales y no abras puertos ni publiques WAMP para resolver un error de clase.

## Evidencias y autoevaluación

Entrega la URL del VirtualHost, versiones y motor elegidos, estructura de tablas, un mensaje ficticio conservado al recargar y tras reiniciar servicios, recuento máximo de diez, una validación rechazada y el resultado de mostrar HTML como texto. Describe qué ocurrió al detener Apache y al detener la base. Oculta claves, contraseñas, token y datos personales en las capturas.

Las casillas de Actividades son una autoevaluación: marcarlas no comprueba el ejercicio. El docente revisará los resultados y evidencias. Si una prueba no se ha ejecutado, indícala como pendiente; no inventes una captura ni una conexión.

## Fuentes de consulta

Consulta del 15 de noviembre de 2026. Apache VirtualHost: https://httpd.apache.org/docs/2.4/vhosts/ . Control de acceso: https://httpd.apache.org/docs/2.4/howto/access.html . PDO y consultas preparadas: https://www.php.net/manual/en/pdo.prepared-statements.php . Versiones mantenidas de PHP: https://www.php.net/supported-versions.php . phpMyAdmin e importación: https://docs.phpmyadmin.net/en/latest/import_export.html . La segunda guía explica GitHub Pages y Supabase.
