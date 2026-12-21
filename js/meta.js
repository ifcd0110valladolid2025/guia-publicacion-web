function inicializarContadoresCaracteres() {
    const inputTitulo = document.getElementById('metaTitle');
    const inputDesc = document.getElementById('metaDescription');

    if (inputTitulo) {
        inputTitulo.addEventListener('input', function () {
            actualizarContadorCaracteres('titleCount', this.value.length);
        });
    }

    if (inputDesc) {
        inputDesc.addEventListener('input', function () {
            actualizarContadorCaracteres('descCount', this.value.length);
        });
    }
}

function actualizarContadorCaracteres(idElemento, cantidad) {
    const elemento = document.getElementById(idElemento);
    if (elemento) {
        elemento.textContent = cantidad;
    }
}

// Inicializar vista previa de meta
function inicializarVistaPreviaMeta() {
    const entradas = ['metaTitle', 'metaDescription', 'canonicalUrl'];
    entradas.forEach(idInput => {
        const input = document.getElementById(idInput);
        if (input) {
            input.addEventListener('input', actualizarVistaGoogle);
        }
    });
}

function actualizarVistaGoogle() {
    const tituloEl = document.getElementById('metaTitle');
    const descEl = document.getElementById('metaDescription');
    const urlEl = document.getElementById('canonicalUrl');

    const titulo = tituloEl ? tituloEl.value || 'Título de la página' : 'Título de la página';
    const descripcion = descEl ? descEl.value || 'Aquí verás la descripción que escribas.' : 'Aquí verás la descripción que escribas.';
    const url = urlEl ? urlEl.value || 'https://ejemplo.com' : 'https://ejemplo.com';

    const vistaTitulo = document.querySelector('.google-title');
    const vistaDesc = document.querySelector('.google-description');
    const vistaUrl = document.querySelector('.google-url');

    if (vistaTitulo) vistaTitulo.textContent = titulo;
    if (vistaDesc) vistaDesc.textContent = descripcion;
    if (vistaUrl) vistaUrl.textContent = url;
}

// FUNCIONES MAPA DEL SITIO

function generarMeta() {
    const tituloEl = document.getElementById('metaTitle');
    const descEl = document.getElementById('metaDescription');
    const keywordsEl = document.getElementById('metaKeywords');
    const autorEl = document.getElementById('metaAuthor');
    const canonicalUrlEl = document.getElementById('canonicalUrl'); // Nuevo elemento para URL Canónica
    const ogTituloEl = document.getElementById('ogTitle');
    const ogDescEl = document.getElementById('ogDescription');
    const ogImagenEl = document.getElementById('ogImage');
    const ogUrlEl = document.getElementById('ogUrl');
    const twitterCardEl = document.getElementById('twitterCard');
    const twitterTituloEl = document.getElementById('twitterTitle');
    const twitterDescEl = document.getElementById('twitterDescription');

    const titulo = tituloEl ? tituloEl.value : '';
    const canonicalUrl = canonicalUrlEl ? canonicalUrlEl.value : ''; // Valor de la URL Canónica
    const descripcion = descEl ? descEl.value : '';
    const keywords = keywordsEl ? keywordsEl.value : '';
    const autor = autorEl ? autorEl.value : '';
    const ogTitulo = ogTituloEl ? ogTituloEl.value : '';
    const ogDescripcion = ogDescEl ? ogDescEl.value : '';
    const ogImagen = ogImagenEl ? ogImagenEl.value : '';
    const ogUrl = ogUrlEl ? ogUrlEl.value : '';
    const twitterCard = twitterCardEl ? twitterCardEl.value : 'summary';
    const twitterTitulo = twitterTituloEl ? twitterTituloEl.value : '';
    const twitterDescripcion = twitterDescEl ? twitterDescEl.value : '';
    // twitter:image generalmente usa la misma que og:image si no se especifica otra
    const twitterImage = ogImagen;

    if ([canonicalUrl, ogImagen, ogUrl].some(u => u && !validHttpUrl(u))) { mostrarToast('Usa URL absolutas HTTP o HTTPS sin credenciales', 'error'); return; }
    let metaHtml = '\n';

    if (titulo) {
        metaHtml += `<title>${escapeHtml(titulo)}</title>\n`;
    }

    if (canonicalUrl) {
        metaHtml += `    <link rel="canonical" href="${escapeHtml(canonicalUrl)}">\n`;
    }

    if (descripcion) {
        metaHtml += `<meta name="description" content="${escapeHtml(descripcion)}">\n`;
    }

    if (keywords) {
        metaHtml += `<meta name="keywords" content="${escapeHtml(keywords)}">\n`;
    }

    if (autor) {
        metaHtml += `<meta name="author" content="${escapeHtml(autor)}">\n`;
    }

    metaHtml += '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n';
    metaHtml += '<meta charset="UTF-8">\n\n';

    // Open Graph
    if (ogTitulo || ogDescripcion || ogImagen || ogUrl) {
        metaHtml += '\n';
        metaHtml += '<meta property="og:type" content="website">\n';

        if (ogTitulo) {
            metaHtml += `<meta property="og:title" content="${escapeHtml(ogTitulo)}">\n`;
        }

        if (ogDescripcion) {
            metaHtml += `<meta property="og:description" content="${escapeHtml(ogDescripcion)}">\n`;
        }

        if (ogImagen) {
            metaHtml += `<meta property="og:image" content="${escapeHtml(ogImagen)}">\n`;
        }

        if (ogUrl) {
            metaHtml += `<meta property="og:url" content="${escapeHtml(ogUrl)}">\n`;
        }

        metaHtml += '\n';
    }

    // Twitter Cards
    // Se genera la Twitter Card si hay título o descripción o si hay imagen OG (ya que Twitter la usará)
    if (twitterTitulo || twitterDescripcion || twitterImage) {
        metaHtml += '\n';
        metaHtml += `<meta name="twitter:card" content="${escapeHtml(twitterCard)}">\n`;

        if (twitterTitulo) {
            metaHtml += `<meta name="twitter:title" content="${escapeHtml(twitterTitulo)}">\n`;
        }

        if (twitterDescripcion) {
            metaHtml += `<meta name="twitter:description" content="${escapeHtml(twitterDescripcion)}">\n`;
        }

        if (twitterImage) { // Usamos la imagen OG como la imagen de Twitter si está disponible
            metaHtml += `<meta name="twitter:image" content="${escapeHtml(twitterImage)}">\n`;
        }
        // Opcional: Puedes añadir twitter:site si tienes un campo para ello
        // metaHtml += `<meta name="twitter:site" content="@TuUsuarioDeX">\n`;
    }

    const elementoSalida = document.getElementById('metaHtml');
    const seccionSalida = document.getElementById('metaOutput');

    // --- Actualizar Vistas Previas ---

    // Vista Previa Google
    const googleTitleEl = document.querySelector('.google-preview .google-title');
    const googleUrlEl = document.querySelector('.google-preview .google-url');
    const googleDescEl = document.querySelector('.google-preview .google-description');

    if (googleTitleEl) googleTitleEl.textContent = titulo || 'Título de la página';
    // Priorizamos la URL Canónica para la vista previa de Google
    if (googleUrlEl) googleUrlEl.textContent = canonicalUrl || 'https://ejemplo.com/';
    if (googleDescEl) googleDescEl.textContent = descripcion || 'Aquí verás la descripción que escribas.';

    // Vista Previa Open Graph
    const ogPreviewTitleEl = document.getElementById('ogPreviewTitle');
    const ogPreviewDescEl = document.getElementById('ogPreviewDescription');
    const ogPreviewUrlEl = document.getElementById('ogPreviewUrl');
    const ogPreviewImageEl = document.getElementById('ogPreviewImage');

    if (ogPreviewTitleEl) ogPreviewTitleEl.textContent = ogTitulo || titulo || 'Título que propones al compartir';
    if (ogPreviewDescEl) ogPreviewDescEl.textContent = ogDescripcion || descripcion || 'Descripción de Open Graph por defecto que aparecerá en Facebook o LinkedIn.';
    if (ogPreviewUrlEl) ogPreviewUrlEl.textContent = ogUrl || canonicalUrl || 'https://ejemplo.com/';
    // Conserva la URL escrita en el HTML generado, pero evita cargar imágenes HTTP.
    const previewImage = ogImagen && new URL(ogImagen).protocol === 'https:'
        ? ogImagen : 'media/images/publicacion-web.avif';
    if (ogPreviewImageEl) ogPreviewImageEl.src = previewImage;

    // Vista Previa Twitter Card
    const twitterPreviewTitleEl = document.getElementById('twitterPreviewTitle');
    // // Corregido: antes era twitterDescription, debería ser twitterPreviewDescription
    const twitterPreviewImageEl = document.getElementById('twitterPreviewImage');
    const twitterPreviewImageContainerEl = document.getElementById('twitterPreviewImageContainer');
    const twitterPreviewCardEl = document.getElementById('twitterPreview'); // El div contenedor de la previsualización de Twitter Card

    if (twitterPreviewTitleEl) twitterPreviewTitleEl.textContent = twitterTitulo || ogTitulo || titulo || 'Título de la tarjeta en X (antes Twitter)';
    // **CORRECCIÓN**: Usar twitterPreviewDescEl en lugar de twitterPreviewDescEl para actualizar el contenido de la descripción en la vista previa
    const twitterPreviewDescriptionElement = document.getElementById('twitterPreviewDescriptionDisplay');
    if (twitterPreviewDescriptionElement) twitterPreviewDescriptionElement.textContent = twitterDescripcion || ogDescripcion || descripcion || 'Aquí verás el resumen que propongas para la tarjeta en X (antes Twitter).';


    // Actualizar la imagen y el layout según el tipo de tarjeta
    if (twitterPreviewImageEl && twitterPreviewImageContainerEl && twitterPreviewCardEl) {
        // **CORRECCIÓN**: Eliminar la clase 'summary' del contenedor principal de la tarjeta al inicio
        // para resetear su estado antes de aplicar el nuevo.
        twitterPreviewCardEl.classList.remove('summary'); //

        if (twitterCard === 'summary_large_image') {
            twitterPreviewImageEl.src = previewImage;
            // Para 'summary_large_image', la imagen ocupa todo el ancho y el texto va debajo
            // No se necesita añadir ninguna clase especial aquí, ya que el diseño por defecto del CSS es el de large_image.
        } else { // 'summary'
            twitterPreviewImageEl.src = previewImage;
            // Para 'summary', la imagen es pequeña y va junto al texto.
            twitterPreviewCardEl.classList.add('summary'); // Añadir la clase 'summary' al contenedor principal para activar el CSS
        }
    }


    if (elementoSalida) {
        elementoSalida.value = metaHtml;
    }

    if (seccionSalida) {
        seccionSalida.hidden = false;
        document.getElementById('metaHtml').focus();
    }

    mostrarToast('Etiquetas generadas. Puedes leerlas o copiarlas en el bloque de código', 'success');
}

inicializarContadoresCaracteres();
inicializarVistaPreviaMeta();
document.getElementById("metaForm").addEventListener("submit", event => { event.preventDefault(); generarMeta(); });
enlazarAcciones({
    generarMeta: () => generarMeta(),
    copiarMeta: () => copiarResultado('metaHtml')
});
