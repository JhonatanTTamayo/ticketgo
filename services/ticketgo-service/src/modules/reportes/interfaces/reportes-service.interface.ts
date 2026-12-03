import { ReportesQueryInDto } from '../dto/request/reportes-query-in.dto';
import {
  AsistenciaEventoOutDto,
  OcupacionEventoOutDto,
  ResumenEventosOutDto,
  VentasEventoOutDto,
} from '../dto/response/reportes-out.dto';

export interface UsuarioReporte {
  sub: string;
  rol: string;
}

export interface IReportesService {
  resumen(query: ReportesQueryInDto, usuario: UsuarioReporte): Promise<ResumenEventosOutDto>;
  ventas(eventoId: string, usuario: UsuarioReporte): Promise<VentasEventoOutDto>;
  ocupacion(eventoId: string, usuario: UsuarioReporte): Promise<OcupacionEventoOutDto>;
  asistencia(eventoId: string, usuario: UsuarioReporte): Promise<AsistenciaEventoOutDto>;
}
