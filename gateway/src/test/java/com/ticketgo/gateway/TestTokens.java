package com.ticketgo.gateway;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import javax.crypto.SecretKey;

/** Fabrica JWT como lo haría Auth, para probar el Gateway sin levantar Auth. */
final class TestTokens {

    static final String SECRET = "s".repeat(40);
    static final String OTHER_SECRET = "o".repeat(40);

    private TestTokens() {
    }

    static String valid(String userId, String role) {
        return build(userId, role, SECRET, new Date(System.currentTimeMillis() + 60_000));
    }

    static String expired(String userId, String role) {
        return build(userId, role, SECRET, new Date(System.currentTimeMillis() - 60_000));
    }

    static String signedWith(String secret, String userId, String role) {
        return build(userId, role, secret, new Date(System.currentTimeMillis() + 60_000));
    }

    /** Token sin firma (alg "none"): el Gateway debe rechazarlo. */
    static String unsigned(String userId, String role) {
        return Jwts.builder()
                .subject(userId)
                .claim("email", userId + "@ticketgo.com")
                .claim("rol", role)
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .compact();
    }

    private static String build(String userId, String role, String secret, Date expiration) {
        SecretKey key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        return Jwts.builder()
                .subject(userId)
                .claim("email", userId + "@ticketgo.com")
                .claim("rol", role)
                .issuedAt(new Date())
                .expiration(expiration)
                .signWith(key, Jwts.SIG.HS256)
                .compact();
    }
}
