import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migración real 002: Crea las tablas `alumnos` y `registros_reasignacion`
 * para soportar HU-02 (Gestión de alumnos), HU-13 (Reasignación de alumnos)
 * y la restricción de desactivación de profesores de HU-12 (MR-03, MR-17, MR-18).
 * Se ejecuta con synchronize: false.
 */
export class CrearAlumnosYReasignaciones1730390000000 implements MigrationInterface {
  name = 'CrearAlumnosYReasignaciones1730390000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`alumnos\` (
        \`id\` varchar(36) NOT NULL,
        \`cuenta_id\` varchar(36) NOT NULL,
        \`profesor_responsable_id\` varchar(36) NOT NULL,
        \`creado_en\` datetime NOT NULL,
        \`actualizado_en\` datetime NOT NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`UQ_alumnos_cuenta_id\` (\`cuenta_id\`),
        INDEX \`IDX_alumnos_profesor_responsable_id\` (\`profesor_responsable_id\`),
        CONSTRAINT \`FK_alumnos_cuenta\`
          FOREIGN KEY (\`cuenta_id\`) REFERENCES \`cuentas\` (\`id\`)
          ON DELETE RESTRICT ON UPDATE RESTRICT,
        CONSTRAINT \`FK_alumnos_profesor_responsable\`
          FOREIGN KEY (\`profesor_responsable_id\`) REFERENCES \`cuentas\` (\`id\`)
          ON DELETE RESTRICT ON UPDATE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await queryRunner.query(`
      CREATE TABLE \`registros_reasignacion\` (
        \`id\` varchar(36) NOT NULL,
        \`alumno_id\` varchar(36) NOT NULL,
        \`profesor_origen_id\` varchar(36) NOT NULL,
        \`profesor_destino_id\` varchar(36) NOT NULL,
        \`administrador_id\` varchar(36) NOT NULL,
        \`instante\` datetime(3) NOT NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`IDX_registros_reasignacion_alumno_instante\` (\`alumno_id\`, \`instante\`),
        INDEX \`IDX_registros_reasignacion_instante\` (\`instante\`),
        CONSTRAINT \`FK_registros_reasignacion_alumno\`
          FOREIGN KEY (\`alumno_id\`) REFERENCES \`alumnos\` (\`id\`)
          ON DELETE RESTRICT ON UPDATE RESTRICT,
        CONSTRAINT \`FK_registros_reasignacion_origen\`
          FOREIGN KEY (\`profesor_origen_id\`) REFERENCES \`cuentas\` (\`id\`)
          ON DELETE RESTRICT ON UPDATE RESTRICT,
        CONSTRAINT \`FK_registros_reasignacion_destino\`
          FOREIGN KEY (\`profesor_destino_id\`) REFERENCES \`cuentas\` (\`id\`)
          ON DELETE RESTRICT ON UPDATE RESTRICT,
        CONSTRAINT \`FK_registros_reasignacion_administrador\`
          FOREIGN KEY (\`administrador_id\`) REFERENCES \`cuentas\` (\`id\`)
          ON DELETE RESTRICT ON UPDATE RESTRICT,
        CONSTRAINT \`CHK_registros_reasignacion_origen_destino_distintos\`
          CHECK (\`profesor_origen_id\` <> \`profesor_destino_id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE \`registros_reasignacion\``);
    await queryRunner.query(`DROP TABLE \`alumnos\``);
  }
}
