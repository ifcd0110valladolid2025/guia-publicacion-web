// Compatibilidad con enlaces guardados de la anterior guía de una sola página.
const destinos = new Set(['wamp','comandos','ftp','sitemap','robots','meta','actividades','tablon','glosario']);
const fragmento = location.hash.slice(1);
if (destinos.has(fragmento)) location.replace(fragmento + '.html');
else if (/^glosario-[a-z0-9-]+$/.test(fragmento)) location.replace('glosario.html' + location.hash);
