<?php
declare(strict_types=1);

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function resultado(int $codigo, array $datos): void {
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    header('Allow: GET');
    resultado(405, ['error' => 'La consulta del taller solo admite lectura.']);
}
$recurso = $_GET['recurso'] ?? '';
$slug = $_GET['slug'] ?? null;
if (!in_array($recurso, ['servicios', 'horarios'], true) ||
    ($slug !== null && ($recurso !== 'servicios' || !is_string($slug) || !preg_match('/\A[a-z0-9-]{1,60}\z/', $slug)))) {
    resultado(400, ['error' => 'La consulta no corresponde a una página del taller.']);
}
try {
    $archivo = dirname(__DIR__, 2) . '/taller-bicis.private.php';
    if (!is_file($archivo)) {
        resultado(503, ['error' => 'Falta la conexión local. Revisa el paso de configuración privada de la práctica WAMP.']);
    }
    $config = require $archivo;
    if (($config['user'] ?? '') !== 'taller_lector') {
        resultado(503, ['error' => 'Revisa el usuario de lectura de la copia local.']);
    }
    $db = new PDO($config['dsn'], $config['user'], $config['password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    if ($recurso === 'horarios') {
        $filas = $db->query('SELECT dia, nombre, apertura, cierre FROM taller_horarios ORDER BY dia')->fetchAll();
    } else {
        $sql = 'SELECT slug, nombre, categoria, descripcion, precio_centimos, minutos FROM taller_servicios';
        $consulta = $db->prepare($sql . ($slug === null ? ' ORDER BY nombre' : ' WHERE slug = ?'));
        $consulta->execute($slug === null ? [] : [$slug]);
        $filas = $consulta->fetchAll();
    }
    resultado(200, ['origen' => 'mysql', 'filas' => $filas]);
} catch (Throwable $error) {
    resultado(503, ['error' => 'No se ha podido leer MySQL. Comprueba el servicio, el puerto, la contraseña y los permisos de taller_lector.']);
}

