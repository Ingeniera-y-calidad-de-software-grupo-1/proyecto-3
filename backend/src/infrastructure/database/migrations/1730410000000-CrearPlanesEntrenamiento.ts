import { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearPlanesEntrenamiento1730410000000 implements MigrationInterface {
  public name = 'CrearPlanesEntrenamiento1730410000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`planes_entrenamiento\` (
        \`id\` varchar(36) NOT NULL,
        \`alumno_id\` varchar(36) NOT NULL,
        \`autor_id\` varchar(36) NOT NULL,
        \`estado\` varchar(20) NOT NULL,
        \`nombre\` varchar(100) NULL,
        \`objetivo_entrenamiento\` varchar(500) NULL,
        \`preparacion_fisica\` varchar(1000) NULL,
        \`fecha_inicio_propuesta\` varchar(10) NULL,
        \`semanas\` int NULL,
        \`fecha_inicio\` varchar(10) NULL,
        \`fecha_fin\` varchar(10) NULL,
        \`revision\` int NOT NULL DEFAULT 1,
        \`publicado_en\` datetime(6) NULL,
        \`creado_en\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`actualizado_en\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        INDEX \`idx_planes_alumno_estado_inicio\` (\`alumno_id\`, \`estado\`, \`fecha_inicio\`),
        INDEX \`idx_planes_autor\` (\`autor_id\`),
        CONSTRAINT \`fk_planes_alumno\` FOREIGN KEY (\`alumno_id\`) REFERENCES \`alumnos\` (\`id\`) ON DELETE RESTRICT ON UPDATE RESTRICT,
        CONSTRAINT \`fk_planes_autor\` FOREIGN KEY (\`autor_id\`) REFERENCES \`cuentas\` (\`id\`) ON DELETE RESTRICT ON UPDATE RESTRICT,
        CONSTRAINT \`chk_planes_estado\` CHECK (\`estado\` IN ('BORRADOR', 'PUBLICADO')),
        CONSTRAINT \`chk_planes_semanas\` CHECK (\`semanas\` IS NULL OR (\`semanas\` >= 1 AND \`semanas\` <= 4)),
        CONSTRAINT \`chk_planes_publicado_completo\` CHECK (
          \`estado\` = 'BORRADOR' OR (
            \`nombre\` IS NOT NULL AND
            \`objetivo_entrenamiento\` IS NOT NULL AND
            \`semanas\` IS NOT NULL AND
            \`fecha_inicio\` IS NOT NULL AND
            \`fecha_fin\` IS NOT NULL AND
            \`publicado_en\` IS NOT NULL
          )
        )
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`dias_plan\` (
        \`id\` varchar(36) NOT NULL,
        \`plan_id\` varchar(36) NOT NULL,
        \`orden\` int NOT NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`uq_dias_plan_plan_orden\` (\`plan_id\`, \`orden\`),
        CONSTRAINT \`fk_dias_plan_plan\` FOREIGN KEY (\`plan_id\`) REFERENCES \`planes_entrenamiento\` (\`id\`) ON DELETE CASCADE ON UPDATE RESTRICT,
        CONSTRAINT \`chk_dias_plan_orden\` CHECK (\`orden\` >= 1 AND \`orden\` <= 5)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`ocurrencias_plan\` (
        \`id\` varchar(36) NOT NULL,
        \`dia_plan_id\` varchar(36) NOT NULL,
        \`ejercicio_id\` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
        \`orden\` int NOT NULL,
        \`modalidad_referencia\` varchar(20) NOT NULL,
        \`admite_carga_referencia\` tinyint(1) NOT NULL,
        \`convencion_carga_referencia\` varchar(20) NULL,
        \`cantidad_series\` int NULL,
        \`repeticiones_prescritas\` int NULL,
        \`segundos_prescritos\` int NULL,
        \`descanso_segundos\` int NULL,
        \`carga_kg\` decimal(8,2) NULL,
        \`ficha_nombre\` varchar(100) NULL,
        \`ficha_grupo_muscular\` varchar(100) NULL,
        \`ficha_modalidad\` varchar(20) NULL,
        \`ficha_admite_carga\` tinyint(1) NULL,
        \`ficha_convencion_carga\` varchar(20) NULL,
        \`ficha_indicaciones\` varchar(1000) NULL,
        \`ficha_video_id\` varchar(11) NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`uq_ocurrencias_plan_dia_orden\` (\`dia_plan_id\`, \`orden\`),
        INDEX \`idx_ocurrencias_plan_ejercicio\` (\`ejercicio_id\`),
        CONSTRAINT \`fk_ocurrencias_plan_dia\` FOREIGN KEY (\`dia_plan_id\`) REFERENCES \`dias_plan\` (\`id\`) ON DELETE CASCADE ON UPDATE RESTRICT,
        CONSTRAINT \`fk_ocurrencias_plan_ejercicio\` FOREIGN KEY (\`ejercicio_id\`) REFERENCES \`ejercicios\` (\`id\`) ON DELETE RESTRICT ON UPDATE RESTRICT,
        CONSTRAINT \`chk_ocurrencias_plan_orden\` CHECK (\`orden\` >= 1),
        CONSTRAINT \`chk_ocurrencias_plan_series\` CHECK (\`cantidad_series\` IS NULL OR \`cantidad_series\` >= 1),
        CONSTRAINT \`chk_ocurrencias_plan_reps\` CHECK (\`repeticiones_prescritas\` IS NULL OR \`repeticiones_prescritas\` >= 1),
        CONSTRAINT \`chk_ocurrencias_plan_segs\` CHECK (\`segundos_prescritos\` IS NULL OR \`segundos_prescritos\` >= 1),
        CONSTRAINT \`chk_ocurrencias_plan_descanso\` CHECK (\`descanso_segundos\` IS NULL OR \`descanso_segundos\` >= 0),
        CONSTRAINT \`chk_ocurrencias_plan_carga\` CHECK (\`carga_kg\` IS NULL OR \`carga_kg\` >= 0)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS `ocurrencias_plan`;');
    await queryRunner.query('DROP TABLE IF EXISTS `dias_plan`;');
    await queryRunner.query('DROP TABLE IF EXISTS `planes_entrenamiento`;');
  }
}
