package com.ticketgo.gateway.config;

import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Configuración propia del Gateway (prefijo "gateway" en application.yml).
 *
 * @param jwtSecret mismo secreto con el que Auth firma los JWT
 * @param audit     datos para reportar peticiones al microservicio de Auditoría
 */
@ConfigurationProperties(prefix = "gateway")
public record GatewayProperties(String jwtSecret, Audit audit) {

    /**
     * @param url     URL base interna del servicio de Auditoría
     * @param key     clave compartida que Auditoría exige para aceptar eventos
     * @param timeout tiempo máximo de espera al enviar un evento
     */
    public record Audit(String url, String key, @DefaultValue("2s") Duration timeout) {
    }
}
