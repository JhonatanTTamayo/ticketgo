import { ApiProperty } from '@nestjs/swagger';

export class VentasLocalidadOutDto {
  @ApiProperty({ format: 'uuid' }) localidadId: string;
  @ApiProperty({ example: 'VIP' }) nombre: string;
  @ApiProperty({ example: 120 }) boletasVendidas: number;
  @ApiProperty({ example: 18000000, description: 'Pesos colombianos' }) ingresos: number;
}

export class VentasEventoOutDto {
  @ApiProperty({ format: 'uuid' }) eventoId: string;
  @ApiProperty() eventoNombre: string;
  @ApiProperty({ example: 'PUBLICADO' }) estado: string;
  @ApiProperty({ example: 300 }) boletasVendidas: number;
  @ApiProperty({ example: 39000000, description: 'Pesos colombianos' }) ingresos: number;
  @ApiProperty({ type: [VentasLocalidadOutDto] }) porLocalidad: VentasLocalidadOutDto[];
}

export class OcupacionLocalidadOutDto {
  @ApiProperty({ format: 'uuid' }) localidadId: string;
  @ApiProperty({ example: 'VIP' }) nombre: string;
  @ApiProperty({ example: 200 }) capacidad: number;
  @ApiProperty({ example: 120 }) boletasVendidas: number;
  @ApiProperty({ example: 60 }) porcentajeOcupacion: number;
}

export class OcupacionEventoOutDto {
  @ApiProperty({ format: 'uuid' }) eventoId: string;
  @ApiProperty() eventoNombre: string;
  @ApiProperty({ example: 1000 }) capacidadTotal: number;
  @ApiProperty({ example: 300 }) boletasVendidas: number;
  @ApiProperty({ example: 30 }) porcentajeOcupacion: number;
  @ApiProperty({ type: [OcupacionLocalidadOutDto] }) porLocalidad: OcupacionLocalidadOutDto[];
}

export class AsistenciaLocalidadOutDto {
  @ApiProperty({ format: 'uuid' }) localidadId: string;
  @ApiProperty({ example: 'VIP' }) nombre: string;
  @ApiProperty({ example: 120 }) boletasVendidas: number;
  @ApiProperty({ example: 100 }) boletasUsadas: number;
  @ApiProperty({ example: 83.33 }) porcentajeAsistencia: number;
}

export class AsistenciaEventoOutDto {
  @ApiProperty({ format: 'uuid' }) eventoId: string;
  @ApiProperty() eventoNombre: string;
  @ApiProperty({ example: 300 }) boletasVendidas: number;
  @ApiProperty({ example: 240 }) boletasUsadas: number;
  @ApiProperty({ example: 80 }) porcentajeAsistencia: number;
  @ApiProperty({ type: [AsistenciaLocalidadOutDto] }) porLocalidad: AsistenciaLocalidadOutDto[];
}

export class ResumenEventoOutDto {
  @ApiProperty({ format: 'uuid' }) eventoId: string;
  @ApiProperty() eventoNombre: string;
  @ApiProperty() fechaHora: Date;
  @ApiProperty({ example: 'PUBLICADO' }) estado: string;
  @ApiProperty({ example: 300 }) boletasVendidas: number;
  @ApiProperty({ example: 39000000 }) ingresos: number;
  @ApiProperty({ example: 30 }) porcentajeOcupacion: number;
  @ApiProperty({ example: 80 }) porcentajeAsistencia: number;
}

export class ResumenEventosOutDto {
  @ApiProperty({ type: [ResumenEventoOutDto] }) data: ResumenEventoOutDto[];
  @ApiProperty({ example: 4 }) total: number;
  @ApiProperty({ example: 1 }) page: number;
  @ApiProperty({ example: 20 }) limit: number;
  @ApiProperty({ example: 1 }) totalPages: number;
}
