<?php
// Middleware JWT - Sistema Albergue Yurua

require_once __DIR__ . '/../vendor/autoload.php';
require_once __DIR__ . '/../config/conexion.php';

use Firebase\JWT\JWT;
use Firebase\JWT\Key;

function errorAutenticacion($codigo, $mensaje) {
    http_response_code($codigo);
    header('Content-Type: application/json; charset=utf-8');

    echo json_encode(array(
        'status' => 'error',
        'message' => $mensaje
    ), JSON_UNESCAPED_UNICODE);

    exit;
}

function requerirAutenticacion($rolesPermitidos = array()) {

    $autorizacion = isset($_SERVER['HTTP_AUTHORIZATION'])
        ? $_SERVER['HTTP_AUTHORIZATION']
        : '';

    if (!preg_match('/^Bearer\s+(\S+)$/i', $autorizacion, $coincidencias)) {
        errorAutenticacion(401, 'Token de acceso requerido.');
    }

    try {
        $rutaPublica = '/run/secrets/albergue-jwt/public.pem';
        $clavePublica = file_get_contents($rutaPublica);

        if ($clavePublica === false) {
            throw new RuntimeException('Clave publica no disponible.');
        }

        $datos = JWT::decode(
            $coincidencias[1],
            new Key($clavePublica, 'RS256')
        );

        if (
            !isset($datos->iss, $datos->aud, $datos->sub,
                    $datos->iat, $datos->nbf, $datos->exp,
                    $datos->jti, $datos->rol) ||
            $datos->iss !== 'albergue-yurua-recepcion' ||
            $datos->aud !== 'albergue-yurua-servicios' ||
            !is_string($datos->sub) ||
            !preg_match('/^[1-9][0-9]*$/D', $datos->sub) ||
            !is_int($datos->iat) ||
            !is_int($datos->nbf) ||
            !is_int($datos->exp) ||
            !is_string($datos->jti) ||
            !is_string($datos->rol) ||
            $datos->exp <= time() ||
            $datos->iat > time() ||
            $datos->nbf > time() ||
            $datos->exp - $datos->iat > 900
        ) {
            errorAutenticacion(401, 'Token no valido.');
        }

    } catch (Throwable $e) {
        errorAutenticacion(401, 'Token no valido o expirado.');
    }

    try {
        $db = (new Conexion())->obtenerConexion();

        $st = $db->prepare(
            'SELECT id_usuario, identificador_login,
                    rol, estado_cuenta, id_albergado
             FROM usuarios
             WHERE id_usuario = ?
             LIMIT 1'
        );

        $st->execute(array($datos->sub));
        $usuario = $st->fetch(PDO::FETCH_ASSOC);

    } catch (Throwable $e) {
        error_log('Error consultando usuario autenticado.');
        errorAutenticacion(500, 'Error al verificar la cuenta.');
    }

    if (
        !$usuario ||
        $usuario['estado_cuenta'] !== 'ACTIVO' ||
        $usuario['rol'] !== $datos->rol
    ) {
        errorAutenticacion(401, 'Cuenta o token no autorizado.');
    }

    if (
        !empty($rolesPermitidos) &&
        !in_array($usuario['rol'], $rolesPermitidos, true)
    ) {
        errorAutenticacion(403, 'No tiene permisos para esta operacion.');
    }

    return $usuario;
}
