import { EstadoBoleta } from '../../boletas/entities/boleta.entity';
import { EstadoEvento } from '../../eventos/entities/evento.entity';

export interface EventoReporte {
  id: string;
  nombre: string;
  organizadorId: string;
  estado: EstadoEvento;
  fechaHora: Date;
}

export interface LocalidadOfertada {
  eventoId: string;
  localidadId: string;
  nombre: string;
  capacidad: number;
}

export interface ConteoBoletas {
  eventoId: string;
  localidadId: string;
  estado: EstadoBoleta;
  cantidad: number;
  centavos: number;
}

export interface FiltroEventosReporte {
  organizadorId?: string;
  desde?: Date;
  hasta?: Date;
  page: number;
  limit: number;
}

export interface IReportesRepository {
  findEvento(eventoId: string): Promise<EventoReporte | null>;
  findEventos(filtro: FiltroEventosReporte): Promise<[EventoReporte[], number]>;
  findLocalidadesOfertadas(eventoIds: string[]): Promise<LocalidadOfertada[]>;
  contarBoletas(eventoIds: string[]): Promise<ConteoBoletas[]>;
}
