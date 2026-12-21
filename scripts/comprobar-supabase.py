"""Comprueba las lecturas públicas del taller sin escribir en la base de datos."""

import http.client
import json
import re
import sys
import time
from pathlib import Path

HOST = "bxzusrujgwfvzbvhcvmb.supabase.co"
CONFIG = Path(__file__).resolve().parents[1] / "js" / "board-config.js"


def comprobar(tabla, campo, clave):
    ruta = f"/rest/v1/taller_{tabla}?select={campo},nombre&limit=1"
    for intento in range(3):
        conexion = http.client.HTTPSConnection(HOST, timeout=12)
        try:
            conexion.request("GET", ruta, headers={"apikey": clave})
            respuesta = conexion.getresponse()
            estado = respuesta.status
            if estado == 200:
                filas = json.loads(respuesta.read(8192))
                if (isinstance(filas, list) and len(filas) == 1
                        and isinstance(filas[0], dict) and filas[0].get(campo) is not None
                        and isinstance(filas[0].get("nombre"), str) and filas[0]["nombre"].strip()):
                    print(f"{tabla}: lectura correcta (HTTP 200).")
                    return True
                error = "sin registros visibles o formato inesperado"
                break
            error = f"HTTP {estado}"
            if estado not in (408, 429) and estado < 500:
                break
        except (OSError, http.client.HTTPException):
            error = "fallo de conexión o tiempo de espera agotado"
        except ValueError:
            error = "respuesta JSON no válida"
            break
        finally:
            conexion.close()
        if intento < 2:
            time.sleep(5 * (intento + 1))
    print(f"::error::{tabla}: {error}.")
    return False


def main():
    # Leer solo la clave publicable del proyecto previsto, sin ejecutar JavaScript.
    config = CONFIG.read_text(encoding="utf-8")
    coincidencia = re.search(
        rf"""url:\s*['"]https://{re.escape(HOST)}['"],\s*publicKey:\s*['"](sb_publishable_[\w-]+)['"]""",
        config,
    )
    if not coincidencia:
        sys.exit("Revisa el proyecto y la clave publicable en js/board-config.js.")
    clave = coincidencia.group(1)
    servicios = comprobar("servicios", "slug", clave)
    horarios = comprobar("horarios", "dia", clave)
    return 0 if servicios and horarios else 1


if __name__ == "__main__":
    sys.exit(main())
