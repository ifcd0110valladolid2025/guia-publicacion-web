// Lista cerrada de archivos públicos. No publica ni contacta con GitHub.
import { cp, mkdir, readdir, writeFile, rm } from 'node:fs/promises';
import { resolve, extname, join } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const out = join(root, 'dist');
await rm(out, { recursive: true, force: true });
await mkdir(out);
for (const name of ['index.html', 'wamp.html', 'comandos.html', 'ftp.html', 'sitemap.html', 'robots.html', 'meta.html', 'search-console.html', 'google-analytics.html', 'actividades.html', 'tablon.html', 'glosario.html', 'ejemplo', 'css', 'js', 'media', 'public', 'sitemap.xml', 'robots.txt', 'LICENSE'])
  await cp(join(root, name), join(out, name), { recursive: true });
await writeFile(join(out,'.nojekyll'),'');
const allowed = new Set(['.html','.css','.js','.avif','.png','.jpg','.jpeg','.webp','.svg','.gif','.ico','.woff','.woff2','.ttf','.mp4','.webm','.pdf','.xml']);
async function audit(dir) {
  for (const entry of await readdir(dir,{withFileTypes:true})) {
    const path = join(dir,entry.name);
    if (entry.isSymbolicLink()) throw new Error('Enlace simbólico no permitido: '+path);
    if (entry.isDirectory()) await audit(path);
    else if (![join(out,'.nojekyll'), join(out,'LICENSE'), join(out,'robots.txt'), join(out,'media','taller-del-barrio.zip')].includes(path) && !allowed.has(extname(path).toLowerCase())) throw new Error('Archivo no autorizado: '+path);
  }
}
await audit(out);
console.log('Guía estática preparada en dist. robots.txt es un ejemplo del proyecto.');
