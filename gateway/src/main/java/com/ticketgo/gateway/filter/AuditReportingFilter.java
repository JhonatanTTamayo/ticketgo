package com.ticketgo.gateway.filter;

import com.ticketgo.gateway.audit.AuditClient;
import com.ticketgo.gateway.audit.AuditEvent;
import com.ticketgo.gateway.security.AuthenticatedUser;
import java.net.InetSocketAddress;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.Ordered;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;

/**
 * Reporta a Auditoría un evento por cada petición HTTP que atiende el Gateway,
 * incluidas las rechazadas con 401/403. Se envía justo antes de responder, cuando el
 * código de estado ya es el definitivo, y sin esperar la respuesta de Auditoría.
 */
@Component
public class AuditReportingFilter implements WebFilter, Ordered {

    private static final Logger log = LoggerFactory.getLogger(AuditReportingFilter.class);
    private static final Pattern IPV4 = Pattern.compile("^\\d{1,3}(\\.\\d{1,3}){3}$");
    private static final int MAX_PATH_LENGTH = 500;
    private static final String SERVICE_NAME = "gateway";

    private final AuditClient auditClient;

    public AuditReportingFilter(AuditClient auditClient) {
        this.auditClient = auditClient;
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        // Las sondas de Kubernetes llegan cada pocos segundos y llenarían la auditoría de ruido.
        if (isHealthProbe(exchange.getRequest().getPath().value())) {
            return chain.filter(exchange);
        }
        exchange.getResponse().beforeCommit(() -> {
            report(exchange);
            return Mono.empty();
        });
        return chain.filter(exchange);
    }

    private void report(ServerWebExchange exchange) {
        try {
            ServerHttpRequest request = exchange.getRequest();
            AuthenticatedUser user = exchange.getAttribute(JwtAuthenticationFilter.USER_ATTRIBUTE);
            HttpStatusCode status = exchange.getResponse().getStatusCode();
            String path = request.getPath().value();

            auditClient.report(new AuditEvent(
                    "REQUEST",
                    SERVICE_NAME,
                    user != null ? user.id() : null,
                    user != null ? user.email() : null,
                    user != null ? user.role() : null,
                    clientIp(request),
                    "REQUEST",
                    request.getMethod().name(),
                    path.length() > MAX_PATH_LENGTH ? path.substring(0, MAX_PATH_LENGTH) : path,
                    status != null ? status.value() : 200,
                    Instant.now().truncatedTo(ChronoUnit.MILLIS).toString()));
        } catch (RuntimeException e) {
            // Auditar nunca debe romper la respuesta al usuario.
            log.warn("No se pudo construir el evento de auditoría: {}", e.toString());
        }
    }

    private boolean isHealthProbe(String path) {
        return path.equals("/actuator/health") || path.startsWith("/actuator/health/");
    }

    // Detrás del Ingress la IP real viene en X-Forwarded-For; solo se acepta si es un IPv4 bien formado.
    private String clientIp(ServerHttpRequest request) {
        String forwarded = request.getHeaders().getFirst("X-Forwarded-For");
        if (forwarded != null) {
            String first = forwarded.split(",")[0].trim();
            if (IPV4.matcher(first).matches()) {
                return first;
            }
        }
        InetSocketAddress remote = request.getRemoteAddress();
        if (remote != null && remote.getAddress() != null) {
            String host = remote.getAddress().getHostAddress();
            int zone = host.indexOf('%');
            return zone >= 0 ? host.substring(0, zone) : host;
        }
        return null;
    }
}
