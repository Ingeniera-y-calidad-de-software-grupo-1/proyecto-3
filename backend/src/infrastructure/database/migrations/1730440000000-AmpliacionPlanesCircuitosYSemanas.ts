import { MigrationInterface, QueryRunner } from 'typeorm';

export class AmpliacionPlanesCircuitosYSemanas1730440000000 implements MigrationInterface {
  public name = 'AmpliacionPlanesCircuitosYSemanas1730440000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Ampliar planes_entrenamiento con modalidad
    await queryRunner.query(`
      ALTER TABLE \`planes_entrenamiento\`
      ADD COLUMN \`modalidad\` varchar(30) NOT NULL DEFAULT 'INDIVIDUAL';
    `);

    // 2. Ampliar ocurrencias_plan con bloque (E1, E2, E3)
    await queryRunner.query(`
      ALTER TABLE \`ocurrencias_plan\`
      ADD COLUMN \`bloque\` varchar(10) NULL;
    `);

    // 3. Crear tabla plan_estructuras_config
    await queryRunner.query(`
      CREATE TABLE \`plan_estructuras_config\` (
        \`id\` varchar(36) NOT NULL,
        \`plan_id\` varchar(36) NOT NULL,
        \`estructura\` varchar(10) NOT NULL,
        \`micropausa_segundos\` int NULL,
        \`macropausa_segundos\` int NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`idx_plan_estructuras_plan\` (\`plan_id\`),
        UNIQUE INDEX \`uq_plan_estructuras_plan_estructura\` (\`plan_id\`, \`estructura\`),
        CONSTRAINT \`fk_plan_estructuras_plan\` FOREIGN KEY (\`plan_id\`) REFERENCES \`planes_entrenamiento\` (\`id\`) ON DELETE CASCADE ON UPDATE RESTRICT,
        CONSTRAINT \`chk_plan_estructuras_estructura\` CHECK (\`estructura\` IN ('E1', 'E2', 'E3')),
        CONSTRAINT \`chk_plan_estructuras_micropausa\` CHECK (\`micropausa_segundos\` IS NULL OR \`micropausa_segundos\` >= 0),
        CONSTRAINT \`chk_plan_estructuras_macropausa\` CHECK (\`macropausa_segundos\` IS NULL OR \`macropausa_segundos\` >= 0)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `);

    // 4. Crear tabla plan_semanas_prescripcion
    await queryRunner.query(`
      CREATE TABLE \`plan_semanas_prescripcion\` (
        \`id\` varchar(36) NOT NULL,
        \`plan_id\` varchar(36) NOT NULL,
        \`estructura\` varchar(10) NOT NULL,
        \`semana\` int NOT NULL,
        \`vueltas\` int NULL,
        \`repeticiones\` int NULL,
        \`segundos\` int NULL,
        \`rir_objetivo\` int NULL,
        PRIMARY KEY (\`id\`),
        INDEX \`idx_plan_semanas_plan\` (\`plan_id\`),
        UNIQUE INDEX \`uq_plan_semanas_plan_estructura_semana\` (\`plan_id\`, \`estructura\`, \`semana\`),
        CONSTRAINT \`fk_plan_semanas_plan\` FOREIGN KEY (\`plan_id\`) REFERENCES \`planes_entrenamiento\` (\`id\`) ON DELETE CASCADE ON UPDATE RESTRICT,
        CONSTRAINT \`chk_plan_semanas_estructura\` CHECK (\`estructura\` IN ('E1', 'E2', 'E3')),
        CONSTRAINT \`chk_plan_semanas_semana\` CHECK (\`semana\` >= 1 AND \`semana\` <= 4),
        CONSTRAINT \`chk_plan_semanas_vueltas\` CHECK (\`vueltas\` IS NULL OR \`vueltas\` >= 1),
        CONSTRAINT \`chk_plan_semanas_repeticiones\` CHECK (\`repeticiones\` IS NULL OR \`repeticiones\` >= 1),
        CONSTRAINT \`chk_plan_semanas_segundos\` CHECK (\`segundos\` IS NULL OR \`segundos\` >= 1),
        CONSTRAINT \`chk_plan_semanas_rir\` CHECK (\`rir_objetivo\` IS NULL OR \`rir_objetivo\` >= 0)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `);

    // 5. Ampliar sesiones_entrenamiento con modalidad y semana_seleccionada
    await queryRunner.query(`
      ALTER TABLE \`sesiones_entrenamiento\`
      ADD COLUMN \`modalidad\` varchar(30) NOT NULL DEFAULT 'INDIVIDUAL',
      ADD COLUMN \`semana_seleccionada\` int NULL;
    `);

    await queryRunner.query(`
      ALTER TABLE \`sesiones_entrenamiento\`
      ADD CONSTRAINT \`chk_sesiones_semana\` CHECK (\`semana_seleccionada\` IS NULL OR (\`semana_seleccionada\` >= 1 AND \`semana_seleccionada\` <= 4));
    `);

    // 6. Ampliar ejercicios_en_sesion con bloque, rir_objetivo, micropausa_segundos y macropausa_segundos
    await queryRunner.query(`
      ALTER TABLE \`ejercicios_en_sesion\`
      ADD COLUMN \`bloque\` varchar(10) NULL,
      ADD COLUMN \`rir_objetivo\` int NULL,
      ADD COLUMN \`micropausa_segundos\` int NULL,
      ADD COLUMN \`macropausa_segundos\` int NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`ejercicios_en_sesion\`
      DROP COLUMN \`macropausa_segundos\`,
      DROP COLUMN \`micropausa_segundos\`,
      DROP COLUMN \`rir_objetivo\`,
      DROP COLUMN \`bloque\`;
    `);

    await queryRunner.query(`
      ALTER TABLE \`sesiones_entrenamiento\`
      DROP CHECK \`chk_sesiones_semana\`;
    `);

    await queryRunner.query(`
      ALTER TABLE \`sesiones_entrenamiento\`
      DROP COLUMN \`semana_seleccionada\`,
      DROP COLUMN \`modalidad\`;
    `);

    await queryRunner.query('DROP TABLE IF EXISTS `plan_semanas_prescripcion`;');
    await queryRunner.query('DROP TABLE IF EXISTS `plan_estructuras_config`;');

    await queryRunner.query(`
      ALTER TABLE \`ocurrencias_plan\`
      DROP COLUMN \`bloque\`;
    `);

    await queryRunner.query(`
      ALTER TABLE \`planes_entrenamiento\`
      DROP COLUMN \`modalidad\`;
    `);
  }
}
