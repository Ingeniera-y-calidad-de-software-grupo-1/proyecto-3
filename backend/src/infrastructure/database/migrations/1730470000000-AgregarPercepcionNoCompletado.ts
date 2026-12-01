import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Amplía el CHECK constraint de `ejercicios_en_sesion.percepcion` para admitir
 * el valor 'NO_COMPLETADO' de la autovaloración simplificada por ejercicio,
 * conservando intactos todos los registros y columnas históricas.
 */
export class AgregarPercepcionNoCompletado1730470000000 implements MigrationInterface {
  name = 'AgregarPercepcionNoCompletado1730470000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`ejercicios_en_sesion\` DROP CHECK \`chk_ejercicios_sesion_percepcion\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`ejercicios_en_sesion\` ADD CONSTRAINT \`chk_ejercicios_sesion_percepcion\` CHECK (\`percepcion\` IS NULL OR \`percepcion\` IN ('FACIL', 'ADECUADA', 'DIFICIL', 'NO_COMPLETADO'))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`ejercicios_en_sesion\` DROP CHECK \`chk_ejercicios_sesion_percepcion\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`ejercicios_en_sesion\` ADD CONSTRAINT \`chk_ejercicios_sesion_percepcion\` CHECK (\`percepcion\` IS NULL OR \`percepcion\` IN ('FACIL', 'ADECUADA', 'DIFICIL'))`,
    );
  }
}
