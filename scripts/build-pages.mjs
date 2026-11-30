// Lista cerrada de archivos públicos. No publica ni contacta con GitHub.
import { cp, mkdir, readdir, writeFile, rm } from 'node:fs/promises';
import { resolve, extname, join } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const out = join(root, 'dist');
await rm(out, { recursive: true, force: true });
await mkdir(out);
for (const name of ['index.html', 'wamp.html', 'comandos.html', 'ftp.html', 'sitemap.html', 'robots.html', 'meta.html', 'actividades.html', 'tablon.html', 'glosario.html', 'ejemplo', 'css', 'js', 'media', 'public', 'sitemap.xml'])
  await cp(join(root, name), join(out, name), { recursive: true });
await writeFile(join(out,'.nojekyll'),'');
const allowed = new Set(['.html','.css','.js','.avif','.png','.jpg','.jpeg','.webp','.svg','.gif','.ico','.woff','.woff2','.ttf','.mp4','.webm','.pdf','.xml']);
async function audit(dir) {
  for (const entry of await readdir(dir,{withFileTypes:true})) {
    const path = join(dir,entry.name);
    if (entry.isDirectory()) await audit(path);
    else if (entry.name !== '.nojekyll' && path !== join(out,'media','taller-del-barrio.zip') && !allowed.has(extname(path).toLowerCase())) throw new Error('Archivo no autorizado: '+path);
  }
}
await audit(out);
console.log('Artefacto estático preparado en dist. Sin PHP, SQL ni documentación interna. robots.txt de proyecto no se publica como política del dominio.');
