<?php
// API de perfil autenticado - Sistema Albergue Yurua

header('Access-Control-Allow-Origin: http://localhost:4200');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    header('Allow: GET, OPTIONS');
    http_response_code(405);

    echo json_encode(array(
        'status' => 'error',
        'message' => 'Metodo HTTP no permitido.'
    ));

    exit;
}

// Cargar el middleware de autenticacion.
require_once __DIR__ . '/../middleware/auth.php';

// Exigir un JWT valido y una cuenta activa.
$usuario = requerirAutenticacion();

// Devolver solamente los datos del usuario autenticado.
http_response_code(200);

echo json_encode(array(
    'status' => 'success',
    'message' => 'Perfil consultado correctamente.',
    'usuario' => array(
        'id_usuario' => (int)$usuario['id_usuario'],
        'identificador_login' => $usuario['identificador_login'],
        'rol' => $usuario['rol'],
        'estado_cuenta' => $usuario['estado_cuenta']
    )
), JSON_UNESCAPED_UNICODE);
