import { MigrationInterface, QueryRunner } from 'typeorm';

export class RestablecerConfiguracionCompartidaEstructuras1730450000000 implements MigrationInterface {
  public name = 'RestablecerConfiguracionCompartidaEstructuras1730450000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // 1. Sanear plan_estructuras_config si contiene dia_id
    const colEstructuras = (await queryRunner.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS 
       WHERE TABLE_SCHEMA = DATABASE() 
         AND TABLE_NAME = 'plan_estructuras_config' 
         AND COLUMN_NAME = 'dia_id';`,
    )) as Array<{ COLUMN_NAME: string }>;

    if (colEstructuras.length > 0) {
      // Verificar si existe la foreign key
      const fkEstructuras = (await queryRunner.query(
        `SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS 
         WHERE TABLE_SCHEMA = DATABASE() 
           AND TABLE_NAME = 'plan_estructuras_config' 
           AND CONSTRAINT_NAME = 'fk_plan_estructuras_dia';`,
      )) as Array<{ CONSTRAINT_NAME: string }>;

      if (fkEstructuras.length > 0) {
        await queryRunner.query(
          'ALTER TABLE `plan_estructuras_config` DROP FOREIGN KEY `fk_plan_estructuras_dia`;',
        );
      }

      // Verificar si existe el índice único uq_plan_estructuras_plan_dia_estructura
      const idxEstructurasDia = (await queryRunner.query(
        `SELECT INDEX_NAME FROM information_schema.STATISTICS 
         WHERE TABLE_SCHEMA = DATABASE() 
           AND TABLE_NAME = 'plan_estructuras_config' 
           AND INDEX_NAME = 'uq_plan_estructuras_plan_dia_estructura';`,
      )) as Array<{ INDEX_NAME: string }>;

      if (idxEstructurasDia.length > 0) {
        await queryRunner.query(
          'ALTER TABLE `plan_estructuras_config` DROP INDEX `uq_plan_estructuras_plan_dia_estructura`;',
        );
      }

      // Eliminar columna dia_id
      await queryRunner.query('ALTER TABLE `plan_estructuras_config` DROP COLUMN `dia_id`;');
    }

    // Asegurar índice único por (plan_id, estructura)
    const idxEstructurasCompartida = (await queryRunner.query(
      `SELECT INDEX_NAME FROM information_schema.STATISTICS 
       WHERE TABLE_SCHEMA = DATABASE() 
         AND TABLE_NAME = 'plan_estructuras_config' 
         AND INDEX_NAME = 'uq_plan_estructuras_plan_estructura';`,
    )) as Array<{ INDEX_NAME: string }>;

    if (idxEstructurasCompartida.length === 0) {
      await queryRunner.query(
        'ALTER TABLE `plan_estructuras_config` ADD UNIQUE INDEX `uq_plan_estructuras_plan_estructura` (`plan_id`, `estructura`);',
      );
    }

    // 2. Sanear plan_semanas_prescripcion si contiene dia_id
    const colSemanas = (await queryRunner.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS 
       WHERE TABLE_SCHEMA = DATABASE() 
         AND TABLE_NAME = 'plan_semanas_prescripcion' 
         AND COLUMN_NAME = 'dia_id';`,
    )) as Array<{ COLUMN_NAME: string }>;

    if (colSemanas.length > 0) {
      // Verificar si existe la foreign key
      const fkSemanas = (await queryRunner.query(
        `SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS 
         WHERE TABLE_SCHEMA = DATABASE() 
           AND TABLE_NAME = 'plan_semanas_prescripcion' 
           AND CONSTRAINT_NAME = 'fk_plan_semanas_dia';`,
      )) as Array<{ CONSTRAINT_NAME: string }>;

      if (fkSemanas.length > 0) {
        await queryRunner.query(
          'ALTER TABLE `plan_semanas_prescripcion` DROP FOREIGN KEY `fk_plan_semanas_dia`;',
        );
      }

      // Verificar si existe el índice único uq_plan_semanas_plan_dia_estructura_semana
      const idxSemanasDia = (await queryRunner.query(
        `SELECT INDEX_NAME FROM information_schema.STATISTICS 
         WHERE TABLE_SCHEMA = DATABASE() 
           AND TABLE_NAME = 'plan_semanas_prescripcion' 
           AND INDEX_NAME = 'uq_plan_semanas_plan_dia_estructura_semana';`,
      )) as Array<{ INDEX_NAME: string }>;

      if (idxSemanasDia.length > 0) {
        await queryRunner.query(
          'ALTER TABLE `plan_semanas_prescripcion` DROP INDEX `uq_plan_semanas_plan_dia_estructura_semana`;',
        );
      }

      // Eliminar columna dia_id
      await queryRunner.query('ALTER TABLE `plan_semanas_prescripcion` DROP COLUMN `dia_id`;');
    }

    // Asegurar índice único por (plan_id, estructura, semana)
    const idxSemanasCompartida = (await queryRunner.query(
      `SELECT INDEX_NAME FROM information_schema.STATISTICS 
       WHERE TABLE_SCHEMA = DATABASE() 
         AND TABLE_NAME = 'plan_semanas_prescripcion' 
         AND INDEX_NAME = 'uq_plan_semanas_plan_estructura_semana';`,
    )) as Array<{ INDEX_NAME: string }>;

    if (idxSemanasCompartida.length === 0) {
      await queryRunner.query(
        'ALTER TABLE `plan_semanas_prescripcion` ADD UNIQUE INDEX `uq_plan_semanas_plan_estructura_semana` (`plan_id`, `estructura`, `semana`);',
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Si se revierte, volver a agregar dia_id y los índices por día
    const colEstructuras = (await queryRunner.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS 
       WHERE TABLE_SCHEMA = DATABASE() 
         AND TABLE_NAME = 'plan_estructuras_config' 
         AND COLUMN_NAME = 'dia_id';`,
    )) as Array<{ COLUMN_NAME: string }>;

    if (colEstructuras.length === 0) {
      const idxEstructuras = (await queryRunner.query(
        `SELECT INDEX_NAME FROM information_schema.STATISTICS 
         WHERE TABLE_SCHEMA = DATABASE() 
           AND TABLE_NAME = 'plan_estructuras_config' 
           AND INDEX_NAME = 'uq_plan_estructuras_plan_estructura';`,
      )) as Array<{ INDEX_NAME: string }>;

      if (idxEstructuras.length > 0) {
        await queryRunner.query(
          'ALTER TABLE `plan_estructuras_config` DROP INDEX `uq_plan_estructuras_plan_estructura`;',
        );
      }

      await queryRunner.query(
        'ALTER TABLE `plan_estructuras_config` ADD COLUMN `dia_id` varchar(36) NULL;',
      );
      await queryRunner.query(
        'ALTER TABLE `plan_estructuras_config` ADD UNIQUE INDEX `uq_plan_estructuras_plan_dia_estructura` (`plan_id`, `dia_id`, `estructura`);',
      );
      await queryRunner.query(
        'ALTER TABLE `plan_estructuras_config` ADD CONSTRAINT `fk_plan_estructuras_dia` FOREIGN KEY (`dia_id`) REFERENCES `dias_plan` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT;',
      );
    }

    const colSemanas = (await queryRunner.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS 
       WHERE TABLE_SCHEMA = DATABASE() 
         AND TABLE_NAME = 'plan_semanas_prescripcion' 
         AND COLUMN_NAME = 'dia_id';`,
    )) as Array<{ COLUMN_NAME: string }>;

    if (colSemanas.length === 0) {
      const idxSemanas = (await queryRunner.query(
        `SELECT INDEX_NAME FROM information_schema.STATISTICS 
         WHERE TABLE_SCHEMA = DATABASE() 
           AND TABLE_NAME = 'plan_semanas_prescripcion' 
           AND INDEX_NAME = 'uq_plan_semanas_plan_estructura_semana';`,
      )) as Array<{ INDEX_NAME: string }>;

      if (idxSemanas.length > 0) {
        await queryRunner.query(
          'ALTER TABLE `plan_semanas_prescripcion` DROP INDEX `uq_plan_semanas_plan_estructura_semana`;',
        );
      }

      await queryRunner.query(
        'ALTER TABLE `plan_semanas_prescripcion` ADD COLUMN `dia_id` varchar(36) NULL;',
      );
      await queryRunner.query(
        'ALTER TABLE `plan_semanas_prescripcion` ADD UNIQUE INDEX `uq_plan_semanas_plan_dia_estructura_semana` (`plan_id`, `dia_id`, `estructura`, `semana`);',
      );
      await queryRunner.query(
        'ALTER TABLE `plan_semanas_prescripcion` ADD CONSTRAINT `fk_plan_semanas_dia` FOREIGN KEY (`dia_id`) REFERENCES `dias_plan` (`id`) ON DELETE CASCADE ON UPDATE RESTRICT;',
      );
    }
  }
}
