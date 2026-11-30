let reglasRobots = [];

function agregarReglaRobots() {
    const userAgentEl = document.getElementById('robotsUserAgent');
    const disallowEl = document.getElementById('robotsDisallow');
    const allowEl = document.getElementById('robotsAllow');
    const sitemapEl = document.getElementById('robotsSitemap');

    if (!userAgentEl) {
        mostrarToast('Error: No se pueden encontrar los campos del formulario', 'error');
        return;
    }

    const userAgent = userAgentEl.value;
    const disallow = disallowEl ? disallowEl.value.trim() : '';
    const allow = allowEl ? allowEl.value.trim() : '';
    const sitemap = sitemapEl ? sitemapEl.value.trim() : '';

    if (!disallow && !allow && !sitemap) {
        mostrarToast('Debes especificar al menos una regla', 'error');
        return;
    }

    if (!/^(\*|[A-Za-z0-9_-]+)$/.test(userAgent) || [disallow, allow].some(v => v && (!v.startsWith('/') || /[\r\n]/.test(v))) || (sitemap && !validHttpUrl(sitemap))) { mostrarToast('Revisa agente, rutas y URL del sitemap', 'error'); return; }
    const regla = {
        userAgent: userAgent,
        disallow: disallow,
        allow: allow,
        sitemap: sitemap
    };

    reglasRobots.push(regla);

    // Reiniciar formulario
    if (disallowEl) disallowEl.value = '';
    if (allowEl) allowEl.value = '';
    if (sitemapEl) sitemapEl.value = '';

    actualizarListaRobots();
    mostrarToast('Regla añadida correctamente', 'success');
}

function actualizarListaRobots() {
    const elementoLista = document.getElementById('robotsList');
    const elementoCantidad = document.getElementById('robotsCount');

    if (!elementoLista || !elementoCantidad) return;

    elementoCantidad.textContent = reglasRobots.length;

    if (reglasRobots.length === 0) {
        elementoLista.innerHTML = '<p class="text-muted">No hay reglas añadidas</p>';
        return;
    }

    elementoLista.innerHTML = reglasRobots.map((regla, index) => `
        <div class="robots-item p-2 mb-2 border rounded">
            <div class="d-flex justify-content-between align-items-start">
                <div class="robots-info" >
                    <strong class="text-success">User-agent: ${escapeHtml(regla.userAgent)}</strong><br>
                    <small class="text-success">
                        ${regla.disallow ? `Disallow: ${escapeHtml(regla.disallow)}<br>` : ''}
                        ${regla.allow ? `Allow: ${escapeHtml(regla.allow)}<br>` : ''}
                        ${regla.sitemap ? `Sitemap: ${escapeHtml(regla.sitemap)}` : ''}
                    </small>
                </div>
                <button class="btn btn-sm btn-outline-danger" aria-label="Eliminar esta regla de la lista" data-action="eliminarReglaRobots" data-index="${index}">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function eliminarReglaRobots(indice) {
    reglasRobots.splice(indice, 1);
    actualizarListaRobots();
    mostrarToast('Regla eliminada', 'success');
}

function cargarPlantillaRobots(tipo) {
    reglasRobots = [];

    switch (tipo) {
        case 'allow':
            reglasRobots.push({
                userAgent: '*',
                disallow: '',
                allow: '/',
                sitemap: 'https://ejemplo.com/sitemap.xml'
            });
            break;
        case 'admin':
            reglasRobots.push({
                userAgent: '*',
                disallow: '/admin/',
                allow: '',
                sitemap: 'https://ejemplo.com/sitemap.xml'
            });
            reglasRobots.push({
                userAgent: '*',
                disallow: '/wp-admin/',
                allow: '',
                sitemap: ''
            });
            break;
        case 'private':
            reglasRobots.push({
                userAgent: '*',
                disallow: '/',
                allow: '',
                sitemap: ''
            });
            break;
    }

    actualizarListaRobots();
    mostrarToast(`Plantilla "${tipo}" cargada`, 'success');
}

function generarRobots() {
    if (reglasRobots.length === 0) {
        mostrarToast('Debes añadir al menos una regla', 'error');
        return;
    }

    const grupos = new Map();
    const mapas = new Set();
    reglasRobots.forEach(r => {
        if (!grupos.has(r.userAgent)) grupos.set(r.userAgent, new Set());
        if (r.disallow) grupos.get(r.userAgent).add(`Disallow: ${r.disallow}`);
        if (r.allow) grupos.get(r.userAgent).add(`Allow: ${r.allow}`);
        if (r.sitemap) mapas.add(r.sitemap);
    });
    let contenidoRobots = [...grupos].map(([agente, reglas]) => `User-agent: ${agente}\n${[...reglas].join('\n')}`).join('\n\n');
    contenidoRobots += '\n\n' + [...mapas].map(u => `Sitemap: ${u}`).join('\n');

    const elementoSalida = document.getElementById('robotsTxt');
    const seccionSalida = document.getElementById('robotsOutput');

    if (elementoSalida) {
        elementoSalida.value = contenidoRobots.trim();
    }

    if (seccionSalida) {
        seccionSalida.hidden = false;
        document.getElementById('robotsTxt').focus();
    }

    mostrarToast('Robots.txt generado correctamente', 'success');
}

function descargarRobots() {
    const textarea = document.getElementById('robotsTxt');
    if (!textarea || !textarea.value) {
        mostrarToast('Primero genera el robots.txt', 'error');
        return;
    }

    descargarArchivo(textarea.value, 'robots.txt', 'text/plain');
    mostrarToast('Robots.txt descargado', 'success');
}

// Función para escapar caracteres HTML para evitar inyecciones y asegurar la correcta visualización

document.getElementById('robotsForm').addEventListener('submit', event => {
    event.preventDefault();
    agregarReglaRobots();
});
enlazarAcciones({
    cargarPlantillaRobots: button => cargarPlantillaRobots(button.dataset.template),
    generarRobots: () => generarRobots(),
    descargarRobots: () => descargarRobots(),
    copiarRobots: () => copiarResultado('robotsTxt'),
    eliminarReglaRobots: button => eliminarReglaRobots(Number(button.dataset.index))
});
