import { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearCatalogoEjercicios1730400000000 implements MigrationInterface {
  public name = 'CrearCatalogoEjercicios1730400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`ejercicios\` (
        \`id\` varchar(36) NOT NULL,
        \`nombre\` varchar(100) NOT NULL,
        \`nombre_normalizado\` varchar(100) NOT NULL,
        \`grupo_muscular\` varchar(100) NOT NULL,
        \`grupo_muscular_normalizado\` varchar(100) NOT NULL,
        \`modalidad\` varchar(20) NOT NULL,
        \`admite_carga\` tinyint(1) NOT NULL,
        \`convencion_carga\` varchar(20) NULL,
        \`indicaciones\` varchar(1000) NULL,
        \`video_id\` varchar(11) NULL,
        \`activo\` tinyint(1) NOT NULL DEFAULT 1,
        \`usado_en_plan_publicado\` tinyint(1) NOT NULL DEFAULT 0,
        \`creado_en\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`actualizado_en\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        INDEX \`idx_ejercicios_nombre_norm_id\` (\`nombre_normalizado\`, \`id\`),
        INDEX \`idx_ejercicios_grupo_nombre_norm_id\` (\`grupo_muscular_normalizado\`, \`nombre_normalizado\`, \`id\`),
        CONSTRAINT \`chk_ejercicios_modalidad\` CHECK (\`modalidad\` IN ('REPETICIONES', 'TIEMPO')),
        CONSTRAINT \`chk_ejercicios_convencion_carga\` CHECK (
          (\`admite_carga\` = 0 AND \`convencion_carga\` IS NULL)
          OR (\`admite_carga\` = 1 AND \`convencion_carga\` IN ('TOTAL', 'POR_MANCUERNA', 'MAQUINA'))
        ),
        CONSTRAINT \`chk_ejercicios_video_id\` CHECK (
          \`video_id\` IS NULL OR CHAR_LENGTH(\`video_id\`) = 11
        )
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS `ejercicios`;');
  }
}
