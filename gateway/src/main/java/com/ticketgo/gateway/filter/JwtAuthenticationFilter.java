package com.ticketgo.gateway.filter;

import com.ticketgo.gateway.audit.AuditClient;
import com.ticketgo.gateway.error.ErrorResponses;
import com.ticketgo.gateway.security.AuthenticatedUser;
import com.ticketgo.gateway.security.JwtService;
import java.util.Locale;
import java.util.Optional;
import org.springframework.core.Ordered;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

/**
 * Puerta de entrada de seguridad: solo login y registro son públicos (más el health
 * check para las sondas de Kubernetes). Todo lo demás exige un JWT válido; si falta
 * o es inválido responde 401 sin llegar a ningún microservicio.
 */
@Component
public class JwtAuthenticationFilter implements WebFilter, Ordered {

    /** Atributo del exchange donde queda el usuario autenticado para los demás filtros. */
    public static final String USER_ATTRIBUTE = "ticketgo.authenticatedUser";

    private static final String BEARER_PREFIX = "bearer ";
    private static final String AUDIT_PREFIX = "/api/audit";

    private final JwtService jwtService;
    private final ErrorResponses errorResponses;

    public JwtAuthenticationFilter(JwtService jwtService, ErrorResponses errorResponses) {
        this.jwtService = jwtService;
        this.errorResponses = errorResponses;
    }

    @Override
    public int getOrder() {
        // Justo después del filtro de auditoría, para que este también vea los 401.
        return Ordered.HIGHEST_PRECEDENCE + 1;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        if (hasPathTraversal(request.getURI().getRawPath())) {
            return errorResponses.write(exchange, HttpStatus.BAD_REQUEST, "Ruta inválida");
        }

        // Un cliente externo nunca debe poder presentar la clave interna de Auditoría.
        ServerWebExchange sanitized = exchange.mutate()
                .request(r -> r.headers(headers -> headers.remove(AuditClient.INGEST_KEY_HEADER)))
                .build();

        String path = normalize(request.getPath().value());
        HttpMethod method = request.getMethod();
        if (isPublic(method, path)) {
            return chain.filter(sanitized);
        }

        Optional<AuthenticatedUser> user = extractToken(request).flatMap(jwtService::authenticate);
        if (user.isEmpty()) {
            return errorResponses.write(exchange, HttpStatus.UNAUTHORIZED,
                    "Token no enviado, inválido o vencido");
        }
        sanitized.getAttributes().put(USER_ATTRIBUTE, user.get());

        // Los eventos solo los escriben los servicios internos; por la vía pública Auditoría es de lectura.
        boolean readOnly = HttpMethod.GET.equals(method) || HttpMethod.HEAD.equals(method);
        if (path.startsWith(AUDIT_PREFIX) && !readOnly) {
            return errorResponses.write(exchange, HttpStatus.FORBIDDEN, "La auditoría es de solo lectura");
        }
        return chain.filter(sanitized);
    }

    private boolean isPublic(HttpMethod method, String path) {
        if (HttpMethod.POST.equals(method)) {
            return path.equals("/api/auth/login") || path.equals("/api/auth/register");
        }
        if (HttpMethod.GET.equals(method)) {
            return path.equals("/actuator/health") || path.startsWith("/actuator/health/");
        }
        return false;
    }

    private Optional<String> extractToken(ServerHttpRequest request) {
        String header = request.getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (header == null || !header.toLowerCase(Locale.ROOT).startsWith(BEARER_PREFIX)) {
            return Optional.empty();
        }
        String token = header.substring(BEARER_PREFIX.length()).trim();
        return token.isEmpty() ? Optional.empty() : Optional.of(token);
    }

    private String normalize(String path) {
        return path.length() > 1 && path.endsWith("/") ? path.substring(0, path.length() - 1) : path;
    }

    // Evita que "/api/auth/login/../users" parezca pública o llegue distinta a un microservicio.
    private boolean hasPathTraversal(String rawPath) {
        String lower = rawPath.toLowerCase(Locale.ROOT);
        return lower.contains("..") || lower.contains("%2e") || lower.contains("%2f")
                || lower.contains("%5c") || lower.contains("\\");
    }
}
