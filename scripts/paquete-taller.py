"""Construye el ZIP instalable desde los mismos archivos que usa la guía."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import os
import tempfile

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = 'https://ifcd0110valladolid2025.github.io/guia-publicacion-web/'
CLIENT = ['index.html', 'servicios.html', 'ficha.html', 'horario.html', 'taller.css', 'taller.js']
INSTALL = {
    'web/api/taller.php': 'api/taller.php',
    'mysql/taller.sql': 'sql/taller-mysql.sql',
    'mysql/permisos.sql': 'sql/taller-permisos.sql',
    'taller-bicis.private.ejemplo.php': 'server/taller-config.example.php',
}

def assemble():
    files = {}
    for name in CLIENT:
        data = (ROOT/'ejemplo'/name).read_text(encoding='utf-8')
        if name.endswith('.html'):
            data = data.replace('<script defer src="../js/board-config.js"></script>', '')
            data = data.replace('href="../wamp.html"', 'href="'+PUBLIC+'wamp.html"')
            data = data.replace('href="../index.html"', 'href="'+PUBLIC+'index.html"')
        files['web/'+name] = data.encode('utf-8')
    for dest, source in INSTALL.items():
        files[dest] = (ROOT/source).read_bytes()
    files['EMPEZAR.txt'] = (
        'Taller del barrio · Práctica WAMP\n\n'
        'Extrae todo el ZIP en C:\\practicas\\taller-bicis. La carpeta pública del VirtualHost '
        'taller-bicis.test es web. Abre la práctica de montaje para crear la base MySQL, '
        'dar permiso de lectura y comprobar un precio:\n'+PUBLIC+'wamp.html\n'
    ).encode('utf-8')
    return files

if __name__ == '__main__':
    target = ROOT/'media/taller-del-barrio.zip'
    files = assemble()
    with tempfile.NamedTemporaryFile(dir=target.parent, delete=False) as f:
        temp = Path(f.name)
    try:
        with ZipFile(temp, 'w') as archive:
            for name, data in sorted(files.items()):
                archive.writestr(ZipInfo(name), data, compress_type=ZIP_DEFLATED)
        os.replace(temp, target)
    finally:
        temp.unlink(missing_ok=True)

