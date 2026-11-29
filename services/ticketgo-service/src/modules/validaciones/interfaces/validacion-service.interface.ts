import type { Actor } from '../../../contratos-ticketgo';
import type { ValidacionInDto } from '../dto/validacion-in.dto';
import type { ValidacionOutDto } from '../dto/validacion-out.dto';

export interface ValidacionService {
  validar(actor: Actor, dto: ValidacionInDto): Promise<ValidacionOutDto>;
  listarPorEvento(actor: Actor, eventoId: string): Promise<ValidacionOutDto[]>;
}
