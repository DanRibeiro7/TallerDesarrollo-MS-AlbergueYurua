# Seguridad de sincronización entre microservicios

## 1. Objetivo

Proteger la sincronización de datos entre Recepción,
Comedor y Portería del sistema Albergue Yurúa.

## 2. Componentes

- Recepción: PHP y autenticación JWT RS256.
- Comedor: Node.js y MySQL.
- Portería: Java Spring Boot y MySQL.
- Docker Compose: orquestación de servicios.

## 3. Autenticación

Las operaciones administrativas utilizan JWT.

La sincronización entre microservicios utiliza
credenciales privadas enviadas mediante el encabezado:

X-Service-Token

Cada microservicio tiene una credencial diferente.

## 4. Archivos privados necesarios

Los siguientes archivos deben existir localmente:

- .env
- .secrets/jwt/private.pem
- .secrets/jwt/public.pem
- .secrets/sincronizacion/comedor.token
- .secrets/sincronizacion/porteria.token

Los archivos privados no deben versionarse en Git.

Las claves JWT deben formar un par RSA válido.
Los tokens de sincronización deben generarse
aleatoriamente, ser diferentes y tener una longitud
mínima de 32 caracteres.

## 5. Montajes de seguridad

Recepción necesita:

- Clave JWT privada.
- Clave JWT pública.
- Token de Comedor.
- Token de Portería.

Comedor necesita:

- Clave JWT pública.
- Token de Comedor.

Portería necesita:

- Clave JWT pública.
- Token de Portería.

Los montajes definidos en compose.seguridad.yaml
son de solo lectura.

## 6. Configuración Docker

El proyecto utiliza:

- compose.yaml
- compose.seguridad.yaml

Validar la configuración:

docker compose -f compose.yaml -f compose.seguridad.yaml config --quiet

Construir imágenes seguras:

docker compose -f compose.yaml -f compose.seguridad.yaml build recepcion comedor porteria

Estos comandos de validación y construcción
no despliegan los contenedores.

## 7. Comunicación interna

Los microservicios utilizan el nombre Docker
recepcion para comunicarse con PHP.

No utilizar nombres con guiones bajos como host
en las URL consumidas por java.net.http.HttpClient.

## 8. Validaciones de seguridad

Recepción:

- Sin credencial: HTTP 401.
- Credencial incorrecta: HTTP 401.
- Token válido de Comedor: HTTP 200.
- Token válido de Portería: HTTP 200.

Portería:

- Sin JWT: HTTP 401.
- Operador consulta albergados: HTTP 200.
- Operador intenta sincronizar: HTTP 403.
- Administrador sincroniza: HTTP 200.

Comedor:

- Sin JWT en sincronización manual: HTTP 401.
- Operador intenta sincronizar: HTTP 403.
- Administrador sincroniza: HTTP 200.

## 9. Precauciones de despliegue

Antes de actualizar los servicios principales:

1. Verificar el respaldo de MySQL.
2. Comprobar que existen las claves y tokens.
3. Validar la configuración combinada de Compose.
4. Confirmar que las imágenes seguras están construidas.
5. Planificar la actualización de los contenedores.
6. Repetir las pruebas de autenticación y sincronización.

No utilizar docker compose down -v durante
este procedimiento, porque puede eliminar volúmenes.

## 10. Estado

La autenticación y sincronización segura se probaron
en un entorno aislado.

El despliegue sobre los servicios principales
es una tarea independiente.
