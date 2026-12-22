const { readFile } = require('node:fs/promises');

const RUTA_CLAVE_PUBLICA =
    process.env.JWT_PUBLIC_KEY_PATH ||
    '/run/secrets/albergue-jwt/public.pem';

const EMISOR = 'albergue-yurua-recepcion';
const DESTINATARIO = 'albergue-yurua-servicios';
// Endpoint de Recepcion que verifica el estado actual de la cuenta.
const RECEPCION_PERFIL_URL = process.env.RECEPCION_PERFIL_URL;
const ROLES_VALIDOS = [
    'ALBERGADO',
    'ADMINISTRADOR',
    'COCINA',
    'OPERADOR_APOYO'
];

let verificadorPromise = null;

// Cargar la clave pública y la biblioteca JWT.
async function obtenerVerificador() {
    if (!verificadorPromise) {
        verificadorPromise = (async () => {
            const { jwtVerify, importSPKI } = await import('jose');

            const pem = await readFile(
                RUTA_CLAVE_PUBLICA,
                'utf8'
            );

            const clavePublica = await importSPKI(
                pem,
                'RS256'
            );

            return { jwtVerify, clavePublica };
        })();
    }

    return verificadorPromise;
}

// Middleware de autenticación y autorización por roles.
function autorizarRoles(...rolesPermitidos) {
    return async (req, res, next) => {
        const autorizacion = req.headers.authorization;

        const coincidencia =
            typeof autorizacion === 'string'
                ? /^Bearer\s+(\S+)$/i.exec(autorizacion)
                : null;

        if (!coincidencia) {
            return res.status(401).json({
                status: 'error',
                message: 'Token de autenticación requerido.'
            });
        }

        let verificador;

        try {
            verificador = await obtenerVerificador();
        } catch (error) {
            console.error(
                'No se pudo inicializar la verificación JWT:',
                error.message
            );

            return res.status(503).json({
                status: 'error',
                message: 'Servicio de autenticación no disponible.'
            });
        }

        try {
            const { payload } = await verificador.jwtVerify(
                coincidencia[1],
                verificador.clavePublica,
                {
                    issuer: EMISOR,
                    audience: DESTINATARIO,
                    algorithms: ['RS256'],
                    requiredClaims: [
                        'sub',
                        'iat',
                        'nbf',
                        'exp',
                        'jti',
                        'rol'
                    ]
                }
            );

            const datosValidos =
                typeof payload.sub === 'string' &&
                /^[1-9]\d*$/.test(payload.sub) &&
                Number.isSafeInteger(payload.iat) &&
                Number.isSafeInteger(payload.nbf) &&
                Number.isSafeInteger(payload.exp) &&
                payload.exp > payload.iat &&
                payload.exp - payload.iat <= 900 &&
                payload.nbf <= payload.exp &&
                typeof payload.jti === 'string' &&
                payload.jti.length > 0 &&
                ROLES_VALIDOS.includes(payload.rol);

            if (!datosValidos) {
                return res.status(401).json({
                    status: 'error',
                    message: 'Token con datos inválidos.'
                });
            }

            // Verificar el estado actual de la cuenta en Recepcion.
            if (!RECEPCION_PERFIL_URL) {
                return res.status(503).json({
                    status: 'error',
                    message: 'Validacion de cuentas no configurada.'
                });
            }

            let respuestaPerfil;

            try {
                respuestaPerfil = await fetch(
                    RECEPCION_PERFIL_URL,
                    {
                        method: 'GET',
                        headers: {
                        Authorization: `Bearer ${coincidencia[1]}`,
                        Accept: 'application/json'
                            },
                        redirect: 'error',
                        signal: AbortSignal.timeout(5000)
                        }
                    );
            } catch (error) {
                console.error(
                    'No se pudo consultar el estado de la cuenta:',
                    error.message
                );

                return res.status(503).json({
                    status: 'error',
                    message: 'No se pudo verificar el estado de la cuenta.'
                });
            }

            // Recepcion rechaza cuentas bloqueadas o tokens revocados.
            if (
                respuestaPerfil.status === 401 ||
                respuestaPerfil.status === 403
            ) {
                return res.status(401).json({
                    status: 'error',
                    message: 'Cuenta o token no autorizado.'
                });
            }

            if (!respuestaPerfil.ok) {
                return res.status(503).json({
                    status: 'error',
                    message: 'Servicio de validacion no disponible.'
                });
            }

            let perfil;

            try {
                perfil = await respuestaPerfil.json();
            } catch (error) {
                return res.status(503).json({
                    status: 'error',
                    message: 'Respuesta de validacion incorrecta.'
                });
            }

            // Impedir aceptar una identidad o rol diferente al JWT.
            const cuentaValida =
                perfil?.status === 'success' &&
                perfil.usuario?.estado_cuenta === 'ACTIVO' &&
                String(perfil.usuario?.id_usuario) === payload.sub &&
                perfil.usuario?.rol === payload.rol;

            if (!cuentaValida) {
                return res.status(401).json({
                    status: 'error',
                    message: 'Identidad o cuenta no autorizada.'
                });
            }

            req.usuario = {
                id_usuario: payload.sub,
                rol: payload.rol
            };

            if (
                rolesPermitidos.length > 0 &&
                !rolesPermitidos.includes(payload.rol)
            ) {
                return res.status(403).json({
                    status: 'error',
                    message: 'No tiene permisos para esta operación.'
                });
            }

            next();

        } catch (error) {
            return res.status(401).json({
                status: 'error',
                message: 'Token no válido o expirado.'
            });
        }
    };
}

module.exports = { autorizarRoles };
