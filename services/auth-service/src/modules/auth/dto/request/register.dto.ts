import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Length, MaxLength } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'Ana Pérez' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(2, 100)
  nombre: string;

  @ApiProperty({ example: 'ana@correo.com' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(150)
  email: string;

  // bcrypt solo tiene en cuenta los primeros 72 bytes de la contraseña.
  @ApiProperty({ example: 'MiClave2026', minLength: 8, maxLength: 72 })
  @IsString()
  @Length(8, 72)
  password: string;
}
