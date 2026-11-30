let urlsMapaSitio = [];

function agregarUrlMapaSitio() {
    const inputUrl = document.getElementById('sitemapUrl');
    const selectPrioridad = document.getElementById('sitemapPriority');
    const selectFrecuencia = document.getElementById('sitemapFreq');
    const inputFecha = document.getElementById('sitemapDate');

    if (!inputUrl || !selectPrioridad || !selectFrecuencia || !inputFecha) {
        mostrarToast('Error: No se pueden encontrar los campos del formulario', 'error');
        return;
    }

    const url = inputUrl.value.trim();
    const prioridad = selectPrioridad.value;
    const frecuencia = selectFrecuencia.value;
    const fecha = inputFecha.value;

    if (!validHttpUrl(url) || (urlsMapaSitio.length && new URL(url).origin !== new URL(urlsMapaSitio[0].url).origin)) {
        mostrarToast('Usa URL HTTP o HTTPS de un único sitio', 'error');
        return;
    }

    if (fecha && (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || fecha > new Date().toISOString().slice(0,10))) { mostrarToast('Usa una fecha real, no futura', 'error'); return; }
    // Comprobar duplicados
    if (urlsMapaSitio.some(item => item.url === url)) {
        mostrarToast('Esta URL ya ha sido añadida', 'error');
        return;
    }

    urlsMapaSitio.push({
        url: url,
        priority: prioridad,
        changefreq: frecuencia,
        lastmod: fecha
    });

    // Reiniciar formulario
    inputUrl.value = '';
    selectPrioridad.value = '0.8';
    selectFrecuencia.value = 'weekly';
    inputFecha.value = '';

    actualizarListaMapaSitio();
    mostrarToast('URL añadida correctamente', 'success');
}

function actualizarListaMapaSitio() {
    const elementoLista = document.getElementById('sitemapList');
    const elementoCantidad = document.getElementById('sitemapCount');

    if (!elementoLista || !elementoCantidad) return;

    elementoCantidad.textContent = urlsMapaSitio.length;

    if (urlsMapaSitio.length === 0) {
        elementoLista.innerHTML = '<p class="text-muted">No hay URLs añadidas</p>';
        return;
    }

    elementoLista.innerHTML = urlsMapaSitio.map((item, index) => `
        <div class="sitemap-item p-2 mb-2 border rounded">
            <div class="d-flex justify-content-between align-items-start">
                <div>
                    <strong class="text-primary">${escapeHtml(item.url)}</strong><br>
                    <small class="text-muted">
                        Prioridad: ${escapeXml(String(item.priority))} | 
                        Frecuencia: ${escapeXml(String(item.changefreq))} | 
                        Modificado: ${escapeXml(String(item.lastmod))}
                    </small>
                </div>
                <button class="btn btn-sm btn-outline-danger" aria-label="Eliminar esta dirección de la lista" data-action="eliminarUrlMapaSitio" data-index="${index}">
                    <i class="bi bi-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function eliminarUrlMapaSitio(indice) {
    urlsMapaSitio.splice(indice, 1);
    actualizarListaMapaSitio();
    mostrarToast('URL eliminada', 'success');
}

function cargarEjemplosMapaSitio() {
    urlsMapaSitio = ['index.html', 'horario.html'].map(nombre => ({
        url: 'http://guia-publicacion-web/ejemplo/' + nombre,
        priority: '0.8',
        changefreq: 'monthly',
        lastmod: ''
    }));
    actualizarListaMapaSitio();
    mostrarToast('Ya tienes dos direcciones de práctica. Pulsa Generar sitemap para ver el archivo XML.', 'success');
}

function generarMapaSitio() {
    if (urlsMapaSitio.length === 0) {
        mostrarToast('Debes añadir al menos una URL', 'error');
        return;
    }

    const declaracionXml = '<?xml version="1.0" encoding="UTF-8"?>';
    const aperturaUrlset = '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">';
    const cierreUrlset = '</urlset>';

    const entradasUrl = urlsMapaSitio.map(item => {
        return `  <url>
    <loc>${escapeXml(item.url)}</loc>
    ${item.lastmod ? `<lastmod>${escapeXml(item.lastmod)}</lastmod>` : ''}
    <changefreq>${escapeXml(String(item.changefreq))}</changefreq>
    <priority>${escapeXml(String(item.priority))}</priority>
  </url>`;
    }).join('\n');

    const sitemapXml = `${declaracionXml}
${aperturaUrlset}
${entradasUrl}
${cierreUrlset}`;

    const elementoSalida = document.getElementById('sitemapXml');
    const seccionSalida = document.getElementById('sitemapOutput');

    if (elementoSalida) {
        elementoSalida.value = sitemapXml;
    }

    if (seccionSalida) {
        seccionSalida.hidden = false;
        document.getElementById('sitemapXml').focus();
    }

    mostrarToast('Sitemap generado correctamente', 'success');
}

function descargarMapaSitio() {
    const textarea = document.getElementById('sitemapXml');
    if (!textarea || !textarea.value) {
        mostrarToast('Primero genera el sitemap', 'error');
        return;
    }

    descargarArchivo(textarea.value, 'sitemap.xml', 'application/xml');
    mostrarToast('Sitemap descargado', 'success');
}

// FUNCIONES ROBOTS.TXT

document.getElementById('sitemapForm').addEventListener('submit', event => {
    event.preventDefault();
    agregarUrlMapaSitio();
});
enlazarAcciones({
    cargarEjemplosMapaSitio: () => cargarEjemplosMapaSitio(),
    generarMapaSitio: () => generarMapaSitio(),
    descargarMapaSitio: () => descargarMapaSitio(),
    copiarMapaSitio: () => copiarResultado('sitemapXml'),
    eliminarUrlMapaSitio: button => eliminarUrlMapaSitio(Number(button.dataset.index))
});
