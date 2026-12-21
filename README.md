# Guía de publicación web

Aplicación docente existente con HTML, CSS y JavaScript sin compilación. Abre `http://guia-publicacion-web/` en WAMP. El tablón utiliza PHP y MySQL en ese origen. En GitHub Pages utiliza la API de Supabase en la web publicada; las bases son independientes.

## Estructura real

- La portada incluye el índice. Cada tema tiene un HTML propio en la raíz y admite enlaces directos desde WAMP y desde un subdirectorio estático.
- Las hojas de estilo e iconos se sirven desde el proyecto. La maquetación de la guía está en `css/aula.css`.
- Cada herramienta carga su propio JavaScript. El taller de bicicletas consulta su catálogo, sus fichas y su horario desde `ejemplo/`. En WAMP lee MySQL mediante `api/taller.php`. En Pages utiliza la conexión pública del sitio. El ZIP incluye el cliente, el lector PHP, el esquema MySQL y un modelo de configuración. Se regenera con `python scripts/paquete-taller.py`.
- `js/board.js`: una interfaz y dos adaptadores de acceso a datos mediante fetch.
- `js/board-config.js`: mapa explícito de orígenes y datos públicos de conexión.
- `api/messages.php`: API WAMP con PDO, sesión, CSRF, validación y transacciones.
- `server/config.example.php`: ejemplo sin credenciales reales.
- `sql/mysql.sql`, `sql/supabase.sql`: esquemas y permisos de instalación.
- `scripts/build-pages.mjs`: prepara `dist/` mediante lista cerrada; no despliega.
- `tests/`: comprobaciones reproducibles con mensajes ficticios.
- `docs/`: instalación, publicación y plantilla de workflow inactiva.
- `media/`, `public/`, `sitemap.xml`: recursos estáticos.

No hay `package.json`, `vite.config.js`, `main.js` ni `style.css` en la raíz. El README anterior describía una migración a Vite que no corresponde al árbol actual. El `package-lock.json` existente queda conservado como archivo histórico; no es necesario ejecutar npm install, npm run dev o npm run build para utilizar esta aplicación.

## Instalar en WAMP

1. Abre WAMP y comprueba sus servicios. El VirtualHost debe apuntar a esta carpeta, con nombre `guia-publicacion-web`. No dupliques el VirtualHost si ya existe.
2. En phpMyAdmin, conectado al motor elegido, crea `guia_app` con host `127.0.0.1` y una contraseña aleatoria. No concedas privilegios globales. Importa `sql/mysql.sql` como administrador: crea la base de práctica y concede solo los permisos de sus dos tablas. Si ya existen, inspecciona antes de importar.
3. Copia `server/config.example.php` a `guia-tablon.private.php` en la carpeta PADRE del proyecto, fuera del DocumentRoot. En este equipo la carpeta padre es `MF0952_2`. Introduce allí contraseña, puerto y base. Alternativa: define BOARD_CONFIG_PATH en el entorno del servidor hacia un archivo fuera de la raíz web.
4. MySQL local está configurado en 3306 y MariaDB en 3307. El código probado utiliza MySQL 8.0.31, PDO MySQL y mbstring, con PHP 8.1.13 de Apache. No implica que esas versiones antiguas sean recomendaciones actuales; no se han actualizado servicios globales.
5. Abre la página Tablón. Guarda un alias y un mensaje ficticio. Actualiza y comprueba el registro en phpMyAdmin.

La instalación de esta entrega ha creado únicamente `guia_tablon`, `guia_app` y el archivo privado externo. No utiliza root desde la aplicación. En Apache, mod_headers permite aplicar las cabeceras definidas en .htaccess. La aplicación limita cada sesión a un envío cada diez segundos y el aula a sesenta envíos por minuto. No es una defensa completa frente a abuso deliberado: conserva el acceso local del VirtualHost y no lo expongas a Internet como servicio público sin revisar su seguridad.

## Supabase y publicación

El catálogo y el horario del taller utilizan la URL del proyecto Supabase y su clave publicable en la configuración del origen de Pages. Se ha verificado la lectura remota de seis reparaciones y siete días. El tablón usa sus propias tablas y requiere la configuración de escritura del aula. Consulta [la documentación del proyecto](docs/publicacion.md).

Para preparar el artefacto local, con Node 22 o posterior:

```powershell
node scripts/build-pages.mjs
python -I scripts/verificar-pages.py
```

El flujo `.github/workflows/pages.yml` valida el código y el contenido de `dist/`. Las solicitudes de cambios solo ejecutan las comprobaciones. En main se publica únicamente el artefacto validado. La plantilla antigua de docs no interviene.

La comprobación independiente del despliegue en `.github/workflows/supabase.yml` consulta el catálogo y el horario con la clave publicable. No escribe datos. Revisa sus resultados en Actions.

## Pruebas

```powershell
python tests/wamp_integration.py http://guia-publicacion-web
node tests/browser.cjs http://guia-publicacion-web/
```

La prueba de navegador necesita Playwright y Edge disponibles. No exige instalar herramientas en el proyecto: se usó el entorno de pruebas disponible. Las pruebas insertan mensajes ficticios y pueden desplazar los mensajes que ya haya: ejecútalas solo en una base de práctica. Consulta `CAMBIOS.md` para resultados y pendientes.
