package com.ticketgo.gateway.security;

import com.ticketgo.gateway.config.GatewayProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jws;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.JwtParser;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Optional;
import java.util.Set;
import org.springframework.stereotype.Component;

/**
 * Valida los JWT emitidos por Auth: firma HS256, vencimiento y claims mínimos.
 * El Gateway solo autentica; la autorización por rol la hace cada microservicio.
 */
@Component
public class JwtService {

    private static final int MIN_SECRET_BYTES = 32;
    private static final String EXPECTED_ALGORITHM = "HS256";
    private static final int MAX_SUBJECT_LENGTH = 64;
    private static final Set<String> KNOWN_ROLES = Set.of("ADMIN", "ORGANIZADOR", "CLIENTE");

    private final JwtParser parser;

    public JwtService(GatewayProperties properties) {
        String secret = properties.jwtSecret();
        byte[] secretBytes = secret == null ? new byte[0] : secret.getBytes(StandardCharsets.UTF_8);
        // Un secreto corto se puede adivinar por fuerza bruta; es mejor no arrancar.
        if (secretBytes.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("JWT_SECRET debe tener al menos 32 caracteres");
        }
        this.parser = Jwts.parser().verifyWith(Keys.hmacShaKeyFor(secretBytes)).build();
    }

    /** Devuelve el usuario si el token es válido, o vacío si no lo es por cualquier motivo. */
    public Optional<AuthenticatedUser> authenticate(String token) {
        try {
            // parseSignedClaims rechaza tokens sin firma (alg "none") y verifica la expiración.
            Jws<Claims> jws = parser.parseSignedClaims(token);
            if (!EXPECTED_ALGORITHM.equals(jws.getHeader().getAlgorithm())) {
                return Optional.empty();
            }
            Claims claims = jws.getPayload();
            String subject = claims.getSubject();
            String role = claims.get("rol", String.class);
            boolean validClaims = subject != null && !subject.isBlank()
                    && subject.length() <= MAX_SUBJECT_LENGTH
                    && role != null && KNOWN_ROLES.contains(role)
                    && claims.getExpiration() != null;
            if (!validClaims) {
                return Optional.empty();
            }
            return Optional.of(new AuthenticatedUser(subject, claims.get("email", String.class), role));
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }
}
