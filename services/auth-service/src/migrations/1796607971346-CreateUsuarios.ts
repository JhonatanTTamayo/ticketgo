import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateUsuarios1796607971346 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    // Instancias anteriores pudieron crear esta tabla con synchronize.
    await queryRunner.createTable(new Table({
      name: 'usuarios',
      columns: [
        { name: 'id', type: 'varchar', length: '36', isPrimary: true },
        { name: 'nombre', type: 'varchar', length: '100' },
        { name: 'email', type: 'varchar', length: '150', isUnique: true },
        { name: 'password_hash', type: 'varchar', length: '60' },
        { name: 'rol', type: 'enum', enum: ['ADMIN', 'ORGANIZADOR', 'CLIENTE'], default: "'CLIENTE'" },
        { name: 'activo', type: 'tinyint', default: true },
        { name: 'created_at', type: 'datetime', precision: 6, default: 'CURRENT_TIMESTAMP(6)' },
        {
          name: 'updated_at', type: 'datetime', precision: 6,
          default: 'CURRENT_TIMESTAMP(6)', onUpdate: 'CURRENT_TIMESTAMP(6)',
        },
      ],
    }), true);
  }

  async down(): Promise<void> {
    throw new Error('La migración inicial puede haber adoptado una tabla con usuarios existentes.');
  }
}
