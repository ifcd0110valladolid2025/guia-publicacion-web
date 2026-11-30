function escapeXml(unsafe) {
    return unsafe.replace(/[<>&'"]/g, function (c) {
        switch (c) {
            case '<': return '&lt;';
            case '>': return '&gt;';
            case '&': return '&amp;';
            case '\'': return '&apos;';
            case '"': return '&quot;';
            default: return c;
        }
    });
}

// Función para escapar HTML para evitar inyecciones
function escapeHtml(text) { return escapeXml(String(text)); }

function descargarArchivo(contenido, nombreArchivo, tipoMime) {
    const blob = new Blob([contenido], { type: tipoMime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombreArchivo;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}
function validHttpUrl(value) {
    try { if (/[\s\r\n]/.test(value)) return false; const u = new URL(value); return ['http:', 'https:'].includes(u.protocol) && !!u.hostname && !u.username && !u.password; } catch { return false; }
}
let notificationTimer;
function mostrarToast(message) {
    const status = document.getElementById('toastMessage');
    clearTimeout(notificationTimer);
    status.textContent = message;
    notificationTimer = setTimeout(() => { status.textContent = ''; }, 10000);
}
async function copiarResultado(id) {
    const field = document.getElementById(id);
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(field.value);
        } else {
            field.focus();
            field.select();
            if (!document.execCommand('copy')) throw new Error();
        }
        mostrarToast('Texto copiado. Ya puedes pegarlo en tu archivo de práctica.');
    } catch {
        field.focus();
        field.select();
        mostrarToast('El texto está seleccionado. Pulsa Ctrl+C o usa Copiar en el menú del navegador.');
    }
}
function enlazarAcciones(acciones) {
    document.addEventListener('click', event => {
        const button = event.target.closest('button[data-action]');
        if (button && Object.hasOwn(acciones, button.dataset.action)) acciones[button.dataset.action](button);
    });
}
