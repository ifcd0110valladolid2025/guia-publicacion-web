"""Comprobaciones sin red ni credenciales sobre el artefacto de Pages."""
import re
import runpy
from html.parser import HTMLParser
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
SECRET = re.compile(rb'sb_secret_[\w-]{15,}|gh[pousr]_[\w]{30,}|github_pat_[\w]{40,}|'
                    rb'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|AKIA[A-Z0-9]{16}|'
                    rb'eyJ[\w-]+\.[\w-]{20,}\.[\w-]{20,}')


def check(ok, message):
    if not ok:
        raise SystemExit(message)


class Page(HTMLParser):
    policy = ''

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'meta' and a.get('http-equiv', '').lower() == 'content-security-policy':
            self.policy = a.get('content', '')
        check(not any(k.startswith('on') for k in a), 'Evento HTML en línea')
        if tag == 'script' and a.get('type') != 'application/ld+json':
            check(bool(self.policy) and a.get('src'), 'Script sin política previa o en línea')


def main():
    check((DIST / 'index.html').is_file(), 'Falta la portada')
    for path in DIST.rglob('*'):
        check(not path.is_symlink(), 'Enlace simbólico en el artefacto')
        if path.is_dir() or path.suffix == '.zip':
            continue
        check(not SECRET.search(path.read_bytes()), f'Posible credencial en {path.name}')
        if path.suffix == '.html':
            page = Page()
            page.feed(path.read_text(encoding='utf-8'))
            csp = page.policy.lower()
            check(all(x in csp.split('; ') for x in ("default-src 'self'", "object-src 'none'", "base-uri 'none'"))
                  and 'unsafe-inline' not in csp and 'unsafe-eval' not in csp,
                  f'Revisar CSP de {path.name}')
    expected = runpy.run_path(str(ROOT / 'scripts/paquete-taller.py'))['assemble']()
    with ZipFile(DIST / 'media/taller-del-barrio.zip') as archive:
        check(sorted(archive.namelist()) == sorted(expected), 'Contenido inesperado en el ZIP')
        for name, source in expected.items():
            data = archive.read(name)
            check(not SECRET.search(data), 'Posible credencial en el ZIP')
            check(data.replace(b'\r\n', b'\n') == source.replace(b'\r\n', b'\n'),
                  f'Regenerar el ZIP del taller. Revisar {name}')
    print('Comprobados HTML, CSP, patrones de secretos y contenido del ZIP.')


if __name__ == '__main__':
    main()
