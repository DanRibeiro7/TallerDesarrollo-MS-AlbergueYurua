<?php
// Autenticacion entre microservicios - Albergue Yurua
// Compatible con PHP 7.3

function errorServicio($codigo, $mensaje) {
    http_response_code($codigo);

    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');

    echo json_encode(array(
        'status' => 'error',
        'message' => $mensaje
    ), JSON_UNESCAPED_UNICODE);

    exit;
}

function requerirTokenSincronizacion() {

    // Credencial enviada en la cabecera X-Service-Token.
    $tokenRecibido = isset($_SERVER['HTTP_X_SERVICE_TOKEN'])
        ? $_SERVER['HTTP_X_SERVICE_TOKEN']
        : '';

    if (!is_string($tokenRecibido) || $tokenRecibido === '') {
        errorServicio(401, 'Credencial de servicio requerida.');
    }

    // Archivos montados como secretos de solo lectura.
    $servicios = array(
        'COMEDOR' => '/run/secrets/albergue-sync/comedor.token',
        'PORTERIA' => '/run/secrets/albergue-sync/porteria.token'
    );

    $servicioAutorizado = null;

    foreach ($servicios as $nombre => $ruta) {

        if (!is_readable($ruta)) {
            error_log('Credencial de sincronizacion no disponible.');
            errorServicio(503, 'Autenticacion de servicio no disponible.');
        }

        $contenido = file_get_contents($ruta);

        if ($contenido === false) {
            errorServicio(503, 'Autenticacion de servicio no disponible.');
        }

        $tokenPermitido = trim($contenido);

        if (strlen($tokenPermitido) < 32) {
            error_log('Credencial de sincronizacion invalida.');
            errorServicio(503, 'Autenticacion de servicio no disponible.');
        }

        if (hash_equals($tokenPermitido, $tokenRecibido)) {
            $servicioAutorizado = $nombre;
        }
    }

    if ($servicioAutorizado === null) {
        errorServicio(401, 'Credencial de servicio no valida.');
    }

    return $servicioAutorizado;
}
