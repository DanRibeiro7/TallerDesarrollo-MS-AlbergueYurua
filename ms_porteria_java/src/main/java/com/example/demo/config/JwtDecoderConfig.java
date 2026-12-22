
package com.example.demo.config;

import java.io.IOException;
import java.io.InputStream;
import java.security.interfaces.RSAPublicKey;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.Resource;

import org.springframework.security.converter.RsaKeyConverters;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimValidator;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;

@Configuration
public class JwtDecoderConfig {

    @Bean
    public JwtDecoder jwtDecoder(
            @Value("${spring.security.oauth2.resourceserver.jwt.public-key-location}")
            Resource archivoClavePublica,

            @Value("${porteria.jwt.issuer}")
            String emisorEsperado,

            @Value("${spring.security.oauth2.resourceserver.jwt.audiences[0]}")
            String audienciaEsperada
    ) throws IOException {

        RSAPublicKey clavePublica;

        try (InputStream entrada = archivoClavePublica.getInputStream()) {
            clavePublica = RsaKeyConverters.x509().convert(entrada);
        }

        if (clavePublica == null) {
            throw new IllegalStateException(
                "No se pudo cargar la clave publica RSA."
            );
        }

        NimbusJwtDecoder decoder = NimbusJwtDecoder
                .withPublicKey(clavePublica)
                .signatureAlgorithm(SignatureAlgorithm.RS256)
                .build();

        OAuth2TokenValidator<Jwt> validadorAudiencia =
                new JwtClaimValidator<List<String>>(
                    "aud",
                    aud -> aud != null && aud.contains(audienciaEsperada)
                );

        OAuth2TokenValidator<Jwt> validadores =
                new DelegatingOAuth2TokenValidator<>(
                    JwtValidators.createDefaultWithIssuer(emisorEsperado),
                    validadorAudiencia
                );

        decoder.setJwtValidator(validadores);

        return decoder;
    }
}
