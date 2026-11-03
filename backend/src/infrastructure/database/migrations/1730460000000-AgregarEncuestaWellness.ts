import { MigrationInterface, QueryRunner } from 'typeorm';

export class AgregarEncuestaWellness1730460000000 implements MigrationInterface {
  public name = 'AgregarEncuestaWellness1730460000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`sesiones_entrenamiento\`
      ADD COLUMN \`wellness_fatiga\` int NULL,
      ADD COLUMN \`wellness_calidad_sueno\` int NULL,
      ADD COLUMN \`wellness_dolor_muscular\` int NULL,
      ADD COLUMN \`wellness_nivel_estres\` int NULL,
      ADD COLUMN \`wellness_estado_animico\` int NULL,
      ADD COLUMN \`wellness_puntaje_total\` int NULL,
      ADD COLUMN \`wellness_promedio\` decimal(4,2) NULL,
      ADD COLUMN \`wellness_nivel_alerta\` varchar(10) NULL,
      ADD COLUMN \`wellness_registrada_en\` datetime(6) NULL;
    `);

    await queryRunner.query(`
      ALTER TABLE \`sesiones_entrenamiento\`
      ADD CONSTRAINT \`chk_sesiones_wellness_fatiga\` CHECK (\`wellness_fatiga\` IS NULL OR (\`wellness_fatiga\` >= 1 AND \`wellness_fatiga\` <= 5)),
      ADD CONSTRAINT \`chk_sesiones_wellness_calidad_sueno\` CHECK (\`wellness_calidad_sueno\` IS NULL OR (\`wellness_calidad_sueno\` >= 1 AND \`wellness_calidad_sueno\` <= 5)),
      ADD CONSTRAINT \`chk_sesiones_wellness_dolor_muscular\` CHECK (\`wellness_dolor_muscular\` IS NULL OR (\`wellness_dolor_muscular\` >= 1 AND \`wellness_dolor_muscular\` <= 5)),
      ADD CONSTRAINT \`chk_sesiones_wellness_nivel_estres\` CHECK (\`wellness_nivel_estres\` IS NULL OR (\`wellness_nivel_estres\` >= 1 AND \`wellness_nivel_estres\` <= 5)),
      ADD CONSTRAINT \`chk_sesiones_wellness_estado_animico\` CHECK (\`wellness_estado_animico\` IS NULL OR (\`wellness_estado_animico\` >= 1 AND \`wellness_estado_animico\` <= 5)),
      ADD CONSTRAINT \`chk_sesiones_wellness_alerta\` CHECK (\`wellness_nivel_alerta\` IS NULL OR \`wellness_nivel_alerta\` IN ('VERDE', 'AMARILLO', 'ROJO'));
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`sesiones_entrenamiento\`
      DROP CHECK \`chk_sesiones_wellness_alerta\`,
      DROP CHECK \`chk_sesiones_wellness_estado_animico\`,
      DROP CHECK \`chk_sesiones_wellness_nivel_estres\`,
      DROP CHECK \`chk_sesiones_wellness_dolor_muscular\`,
      DROP CHECK \`chk_sesiones_wellness_calidad_sueno\`,
      DROP CHECK \`chk_sesiones_wellness_fatiga\`;
    `);

    await queryRunner.query(`
      ALTER TABLE \`sesiones_entrenamiento\`
      DROP COLUMN \`wellness_registrada_en\`,
      DROP COLUMN \`wellness_nivel_alerta\`,
      DROP COLUMN \`wellness_promedio\`,
      DROP COLUMN \`wellness_puntaje_total\`,
      DROP COLUMN \`wellness_estado_animico\`,
      DROP COLUMN \`wellness_nivel_estres\`,
      DROP COLUMN \`wellness_dolor_muscular\`,
      DROP COLUMN \`wellness_calidad_sueno\`,
      DROP COLUMN \`wellness_fatiga\`;
    `);
  }
}

