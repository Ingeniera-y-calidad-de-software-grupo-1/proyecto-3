import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ name: 'alumnos' })
@Index('UQ_alumnos_cuenta_id', ['cuentaId'], { unique: true })
@Index('IDX_alumnos_profesor_responsable_id', ['profesorResponsableId'])
export class AlumnoOrmEntity {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ name: 'cuenta_id', type: 'varchar', length: 36 })
  cuentaId!: string;

  @Column({ name: 'profesor_responsable_id', type: 'varchar', length: 36 })
  profesorResponsableId!: string;

  @Column({ name: 'creado_en', type: 'datetime' })
  creadoEn!: Date;

  @Column({ name: 'actualizado_en', type: 'datetime' })
  actualizadoEn!: Date;
}
