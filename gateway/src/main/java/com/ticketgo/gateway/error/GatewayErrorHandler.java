package com.ticketgo.gateway.error;

import java.net.ConnectException;
import java.net.UnknownHostException;
import java.util.concurrent.TimeoutException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.stereotype.Component;
import org.springframework.boot.web.reactive.error.ErrorWebExceptionHandler;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

/**
 * Convierte cualquier fallo del Gateway (ruta inexistente, servicio caído, timeout)
 * en una respuesta JSON uniforme, sin filtrar detalles internos al cliente.
 */
@Component
@Order(-2) // antes del manejador por defecto de Spring Boot (-1)
public class GatewayErrorHandler implements ErrorWebExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GatewayErrorHandler.class);

    private final ErrorResponses errorResponses;

    public GatewayErrorHandler(ErrorResponses errorResponses) {
        this.errorResponses = errorResponses;
    }

    @Override
    public Mono<Void> handle(ServerWebExchange exchange, Throwable error) {
        if (exchange.getResponse().isCommitted()) {
            return Mono.error(error);
        }
        HttpStatusCode status = resolveStatus(error);
        if (status.is5xxServerError()) {
            log.warn("Fallo al atender {}: {}", exchange.getRequest().getPath().value(), error.toString());
        }
        return errorResponses.write(exchange, status, messageFor(status));
    }

    private HttpStatusCode resolveStatus(Throwable error) {
        if (error instanceof ResponseStatusException responseStatus) {
            return responseStatus.getStatusCode();
        }
        for (Throwable cause = error; cause != null; cause = cause.getCause()) {
            String name = cause.getClass().getSimpleName();
            if (cause instanceof ConnectException || cause instanceof UnknownHostException || name.equals("ConnectTimeoutException")) {
                return HttpStatus.SERVICE_UNAVAILABLE;
            }
            if (cause instanceof TimeoutException || name.equals("ReadTimeoutException")) {
                return HttpStatus.GATEWAY_TIMEOUT;
            }
            if (cause.getCause() == cause) {
                break;
            }
        }
        return HttpStatus.INTERNAL_SERVER_ERROR;
    }

    private String messageFor(HttpStatusCode status) {
        return switch (status.value()) {
            case 404 -> "Ruta no encontrada";
            case 502 -> "Respuesta inválida del servicio";
            case 503 -> "Servicio no disponible";
            case 504 -> "El servicio tardó demasiado en responder";
            default -> status.is5xxServerError() ? "Error interno del gateway" : "Petición inválida";
        };
    }
}
