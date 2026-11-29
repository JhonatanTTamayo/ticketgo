export interface Actor { sub:string; email?:string; rol:string; ip?:string; }
export interface Cambio { tipo:'CHANGE'; servicioOrigen:'ticketgo'; usuarioId:string; usuarioEmail?:string; rol:string; ip?:string; accion:'CREATE'|'UPDATE'|'DELETE'; entidad:string; entidadId:string; estadoAnterior:unknown; estadoNuevo:unknown; ocurridoEn:string; }
export interface IAuditPublisher { publishChange(evento:Cambio):void; }
export const AUDIT_PUBLISHER = Symbol.for('AUDIT_PUBLISHER');
