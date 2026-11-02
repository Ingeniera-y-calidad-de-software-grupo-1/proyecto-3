import { MigrationInterface, QueryRunner } from 'typeorm';

export class CrearMedicionesCorporales1730430000000 implements MigrationInterface {
  public name = 'CrearMedicionesCorporales1730430000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE \`mediciones_corporales\` (
        \`id\` varchar(36) NOT NULL,
        \`alumno_id\` varchar(36) NOT NULL,
        \`fecha\` varchar(10) NOT NULL,
        \`peso_kg\` decimal(5, 2) NOT NULL,
        \`creada_en\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
        \`actualizada_en\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`uq_mediciones_alumno_fecha\` (\`alumno_id\`, \`fecha\`),
        INDEX \`idx_mediciones_alumno_fecha_asc\` (\`alumno_id\`, \`fecha\` ASC),
        CONSTRAINT \`fk_mediciones_alumno\` FOREIGN KEY (\`alumno_id\`) REFERENCES \`alumnos\` (\`id\`) ON DELETE RESTRICT ON UPDATE RESTRICT,
        CONSTRAINT \`chk_mediciones_peso_positivo\` CHECK (\`peso_kg\` > 0)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS \`mediciones_corporales\`;`);
  }
}
