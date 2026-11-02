import { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearSesionesEntrenamiento1730420000000 implements MigrationInterface {
  public name = 'CrearSesionesEntrenamiento1730420000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`sesiones_entrenamiento\` (
        \`id\` varchar(36) NOT NULL,
        \`alumno_id\` varchar(36) NOT NULL,
        \`plan_id\` varchar(36) NOT NULL,
        \`version_plan\` int NOT NULL,
        \`nombre_plan\` varchar(100) NOT NULL,
        \`dia_plan_id\` varchar(36) NOT NULL,
        \`orden_dia\` int NOT NULL,
        \`nombre_dia\` varchar(100) NOT NULL,
        \`estado\` varchar(20) NOT NULL,
        \`revision\` int NOT NULL DEFAULT 1,
        \`motivo_cancelacion\` varchar(500) NULL,
        \`iniciada_en\` datetime(6) NOT NULL,
        \`actualizada_en\` datetime(6) NOT NULL,
        \`cerrada_en\` datetime(6) NULL,
        \`alumno_en_curso_id\` varchar(36) GENERATED ALWAYS AS (CASE WHEN \`estado\` = 'EN_CURSO' THEN \`alumno_id\` ELSE NULL END) STORED,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`uq_sesiones_alumno_en_curso\` (\`alumno_en_curso_id\`),
        INDEX \`idx_sesiones_alumno_iniciada\` (\`alumno_id\`, \`iniciada_en\`),
        INDEX \`idx_sesiones_alumno_estado\` (\`alumno_id\`, \`estado\`),
        CONSTRAINT \`fk_sesiones_alumno\` FOREIGN KEY (\`alumno_id\`) REFERENCES \`alumnos\` (\`id\`) ON DELETE RESTRICT ON UPDATE RESTRICT,
        CONSTRAINT \`fk_sesiones_plan\` FOREIGN KEY (\`plan_id\`) REFERENCES \`planes_entrenamiento\` (\`id\`) ON DELETE RESTRICT ON UPDATE RESTRICT,
        CONSTRAINT \`fk_sesiones_dia_plan\` FOREIGN KEY (\`dia_plan_id\`) REFERENCES \`dias_plan\` (\`id\`) ON DELETE RESTRICT ON UPDATE RESTRICT,
        CONSTRAINT \`chk_sesiones_estado\` CHECK (\`estado\` IN ('EN_CURSO', 'FINALIZADA', 'CANCELADA'))
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`ejercicios_en_sesion\` (
        \`id\` varchar(36) NOT NULL,
        \`sesion_id\` varchar(36) NOT NULL,
        \`ocurrencia_plan_id\` varchar(36) NOT NULL,
        \`ejercicio_id\` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
        \`orden\` int NOT NULL,
        \`ficha_nombre\` varchar(100) NOT NULL,
        \`ficha_grupo_muscular\` varchar(100) NOT NULL,
        \`ficha_modalidad\` varchar(20) NOT NULL,
        \`ficha_admite_carga\` tinyint(1) NOT NULL,
        \`ficha_convencion_carga\` varchar(20) NULL,
        \`ficha_indicaciones\` varchar(1000) NULL,
        \`ficha_video_id\` varchar(11) NULL,
        \`cantidad_series\` int NOT NULL,
        \`repeticiones_prescritas\` int NULL,
        \`segundos_prescritos\` int NULL,
        \`descanso_segundos\` int NOT NULL,
        \`carga_prescrita_kg\` decimal(8,2) NULL,
        \`percepcion\` varchar(20) NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`uq_ejercicios_sesion_orden\` (\`sesion_id\`, \`orden\`),
        INDEX \`idx_ejercicios_sesion_ocurrencia\` (\`ocurrencia_plan_id\`),
        CONSTRAINT \`fk_ejercicios_sesion_sesion\` FOREIGN KEY (\`sesion_id\`) REFERENCES \`sesiones_entrenamiento\` (\`id\`) ON DELETE CASCADE ON UPDATE RESTRICT,
        CONSTRAINT \`fk_ejercicios_sesion_ocurrencia\` FOREIGN KEY (\`ocurrencia_plan_id\`) REFERENCES \`ocurrencias_plan\` (\`id\`) ON DELETE RESTRICT ON UPDATE RESTRICT,
        CONSTRAINT \`fk_ejercicios_sesion_ejercicio\` FOREIGN KEY (\`ejercicio_id\`) REFERENCES \`ejercicios\` (\`id\`) ON DELETE RESTRICT ON UPDATE RESTRICT,
        CONSTRAINT \`chk_ejercicios_sesion_percepcion\` CHECK (\`percepcion\` IS NULL OR \`percepcion\` IN ('FACIL', 'ADECUADA', 'DIFICIL'))
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`series_registradas\` (
        \`ejercicio_en_sesion_id\` varchar(36) NOT NULL,
        \`ordinal\` int NOT NULL,
        \`estado\` varchar(20) NOT NULL,
        \`cumplio_objetivo\` tinyint(1) NULL,
        \`carga_utilizada_kg\` decimal(8,2) NULL,
        \`motivo_omision\` varchar(500) NULL,
        PRIMARY KEY (\`ejercicio_en_sesion_id\`, \`ordinal\`),
        UNIQUE INDEX \`uq_series_ejercicio_ordinal\` (\`ejercicio_en_sesion_id\`, \`ordinal\`),
        CONSTRAINT \`fk_series_ejercicio_sesion\` FOREIGN KEY (\`ejercicio_en_sesion_id\`) REFERENCES \`ejercicios_en_sesion\` (\`id\`) ON DELETE CASCADE ON UPDATE RESTRICT,
        CONSTRAINT \`chk_series_estado\` CHECK (\`estado\` IN ('PENDIENTE', 'REALIZADA', 'OMITIDA'))
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS `series_registradas`;');
    await queryRunner.query('DROP TABLE IF EXISTS `ejercicios_en_sesion`;');
    await queryRunner.query('DROP TABLE IF EXISTS `sesiones_entrenamiento`;');
  }
}
