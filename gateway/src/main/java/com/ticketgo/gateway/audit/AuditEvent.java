package com.ticketgo.gateway.audit;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Evento de tipo REQUEST que el Gateway envía a Auditoría.
 * Sus campos coinciden con CreateAuditEventDto del microservicio de Auditoría.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record AuditEvent(
        String tipo,
        String servicioOrigen,
        String usuarioId,
        String usuarioEmail,
        String rol,
        String ip,
        String accion,
        String metodo,
        String ruta,
        Integer codigoRespuesta,
        String ocurridoEn) {
}
