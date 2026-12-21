const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = new URL(process.argv[2] || 'http://guia-publicacion-web/');
const url = file => new URL(file, root).href;
(async () => {
    const browser = await chromium.launch({channel:'msedge', headless:true});
    try {
        const page = await browser.newPage();
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        page.on('console', m => { if (/Content Security Policy/i.test(m.text())) errors.push(m.text()); });
        await page.goto(url(''));
        await page.getByRole('link', {name:'Montar mi copia en WAMP'}).click();
        assert.equal(new URL(page.url()).pathname, new URL(url('wamp.html')).pathname);
        await page.locator('main a[href="glosario.html#glosario-apache"]').click();
        assert.equal(await page.evaluate(() => document.activeElement.id), 'glosario-apache');
        await page.goBack();
        assert.equal(page.url(),url('wamp.html'));
        await page.goto(url('sitemap.html'));
        await page.getByRole('button',{name:'Cargar ejemplos'}).click();
        await page.getByRole('button',{name:'Eliminar esta dirección de la lista'}).first().click();
        assert.equal((await page.locator('#sitemapCount').innerText()).trim(),'1');
        await page.getByRole('button',{name:'Generar Sitemap'}).click();
        const xml = await page.locator('#sitemapXml').inputValue();
        assert.equal(await page.evaluate(x => new DOMParser().parseFromString(x,'text/xml').querySelectorAll('url').length,xml), 1);
        assert(!xml.includes('<lastmod>'));
        const download = page.waitForEvent('download');
        await page.getByRole('button',{name:'Descargar'}).click();
        assert.equal((await download).suggestedFilename(),'sitemap.xml');
        await page.goto(url('robots.html'));
        await page.getByRole('button',{name:'Pedir no rastrear la administración'}).click();
        await page.getByRole('button',{name:'Generar Robots.txt'}).click();
        const rules = await page.locator('#robotsTxt').inputValue();
        assert.equal(rules.match(/User-agent: \*/g).length,1);
        assert(rules.includes('Disallow: /wp-admin/'));
        await page.goto(url('meta.html'));
        await page.getByText('Opcional · Dirección, autor y redes sociales',{exact:true}).click();
        await page.fill('#metaTitle','Taller & barrio');
        await page.fill('#metaDescription','Horario "especial" <sábado>');
        await page.fill('#canonicalUrl','https://example.org/taller?a=1&b=2');
        await page.fill('#twitterDescription','Horario de la actividad');
        await page.getByRole('button',{name:'Generar etiquetas HTML'}).click();
        const html = await page.locator('#metaHtml').inputValue();
        assert(html.includes('&quot;especial&quot; &lt;sábado&gt;') && html.includes('a=1&amp;b=2'));
        await page.getByText('Opcional · Vistas previas al compartir',{exact:true}).click();
        assert.equal(await page.locator('#twitterPreviewDescriptionDisplay').innerText(),'Horario de la actividad');
        await page.fill('#canonicalUrl','dirección incompleta');
        await page.getByRole('button',{name:'Generar etiquetas HTML'}).click();
        assert.equal(await page.locator('#metaHtml').inputValue(),html);
        await page.goto(url('actividades.html'));
        await page.check('#ejercicio1');
        await page.goto(url('ftp.html'));
        await page.goto(url('actividades.html'));
        assert(await page.isChecked('#ejercicio1'));
        assert.equal(await page.locator('#completedCount').innerText(),'1');
        await page.goto(url('glosario.html'));
        await page.fill('#glossarySearch','autenticacion');
        assert(await page.locator('.glossary-entry:visible').count()>0);
        await page.fill('#glossarySearch','xyz-xyz');
        assert.equal(await page.locator('.glossary-entry:visible').count(),0);
        await page.goto(url('ejemplo/index.html'));
        await page.getByRole('link',{name:'Consultar el horario'}).click();
        if (root.hostname === 'guia-publicacion-web') {
            await page.getByText('10:00 a 13:00',{exact:true}).waitFor();
            assert((await page.locator('#fuente').innerText()).includes('Datos leídos de MySQL'));
            await page.goto(url('ejemplo/servicios.html'));
            await page.selectOption('#categoria','Seguridad');
            await page.fill('#buscar','frenos');
            assert.equal(await page.locator('#resultados article').count(),1);
            await page.getByRole('link',{name:'Ajuste de frenos'}).click();
            await page.getByRole('heading',{name:'Ajuste de frenos'}).waitFor();
            assert((await page.locator('#resultados').innerText()).includes('30 minutos'));
        } else {
            await page.getByText('Origen de los datos por determinar.').waitFor();
        }
        await page.goto(url('tablon.html'));
        assert(await page.locator('#boardPrivacy').isHidden());
        if (root.hostname === 'guia-publicacion-web') {
            await page.waitForFunction(() => !document.getElementById('boardFields').disabled);
            await page.getByRole('button',{name:'Actualizar mensajes'}).click();
            await page.waitForFunction(() => document.getElementById('boardStatus').textContent.includes('Lista actualizada'));
            assert(await page.locator('#boardMessages li').count()<=10);
            // La escritura de interfaz utiliza un registro de prueba aislado de los datos del aula.
            let message;
            await page.route('**/api/messages.php', async route => {
                if (route.request().method()==='POST') {
                    message=route.request().postDataJSON();
                    assert(route.request().headers()['x-csrf-token']);
                }
                await route.fulfill({json:{csrf:'practica',messages:message?[{...message,created_at:'2026-01-02T12:00:00Z'}]:[]}});
            });
            await page.fill('#boardAlias','Bici azul');
            await page.fill('#boardMessage','Ejemplo con <b>texto</b> literal');
            await page.getByRole('button',{name:'Guardar mensaje'}).click();
            await page.waitForFunction(() => document.getElementById('boardStatus').textContent.includes('guardado y leído'));
            await page.reload();
            await page.getByText('Ejemplo con <b>texto</b> literal',{exact:true}).waitFor();
            assert.equal(await page.locator('#boardMessages b').count(),0);
            await page.unroute('**/api/messages.php');
            await page.route('**/api/messages.php',route=>route.abort());
            await page.getByRole('button',{name:'Actualizar mensajes'}).click();
            await page.waitForFunction(()=>document.getElementById('boardStatus').textContent.includes('No se puede leer'));
        } else {
            await page.waitForFunction(()=>document.getElementById('boardStatus').textContent.includes('no tiene un tablón conectado'));
        }
        // Recrea el origen público sin acceder al sitio publicado.
        const hosted='https://ifcd0110valladolid2025.github.io/guia-publicacion-web/';
        await page.route(hosted+'**',async route=>{
            const rel=route.request().url().slice(hosted.length);
            const local=await page.request.get(url(rel));
            await route.fulfill({body:await local.body(),contentType:local.headers()['content-type']});
        });
        await page.route('**/js/board-config.js',async route=>{
            if (!route.request().url().startsWith(hosted)) return route.continue();
            await route.fulfill({contentType:'text/javascript',body:"window.BOARD_CONFIG={origins:{'https://ifcd0110valladolid2025.github.io':{provider:'supabase',url:'',publicKey:'',captchaSiteKey:''}}};"});
        });
        await page.goto(hosted+'tablon.html');
        assert(await page.locator('#boardPrivacy').isVisible());
        await page.waitForFunction(()=>document.getElementById('boardStatus').textContent.includes('Supabase no está configurado'));
        assert(await page.locator('#cookie-banner').isVisible());
        await page.locator('#cookie-reject').click();
        assert(await page.locator('#cookie-banner').isHidden());
        assert.deepEqual(errors,[]);
        const plain=await browser.newContext({javaScriptEnabled:false});
        const reader=await plain.newPage();
        await reader.goto(url(''));
        await reader.getByRole('link',{name:'Montar mi copia en WAMP'}).click();
        assert(await reader.getByRole('heading',{level:1,name:'Monta el taller de bicicletas en WAMP'}).isVisible());
        console.log('Correcto: navegación, lectura sin JavaScript, generadores, descarga, glosario, ejemplo, actividades y estado del tablón.');
    } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
