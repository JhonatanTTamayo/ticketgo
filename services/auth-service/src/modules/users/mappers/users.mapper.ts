import { UserResponseDto } from '../dto/response/user-response.dto';
import { Usuario } from '../entities/usuario.entity';

// Único punto que convierte la entidad en DTO: así el password_hash nunca sale en una respuesta
export function toUserResponse(usuario: Usuario): UserResponseDto {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    email: usuario.email,
    rol: usuario.rol,
    activo: usuario.activo,
    createdAt: usuario.createdAt,
  };
}
