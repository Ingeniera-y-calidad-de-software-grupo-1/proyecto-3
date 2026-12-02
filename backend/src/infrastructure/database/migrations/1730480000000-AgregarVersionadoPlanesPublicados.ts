import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Migración no destructiva para soporte de versionado y modificación de planes publicados:
 * - Agrega serie_plan_id (identificador lógico de la línea de versiones del plan),
 *   version_numero (versión publicada 1, 2, ...), plan_base_id, reemplazado_por_plan_id,
 *   reemplazado_en y motivo_actualizacion.
 * - Inicializa serie_plan_id = id y version_numero = 1 en todos los planes existentes.
 */
export class AgregarVersionadoPlanesPublicados1730480000000 implements MigrationInterface {
  public name = 'AgregarVersionadoPlanesPublicados1730480000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE \`planes_entrenamiento\`
      ADD COLUMN \`serie_plan_id\` varchar(36) NULL AFTER \`id\`,
      ADD COLUMN \`version_numero\` int NOT NULL DEFAULT 1 AFTER \`serie_plan_id\`,
      ADD COLUMN \`plan_base_id\` varchar(36) NULL AFTER \`version_numero\`,
      ADD COLUMN \`reemplazado_por_plan_id\` varchar(36) NULL AFTER \`plan_base_id\`,
      ADD COLUMN \`reemplazado_en\` datetime(6) NULL AFTER \`reemplazado_por_plan_id\`,
      ADD COLUMN \`motivo_actualizacion\` varchar(300) NULL AFTER \`reemplazado_en\`;
    `);

    await queryRunner.query(`
      UPDATE \`planes_entrenamiento\`
      SET \`serie_plan_id\` = \`id\`
      WHERE \`serie_plan_id\` IS NULL;
    `);

    await queryRunner.query(`
      ALTER TABLE \`planes_entrenamiento\`
      MODIFY COLUMN \`serie_plan_id\` varchar(36) NOT NULL;
    `);

    await queryRunner.query(`
      CREATE INDEX \`idx_planes_serie_estado\`
      ON \`planes_entrenamiento\` (\`serie_plan_id\`, \`estado\`);
    `);

    await queryRunner.query(`
      CREATE INDEX \`idx_planes_plan_base\`
      ON \`planes_entrenamiento\` (\`plan_base_id\`);
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX \`idx_planes_plan_base\` ON \`planes_entrenamiento\`;
    `);
    await queryRunner.query(`
      DROP INDEX \`idx_planes_serie_estado\` ON \`planes_entrenamiento\`;
    `);
    await queryRunner.query(`
      ALTER TABLE \`planes_entrenamiento\`
      DROP COLUMN \`motivo_actualizacion\`,
      DROP COLUMN \`reemplazado_en\`,
      DROP COLUMN \`reemplazado_por_plan_id\`,
      DROP COLUMN \`plan_base_id\`,
      DROP COLUMN \`version_numero\`,
      DROP COLUMN \`serie_plan_id\`;
    `);
  }
}
