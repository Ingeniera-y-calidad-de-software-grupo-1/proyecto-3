import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migración real 001: Crea las tablas de identidad y acceso (`cuentas` y `sesiones_autenticacion`)
 * con restricción única de correo normalizado e integridad referencial.
 * Se ejecuta con synchronize: false.
 */
export class CrearIdentidadYSesiones1730380000000 implements MigrationInterface {
  name = 'CrearIdentidadYSesiones1730380000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`cuentas\` (
        \`id\` varchar(36) NOT NULL,
        \`nombre\` varchar(100) NOT NULL,
        \`correo_normalizado\` varchar(254) NOT NULL,
        \`hash_contrasena\` varchar(255) NOT NULL,
        \`rol\` varchar(20) NOT NULL,
        \`estado\` varchar(20) NOT NULL,
        \`es_administrador_inicial\` tinyint(1) NOT NULL DEFAULT 0,
        \`creada_en\` datetime NOT NULL,
        \`actualizada_en\` datetime NOT NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`UQ_cuentas_correo_normalizado\` (\`correo_normalizado\`),
        CONSTRAINT \`CHK_cuentas_rol\` CHECK (\`rol\` IN ('ADMINISTRADOR', 'PROFESOR', 'ALUMNO')),
        CONSTRAINT \`CHK_cuentas_estado\` CHECK (\`estado\` IN ('ACTIVA', 'INACTIVA'))
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await queryRunner.query(`
      CREATE TABLE \`sesiones_autenticacion\` (
        \`id\` varchar(128) NOT NULL,
        \`cuenta_id\` varchar(36) NOT NULL,
        \`token_csrf\` varchar(128) NOT NULL,
        \`creada_en\` datetime NOT NULL,
        \`expira_en\` datetime NOT NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_sesiones_autenticacion_cuenta_id\` (\`cuenta_id\`),
        CONSTRAINT \`FK_sesiones_autenticacion_cuenta\`
          FOREIGN KEY (\`cuenta_id\`) REFERENCES \`cuentas\` (\`id\`)
          ON DELETE CASCADE ON UPDATE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`sesiones_autenticacion\``);
    await queryRunner.query(`DROP TABLE \`cuentas\``);
  }
}
