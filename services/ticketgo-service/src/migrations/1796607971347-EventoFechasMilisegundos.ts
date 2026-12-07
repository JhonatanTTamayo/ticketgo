import { MigrationInterface, QueryRunner } from 'typeorm';

export class EventoFechasMilisegundos1796607971347 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    // Las fechas releídas de MySQL deben coincidir con las instantáneas de auditoría.
    await queryRunner.query(`
      ALTER TABLE eventos
        MODIFY COLUMN fecha_hora datetime(3) NOT NULL,
        MODIFY COLUMN publicado_en datetime(3) NULL,
        MODIFY COLUMN cancelado_en datetime(3) NULL
    `);
  }

  async down(): Promise<void> {
    throw new Error('Reducir la precisión descartaría los milisegundos de los eventos.');
  }
}
