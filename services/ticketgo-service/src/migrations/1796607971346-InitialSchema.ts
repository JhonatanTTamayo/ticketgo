import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1796607971346 implements MigrationInterface {
    name = 'InitialSchema1796607971346'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`validaciones\` (\`id\` varchar(36) NOT NULL, \`boletaId\` varchar(36) NOT NULL, \`eventoId\` varchar(36) NOT NULL, \`validadaPor\` varchar(64) NOT NULL, \`validadaEn\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_f3418ed506b288374ca0490c79\` (\`eventoId\`), UNIQUE INDEX \`IDX_5cb19e283e7f6673894a6fe6cd\` (\`boletaId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`escenarios\` (\`id\` varchar(36) NOT NULL, \`nombre\` varchar(255) NOT NULL, \`direccion\` varchar(255) NOT NULL, \`ciudad\` varchar(255) NOT NULL, \`capacidad\` int NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_8afe513087cf71cb88468c272d\` (\`nombre\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`eventos\` (\`id\` varchar(36) NOT NULL, \`nombre\` varchar(255) NOT NULL, \`descripcion\` text NULL, \`fecha_hora\` datetime NOT NULL, \`escenario_id\` varchar(255) NOT NULL, \`organizador_id\` varchar(255) NOT NULL, \`estado\` enum ('BORRADOR', 'PUBLICADO', 'CANCELADO') NOT NULL DEFAULT 'BORRADOR', \`publicado_en\` datetime NULL, \`cancelado_en\` datetime NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), INDEX \`IDX_8f230e94f3a9d259da348c06db\` (\`estado\`, \`fecha_hora\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`localidades\` (\`id\` varchar(36) NOT NULL, \`nombre\` varchar(255) NOT NULL, \`capacidad\` int NOT NULL, \`escenario_id\` varchar(255) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_ba20506c7b7c81a7c86b375d7c\` (\`escenario_id\`, \`nombre\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`precios_localidad\` (\`id\` varchar(36) NOT NULL, \`evento_id\` varchar(255) NOT NULL, \`localidad_id\` varchar(255) NOT NULL, \`precio\` decimal(12,2) NOT NULL, \`created_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_5136c9d0b7e40f40d6f4118f75\` (\`evento_id\`, \`localidad_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`compras\` (\`id\` varchar(36) NOT NULL, \`eventoId\` varchar(36) NOT NULL, \`clienteId\` varchar(64) NOT NULL, \`totalCentavos\` decimal(15,0) UNSIGNED NOT NULL, \`creadaEn\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_5550544a7186d8b904cfe1e84e\` (\`clienteId\`, \`eventoId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`boletas\` (\`id\` varchar(36) NOT NULL, \`compraId\` varchar(36) NOT NULL, \`eventoId\` varchar(36) NOT NULL, \`localidadId\` varchar(36) NOT NULL, \`clienteId\` varchar(64) NOT NULL, \`centavos\` decimal(15,0) UNSIGNED NOT NULL, \`codigo\` varchar(16) NOT NULL, \`estado\` varchar(12) NOT NULL, INDEX \`IDX_419fe998d49725523ebf3497b6\` (\`eventoId\`, \`clienteId\`), INDEX \`IDX_a3791133952888924b32a21031\` (\`eventoId\`, \`localidadId\`, \`estado\`), UNIQUE INDEX \`IDX_fd384fa4ddc00a9d5c1405bd7b\` (\`codigo\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`eventos\` ADD CONSTRAINT \`FK_15843d01f6ad79c60bdf1c09798\` FOREIGN KEY (\`escenario_id\`) REFERENCES \`escenarios\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`localidades\` ADD CONSTRAINT \`FK_be131d853162424884e1b8fa08e\` FOREIGN KEY (\`escenario_id\`) REFERENCES \`escenarios\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`precios_localidad\` ADD CONSTRAINT \`FK_c4d528912dec9e544d7eaa7b3d6\` FOREIGN KEY (\`evento_id\`) REFERENCES \`eventos\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`precios_localidad\` ADD CONSTRAINT \`FK_7f0cc03c0112dcf5a70290ad6e3\` FOREIGN KEY (\`localidad_id\`) REFERENCES \`localidades\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`precios_localidad\` DROP FOREIGN KEY \`FK_7f0cc03c0112dcf5a70290ad6e3\``);
        await queryRunner.query(`ALTER TABLE \`precios_localidad\` DROP FOREIGN KEY \`FK_c4d528912dec9e544d7eaa7b3d6\``);
        await queryRunner.query(`ALTER TABLE \`localidades\` DROP FOREIGN KEY \`FK_be131d853162424884e1b8fa08e\``);
        await queryRunner.query(`ALTER TABLE \`eventos\` DROP FOREIGN KEY \`FK_15843d01f6ad79c60bdf1c09798\``);
        await queryRunner.query(`DROP INDEX \`IDX_fd384fa4ddc00a9d5c1405bd7b\` ON \`boletas\``);
        await queryRunner.query(`DROP INDEX \`IDX_a3791133952888924b32a21031\` ON \`boletas\``);
        await queryRunner.query(`DROP INDEX \`IDX_419fe998d49725523ebf3497b6\` ON \`boletas\``);
        await queryRunner.query(`DROP TABLE \`boletas\``);
        await queryRunner.query(`DROP INDEX \`IDX_5550544a7186d8b904cfe1e84e\` ON \`compras\``);
        await queryRunner.query(`DROP TABLE \`compras\``);
        await queryRunner.query(`DROP INDEX \`IDX_5136c9d0b7e40f40d6f4118f75\` ON \`precios_localidad\``);
        await queryRunner.query(`DROP TABLE \`precios_localidad\``);
        await queryRunner.query(`DROP INDEX \`IDX_ba20506c7b7c81a7c86b375d7c\` ON \`localidades\``);
        await queryRunner.query(`DROP TABLE \`localidades\``);
        await queryRunner.query(`DROP INDEX \`IDX_8f230e94f3a9d259da348c06db\` ON \`eventos\``);
        await queryRunner.query(`DROP TABLE \`eventos\``);
        await queryRunner.query(`DROP INDEX \`IDX_8afe513087cf71cb88468c272d\` ON \`escenarios\``);
        await queryRunner.query(`DROP TABLE \`escenarios\``);
        await queryRunner.query(`DROP INDEX \`IDX_5cb19e283e7f6673894a6fe6cd\` ON \`validaciones\``);
        await queryRunner.query(`DROP INDEX \`IDX_f3418ed506b288374ca0490c79\` ON \`validaciones\``);
        await queryRunner.query(`DROP TABLE \`validaciones\``);
    }

}
