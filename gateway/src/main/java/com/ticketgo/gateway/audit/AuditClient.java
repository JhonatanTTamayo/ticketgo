package com.ticketgo.gateway.audit;

import com.ticketgo.gateway.config.GatewayProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

/**
 * Envía eventos a Auditoría sin bloquear la petición del usuario: la llamada se lanza
 * y se olvida. Si Auditoría falla o no responde, solo se deja un aviso en el log.
 */
@Component
public class AuditClient {

    public static final String INGEST_KEY_HEADER = "x-audit-key";
    private static final String EVENTS_PATH = "/api/audit/events";

    private static final Logger log = LoggerFactory.getLogger(AuditClient.class);

    private final WebClient webClient;
    private final GatewayProperties.Audit config;

    public AuditClient(WebClient.Builder builder, GatewayProperties properties) {
        this.config = properties.audit();
        if (config == null || isBlank(config.url()) || isBlank(config.key())) {
            throw new IllegalStateException("Faltan AUDIT_SERVICE_URL o AUDIT_INGEST_KEY");
        }
        this.webClient = builder.baseUrl(config.url()).build();
    }

    public void report(AuditEvent event) {
        webClient.post()
                .uri(EVENTS_PATH)
                .header(INGEST_KEY_HEADER, config.key())
                .bodyValue(event)
                .retrieve()
                .toBodilessEntity()
                .timeout(config.timeout())
                .subscribe(
                        response -> { },
                        error -> log.warn("No se pudo reportar a Auditoría: {}", error.toString()));
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
