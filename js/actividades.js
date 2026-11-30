const casillas = Array.from(document.querySelectorAll('.activity input[type="checkbox"]'));
const clave = 'mf0952-practicas';
function actualizar() {
    const marcadas = casillas.filter(casilla => casilla.checked).map(casilla => casilla.id);
    document.getElementById('completedCount').textContent = marcadas.length;
    document.getElementById('progressBar').value = marcadas.length;
    try { sessionStorage.setItem(clave, JSON.stringify(marcadas)); } catch {}
}
try {
    const guardadas = JSON.parse(sessionStorage.getItem(clave) || '[]');
    if (Array.isArray(guardadas)) casillas.forEach(casilla => { casilla.checked = guardadas.includes(casilla.id); });
} catch {}
casillas.forEach(casilla => casilla.addEventListener('change', actualizar));
actualizar();
