import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgregarCalentamientoPorDia1730470000000 implements MigrationInterface {
  public name = 'AgregarCalentamientoPorDia1730470000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`calentamiento_dia_plan\` (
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
        \`nota_calentamiento\` varchar(500) NULL,
        \`ficha_nombre\` varchar(100) NULL,
        \`ficha_grupo_muscular\` varchar(100) NULL,
        \`ficha_modalidad\` varchar(20) NULL,
        \`ficha_admite_carga\` tinyint(1) NULL,
        \`ficha_convencion_carga\` varchar(20) NULL,
        \`ficha_indicaciones\` varchar(1000) NULL,
        \`ficha_video_id\` varchar(11) NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_calentamiento_dia_plan_orden\` (\`dia_plan_id\`, \`orden\`),
        KEY \`idx_calentamiento_dia_plan_ejercicio\` (\`ejercicio_id\`),
        CONSTRAINT \`fk_calentamiento_dia_plan_dia\` FOREIGN KEY (\`dia_plan_id\`) REFERENCES \`dias_plan\` (\`id\`) ON DELETE CASCADE,
        CONSTRAINT \`fk_calentamiento_dia_plan_ejercicio\` FOREIGN KEY (\`ejercicio_id\`) REFERENCES \`ejercicios\` (\`id\`) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `);

    await queryRunner.query(`
      CREATE TABLE \`calentamiento_en_sesion\` (
        \`id\` varchar(36) NOT NULL,
        \`sesion_id\` varchar(36) NOT NULL,
        \`ocurrencia_plan_id\` varchar(36) NOT NULL,
        \`ejercicio_id\` varchar(36) NOT NULL,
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
        \`nota_calentamiento\` varchar(500) NULL,
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uq_calentamiento_sesion_orden\` (\`sesion_id\`, \`orden\`),
        KEY \`idx_calentamiento_sesion_ocurrencia\` (\`ocurrencia_plan_id\`),
        CONSTRAINT \`fk_calentamiento_sesion_sesion\` FOREIGN KEY (\`sesion_id\`) REFERENCES \`sesiones_entrenamiento\` (\`id\`) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS `calentamiento_en_sesion`');
    await queryRunner.query('DROP TABLE IF EXISTS `calentamiento_dia_plan`');
  }
}
