import { MigrationInterface, QueryRunner, Table } from 'typeorm';

export class CreateAuditEvents1796607971346 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    // Instancias anteriores pudieron crear esta tabla con synchronize.
    await queryRunner.createTable(new Table({
      name: 'audit_events',
      columns: [
        { name: 'id', type: 'varchar', length: '36', isPrimary: true },
        { name: 'tipo', type: 'varchar', length: '10' },
        { name: 'servicioOrigen', type: 'varchar', length: '50' },
        { name: 'usuarioId', type: 'varchar', length: '64', isNullable: true },
        { name: 'usuarioEmail', type: 'varchar', length: '255', isNullable: true },
        { name: 'rol', type: 'varchar', length: '20', isNullable: true },
        { name: 'ip', type: 'varchar', length: '45', isNullable: true },
        { name: 'accion', type: 'varchar', length: '10' },
        { name: 'metodo', type: 'varchar', length: '10', isNullable: true },
        { name: 'ruta', type: 'varchar', length: '500', isNullable: true },
        { name: 'codigoRespuesta', type: 'int', isNullable: true },
        { name: 'entidad', type: 'varchar', length: '60', isNullable: true },
        { name: 'entidadId', type: 'varchar', length: '64', isNullable: true },
        { name: 'estadoAnterior', type: 'json', isNullable: true },
        { name: 'estadoNuevo', type: 'json', isNullable: true },
        { name: 'ocurridoEn', type: 'datetime', precision: 3 },
        { name: 'registradoEn', type: 'datetime', precision: 3, default: 'CURRENT_TIMESTAMP(3)' },
      ],
      indices: [
        { columnNames: ['entidad', 'entidadId', 'ocurridoEn'] },
        { columnNames: ['usuarioId'] },
        { columnNames: ['servicioOrigen'] },
        { columnNames: ['ocurridoEn'] },
      ],
    }), true);
  }

  async down(): Promise<void> {
    throw new Error('La migración inicial puede haber adoptado una tabla con eventos existentes.');
  }
}
