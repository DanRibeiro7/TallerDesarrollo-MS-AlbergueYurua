package com.example.demo.config;

import java.io.IOException;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.filter.OncePerRequestFilter;

public class FiltroEstadoCuenta extends OncePerRequestFilter {

    private final String urlPerfil;
    private final RestClient cliente;

    public FiltroEstadoCuenta(String urlPerfil) {
        this.urlPerfil = urlPerfil;

        HttpClient clienteHttp = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(2))
                .followRedirects(HttpClient.Redirect.NEVER)
                .build();

        JdkClientHttpRequestFactory fabrica =
                new JdkClientHttpRequestFactory(clienteHttp);

        fabrica.setReadTimeout(Duration.ofSeconds(5));

        this.cliente = RestClient.builder()
                .requestFactory(fabrica)
                .build();
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain chain
    ) throws ServletException, IOException {

        var autenticacion =
                SecurityContextHolder.getContext().getAuthentication();

        if (!(autenticacion instanceof JwtAuthenticationToken jwtAuth)) {
            chain.doFilter(request, response);
            return;
        }

        if (urlPerfil == null || urlPerfil.isBlank()) {
            responder(response, 503, "Validacion de cuentas no configurada.");
            return;
        }

        Map<?, ?> perfil;

        try {
            var resultado = cliente.get()
                    .uri(urlPerfil)
                    .headers(headers -> headers.setBearerAuth(
                            jwtAuth.getToken().getTokenValue()
                    ))
                    .retrieve()
                    .toEntity(Map.class);

            if (resultado.getStatusCode().value() != 200) {
                responder(response, 503,
                        "Servicio de validacion no disponible.");
                return;
            }

            perfil = resultado.getBody();

        } catch (RestClientResponseException error) {

            int codigo = error.getStatusCode().value();

            if (codigo == 401 || codigo == 403) {
                responder(response, 401, "Cuenta o token no autorizado.");
            } else {
                responder(response, 503,
                        "Servicio de validacion no disponible.");
            }
            return;

        } catch (RuntimeException error) {
            responder(response, 503,
                    "No se pudo verificar el estado de la cuenta.");
            return;
        }

        Object datosUsuario =
                perfil == null ? null : perfil.get("usuario");

        String idToken = jwtAuth.getToken().getSubject();
        String rolToken = jwtAuth.getToken().getClaimAsString("rol");

        boolean cuentaValida =
                perfil != null &&
                "success".equals(perfil.get("status")) &&
                datosUsuario instanceof Map<?, ?>;

        if (cuentaValida) {
            Map<?, ?> usuario = (Map<?, ?>) datosUsuario;

            cuentaValida =
                    "ACTIVO".equals(usuario.get("estado_cuenta")) &&
                    idToken != null &&
                    idToken.equals(String.valueOf(usuario.get("id_usuario"))) &&
                    rolToken != null &&
                    rolToken.equals(usuario.get("rol"));
        }

        if (!cuentaValida) {
            responder(response, 401, "Identidad o cuenta no autorizada.");
            return;
        }

        chain.doFilter(request, response);
    }

    private void responder(
            HttpServletResponse response,
            int codigo,
            String mensaje
    ) throws IOException {

        response.setStatus(codigo);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        response.getWriter().write(
                "{\"status\":\"error\",\"message\":\"" +
                mensaje + "\"}"
        );
    }
}
