import { EstadoEvento } from '../../entities/evento.entity';
export class EventoOutDto {
 id!:string; nombre!:string; descripcion!:string|null; fechaHora!:Date; estado!:EstadoEvento;
 escenario!: {id:string; nombre:string}; organizadorId!:string; publicadoEn!:Date|null; canceladoEn!:Date|null;
}
