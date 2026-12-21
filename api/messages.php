<?php
declare(strict_types=1);

/**
 * API del tablón de mensajes.
 *
 * Expone los endpoints GET y POST para consultar o publicar mensajes del aula.
 * La configuración privada del tablero se carga desde una ruta fuera de la raíz
 * web y nunca se devuelve al cliente en caso de error.
 */

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

/**
 * Emite una respuesta JSON con el código HTTP indicado y finaliza la ejecución.
 *
 * @param int $status Código HTTP de respuesta.
 * @param array $data Datos serializables para devolver en JSON.
 * @return never
 */
function respond(int $status, array $data): never {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}
try {
    /**
     * Validación inicial de método, origen y configuración privada.
     * Si el servidor no tiene la configuración correcta, se rechaza la petición.
     */
    $method = $_SERVER['REQUEST_METHOD'];
    if (!in_array($method, ['GET','POST'], true)) { header('Allow: GET, POST'); respond(405, ['error'=>'Método no permitido.']); }
    // Un único archivo privado en la carpeta PADRE, fuera de la raíz web.
    $path = getenv('BOARD_CONFIG_PATH') ?: dirname(__DIR__, 2) . '/guia-tablon.private.php';
    $real = realpath($path);
    $root = realpath(dirname(__DIR__));
    if (!$real || str_starts_with(strtolower(str_replace('\\','/',$real)), strtolower(str_replace('\\','/',$root)).'/')) respond(503,['error'=>'El tablón WAMP necesita configuración privada fuera de la carpeta web. Consulta la guía de instalación.']);
    $c = require $real;
    if (!is_array($c) || empty($c['user']) || strtolower($c['user']) === 'root' || !filter_var($c['origin'] ?? '', FILTER_VALIDATE_URL)) respond(503,['error'=>'Configuración del tablón no válida. Consúltame.']);
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '' && !hash_equals($c['origin'], $origin)) respond(403,['error'=>'Origen de la solicitud no autorizado.']);
    if (($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') respond(403,['error'=>'Solicitud cruzada no autorizada.']);
    session_name('guia_board');
    session_set_cookie_params(['httponly'=>true,'samesite'=>'Strict','secure'=>str_starts_with($c['origin'],'https://'),'path'=>'/']);
    ini_set('session.use_only_cookies','1');
    ini_set('session.use_strict_mode','1');
    if (!session_start()) respond(503,['error'=>'No se ha podido iniciar la sesión del tablón.']);
    $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
    if ($method === 'POST') {
        if (!hash_equals($c['origin'],$origin) || !hash_equals($_SESSION['csrf'], $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '')) respond(403,['error'=>'Sesión caducada o solicitud no autorizada. Actualiza los mensajes.']);
        $type = trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '', 2)[0]);
        if (strcasecmp($type, 'application/json') !== 0) respond(415,['error'=>'Se requiere JSON.']);
        $raw = file_get_contents('php://input', false, null, 0, 4097);
        if (strlen($raw) > 4096) respond(413,['error'=>'Solicitud demasiado grande.']);
        try { $input = json_decode($raw,true,8,JSON_THROW_ON_ERROR); } catch (JsonException $e) { respond(400,['error'=>'JSON no válido.']); }
        $alias = is_string($input['alias'] ?? null) ? trim($input['alias']) : '';
        $message = is_string($input['message'] ?? null) ? trim($input['message']) : '';
        if (preg_match('/^\s*$/u',$alias) || preg_match('/^\s*$/u',$message) || mb_strlen($alias,'UTF-8') > 40 || mb_strlen($message,'UTF-8') > 500 || preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u',$alias.$message)) respond(422,['error'=>'Alias de 1 a 40 caracteres y mensaje de 1 a 500, sin caracteres de control.']);
        if (microtime(true) - ($_SESSION['last_post'] ?? 0) < 10) respond(429,['error'=>'Espera diez segundos entre mensajes de esta sesión.']);
    }
    $pdo = new PDO($c['dsn'],$c['user'],$c['password'],[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
    $pdo->exec("SET time_zone = '+00:00'");
    if ($method === 'POST') {
        $pdo->beginTransaction();
        // Todos los escritores bloquean la misma fila ANTES de insertar y podar.
        $state = $pdo->query('SELECT window_start, attempts FROM board_lock WHERE id=1 FOR UPDATE')->fetch(PDO::FETCH_ASSOC);
        if (!$state) throw new RuntimeException('missing lock');
        if (strtotime($state['window_start'].' UTC') < time()-60) $pdo->exec('UPDATE board_lock SET window_start=UTC_TIMESTAMP(), attempts=0 WHERE id=1');
        elseif ((int)$state['attempts'] >= 60) { $pdo->rollBack(); respond(429,['error'=>'Límite del aula alcanzado. Espera un minuto y actualiza.']); }
        $pdo->exec('UPDATE board_lock SET attempts=attempts+1 WHERE id=1');
        $q=$pdo->prepare('INSERT INTO board_messages (alias,message) VALUES (?,?)'); $q->execute([$alias,$message]);
        $ids=$pdo->query('SELECT id FROM board_messages ORDER BY id DESC LIMIT 10')->fetchAll(PDO::FETCH_COLUMN);
        $q=$pdo->prepare('DELETE FROM board_messages WHERE id < ?'); $q->execute([min($ids)]);
        $pdo->commit(); $_SESSION['last_post']=microtime(true);
    }
    $messages=$pdo->query("SELECT id,alias,message,DATE_FORMAT(created_at,'%Y-%m-%dT%H:%i:%s.%fZ') AS created_at FROM board_messages ORDER BY id DESC LIMIT 10")->fetchAll(PDO::FETCH_ASSOC);
    respond($method==='POST'?201:200,['messages'=>$messages,'csrf'=>$_SESSION['csrf']]);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    // No se registran mensajes, credenciales, DSN ni trazas del alumnado.
    respond(503,['error'=>'No se puede acceder a la base de datos. Comprueba el servicio, el puerto y la configuración privada conmigo.']);
}
