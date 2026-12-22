package com.example.demo.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;

import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;

import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;

import org.springframework.security.web.SecurityFilterChain;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter;
@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
        HttpSecurity http,
        @Value("${porteria.recepcion.perfil-url}") String urlPerfil
    ) throws Exception {

        // Convertir el campo "rol" del JWT en un rol de Spring Security
        JwtGrantedAuthoritiesConverter authoritiesConverter =
                new JwtGrantedAuthoritiesConverter();

        authoritiesConverter.setAuthoritiesClaimName("rol");
        authoritiesConverter.setAuthorityPrefix("ROLE_");

        JwtAuthenticationConverter authenticationConverter =
                new JwtAuthenticationConverter();

        authenticationConverter.setJwtGrantedAuthoritiesConverter(
                authoritiesConverter
        );

        http
            .csrf(AbstractHttpConfigurer::disable)

            .cors(Customizer.withDefaults())

            .sessionManagement(session ->
                session.sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS
                )
            )

            .authorizeHttpRequests(auth -> auth

                // Sincronizacion manual: solo administrador
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/porteria/sincronizar-albergados"
                ).hasRole("ADMINISTRADOR")

                // Consultas de Porteria
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/porteria/listar",
                    "/api/porteria/albergados"
                ).hasAnyRole("ADMINISTRADOR", "OPERADOR_APOYO")

                // Registrar salidas
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/porteria/registrar-salida"
                ).hasAnyRole("ADMINISTRADOR", "OPERADOR_APOYO")

                // Registrar retornos
                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/porteria/registrar-retorno/*"
                ).hasAnyRole("ADMINISTRADOR", "OPERADOR_APOYO")

                // Denegar cualquier otra ruta
                .anyRequest().denyAll()
            )

                        .oauth2ResourceServer(oauth2 ->
                oauth2.jwt(jwt ->
                    jwt.jwtAuthenticationConverter(
                        authenticationConverter
                    )
                )
            )

            .addFilterAfter(
                new FiltroEstadoCuenta(urlPerfil),
                BearerTokenAuthenticationFilter.class
            );



        return http.build();
    }
}