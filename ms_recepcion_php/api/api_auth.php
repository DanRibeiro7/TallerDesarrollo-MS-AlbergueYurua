<?php
// API de autenticacion - Sistema Albergue Yurua

header('Access-Control-Allow-Origin: http://localhost:4200');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function responderAuth($codigo, $estado, $mensaje, $extra = array()) {
    http_response_code($codigo);

    echo json_encode(
        array_merge(
            array(
                'status' => $estado,
                'message' => $mensaje
            ),
            $extra
        ),
        JSON_UNESCAPED_UNICODE
    );

    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST, OPTIONS');
    responderAuth(405, 'error', 'Metodo HTTP no permitido.');
}

$accion = isset($_GET['accion'])
    ? trim($_GET['accion'])
    : '';

if (!in_array($accion, array('registrar', 'login'), true)) {
    responderAuth(400, 'error', 'Accion no valida.');
}

// Los endpoints se implementaran en los siguientes pasos.


if ($accion === 'login') {

    $datos = json_decode(file_get_contents('php://input'));

    if (!is_object($datos)) {
        responderAuth(400, 'error', 'Debe enviar un JSON valido.');
    }

    $login = isset($datos->identificador_login)
        && is_string($datos->identificador_login)
        ? trim($datos->identificador_login)
        : '';

    $password = isset($datos->password)
        && is_string($datos->password)
        ? $datos->password
        : '';

    if ($login === '' || $password === '') {
        responderAuth(
            400,
            'error',
            'Usuario y contrasena son obligatorios.'
        );
    }

    require_once __DIR__ . '/../config/conexion.php';

    try {
        $db = (new Conexion())->obtenerConexion();

        $sql = "SELECT id_usuario, identificador_login,
                       password_hash, rol, estado_cuenta,
                       id_albergado
                FROM usuarios
                WHERE identificador_login = ?
                LIMIT 1";

        $st = $db->prepare($sql);
        $st->execute(array($login));

        $usuario = $st->fetch(PDO::FETCH_ASSOC);

        if (
            !$usuario ||
            !password_verify($password, $usuario['password_hash'])
        ) {
            responderAuth(
                401,
                'error',
                'Credenciales incorrectas.'
            );
        }

        if ($usuario['estado_cuenta'] !== 'ACTIVO') {
            responderAuth(
                403,
                'error',
                'La cuenta no esta habilitada.'
            );
        }

        // Generar JWT despues de verificar credenciales
        // y comprobar que la cuenta esta activa.
        require_once __DIR__ . '/../vendor/autoload.php';

        $rutaClave = '/run/secrets/albergue-jwt/private.pem';
        $clavePrivada = file_get_contents($rutaClave);

        if ($clavePrivada === false) {
            throw new RuntimeException(
                'No se pudo cargar la clave privada JWT.'
            );
        }

        $ahora = time();
        $duracion = 15 * 60; // 15 minutos

        $payload = array(
            'iss' => 'albergue-yurua-recepcion',
            'aud' => 'albergue-yurua-servicios',
            'sub' => (string)$usuario['id_usuario'],
            'iat' => $ahora,
            'nbf' => $ahora,
            'exp' => $ahora + $duracion,
            'jti' => bin2hex(random_bytes(16)),
            'rol' => $usuario['rol']
        );

        $token = \Firebase\JWT\JWT::encode(
            $payload,
            $clavePrivada,
            'RS256'
        );

        responderAuth(
            200,
            'success',
            'Inicio de sesion correcto.',
            array(
                'token_type' => 'Bearer',
                'access_token' => $token,
                'expires_in' => $duracion,
                'usuario' => array(
                    'id_usuario' => (int)$usuario['id_usuario'],
                    'identificador_login' => $usuario['identificador_login'],
                    'rol' => $usuario['rol']
                )
            )
        );


    } catch (Throwable $e) {
        error_log('Error interno en inicio de sesion.');

        responderAuth(
            500,
            'error',
            'No se pudo procesar el inicio de sesion.'
        );
    }
}


// Registro publico: solamente cuentas de ALBERGADO.
$datos = json_decode(file_get_contents('php://input'));

if (!is_object($datos)) {
    responderAuth(400, 'error', 'Debe enviar un JSON valido.');
}

// El cliente no puede asignarse privilegios ni vincular
// directamente su cuenta con un albergado existente.
$camposProhibidos = array(
    'rol',
    'id_albergado',
    'id_usuario',
    'estado_cuenta'
);

foreach ($camposProhibidos as $campo) {
    if (property_exists($datos, $campo)) {
        responderAuth(
            400,
            'error',
            'La solicitud contiene campos no permitidos.'
        );
    }
}

$login = isset($datos->identificador_login)
    && is_string($datos->identificador_login)
    ? trim($datos->identificador_login)
    : '';

$password = isset($datos->password)
    && is_string($datos->password)
    ? $datos->password
    : '';

if (!preg_match('/^[a-zA-Z0-9._-]{4,50}$/D', $login)) {
    responderAuth(
        400,
        'error',
        'El usuario debe tener entre 4 y 50 caracteres permitidos.'
    );
}

if (strlen($password) < 12 || strlen($password) > 72) {
    responderAuth(
        400,
        'error',
        'La contrasena debe tener entre 12 y 72 bytes.'
    );
}

require_once __DIR__ . '/../config/conexion.php';

try {
    $db = (new Conexion())->obtenerConexion();

    $hash = password_hash($password, PASSWORD_DEFAULT);

    if ($hash === false) {
        throw new RuntimeException('No se pudo generar el hash.');
    }

    $sql = "INSERT INTO usuarios
            (identificador_login, password_hash, rol,
             estado_cuenta, id_albergado)
            VALUES (?, ?, 'ALBERGADO', 'ACTIVO', NULL)";

    $st = $db->prepare($sql);
    $st->execute(array($login, $hash));

    responderAuth(
        201,
        'success',
        'Cuenta creada correctamente.',
        array(
            'id_usuario' => (int)$db->lastInsertId(),
            'identificador_login' => $login,
            'rol' => 'ALBERGADO'
        )
    );

} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        responderAuth(
            409,
            'error',
            'El identificador ya esta registrado.'
        );
    }

    error_log('Error de base de datos en registro de usuario.');
    responderAuth(500, 'error', 'No se pudo crear la cuenta.');

} catch (Throwable $e) {
    error_log('Error interno en registro de usuario.');
    responderAuth(500, 'error', 'No se pudo crear la cuenta.');
}