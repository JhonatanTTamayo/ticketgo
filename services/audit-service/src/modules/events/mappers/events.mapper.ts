import { AuditEvent } from '../entities/audit-event.entity';
import { AuditEventResponseDto } from '../dto/response/audit-event-response.dto';

export function toAuditEventResponse(event: AuditEvent): AuditEventResponseDto {
  return {
    id: event.id,
    tipo: event.tipo,
    servicioOrigen: event.servicioOrigen,
    usuarioId: event.usuarioId,
    usuarioEmail: event.usuarioEmail,
    rol: event.rol,
    ip: event.ip,
    accion: event.accion,
    metodo: event.metodo,
    ruta: event.ruta,
    codigoRespuesta: event.codigoRespuesta,
    entidad: event.entidad,
    entidadId: event.entidadId,
    estadoAnterior: event.estadoAnterior ?? null,
    estadoNuevo: event.estadoNuevo ?? null,
    ocurridoEn: event.ocurridoEn.toISOString(),
    registradoEn: event.registradoEn.toISOString(),
  };
}
