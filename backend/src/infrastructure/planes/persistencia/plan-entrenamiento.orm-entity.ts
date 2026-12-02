import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'planes_entrenamiento' })
@Index('idx_planes_alumno_estado_inicio', ['alumnoId', 'estado', 'fechaInicio'])
@Index('idx_planes_autor', ['autorId'])
@Index('idx_planes_serie_estado', ['seriePlanId', 'estado'])
@Index('idx_planes_plan_base', ['planBaseId'])
export class PlanEntrenamientoOrmEntity {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  public id!: string;

  @Column({ name: 'serie_plan_id', type: 'varchar', length: 36 })
  public seriePlanId!: string;

  @Column({ name: 'version_numero', type: 'int', default: 1 })
  public versionNumero!: number;

  @Column({ name: 'plan_base_id', type: 'varchar', length: 36, nullable: true })
  public planBaseId!: string | null;

  @Column({ name: 'reemplazado_por_plan_id', type: 'varchar', length: 36, nullable: true })
  public reemplazadoPorPlanId!: string | null;

  @Column({ name: 'reemplazado_en', type: 'datetime', precision: 6, nullable: true })
  public reemplazadoEn!: Date | null;

  @Column({ name: 'motivo_actualizacion', type: 'varchar', length: 300, nullable: true })
  public motivoActualizacion!: string | null;

  @Column({ name: 'alumno_id', type: 'varchar', length: 36 })
  public alumnoId!: string;

  @Column({ name: 'autor_id', type: 'varchar', length: 36 })
  public autorId!: string;

  @Column({ name: 'estado', type: 'varchar', length: 20 })
  public estado!: string;

  @Column({ name: 'modalidad', type: 'varchar', length: 30, default: 'INDIVIDUAL' })
  public modalidad!: string;

  @Column({ name: 'nombre', type: 'varchar', length: 100, nullable: true })
  public nombre!: string | null;

  @Column({ name: 'objetivo_entrenamiento', type: 'varchar', length: 500, nullable: true })
  public objetivoEntrenamiento!: string | null;

  @Column({ name: 'preparacion_fisica', type: 'varchar', length: 1000, nullable: true })
  public preparacionFisica!: string | null;

  @Column({ name: 'fecha_inicio_propuesta', type: 'varchar', length: 10, nullable: true })
  public fechaInicioPropuesta!: string | null;

  @Column({ name: 'semanas', type: 'int', nullable: true })
  public semanas!: number | null;

  @Column({ name: 'fecha_inicio', type: 'varchar', length: 10, nullable: true })
  public fechaInicio!: string | null;

  @Column({ name: 'fecha_fin', type: 'varchar', length: 10, nullable: true })
  public fechaFin!: string | null;

  @Column({ name: 'revision', type: 'int', default: 1 })
  public revision!: number;

  @Column({ name: 'publicado_en', type: 'datetime', precision: 6, nullable: true })
  public publicadoEn!: Date | null;

  @CreateDateColumn({ name: 'creado_en', type: 'datetime', precision: 6 })
  public creadoEn!: Date;

  @UpdateDateColumn({ name: 'actualizado_en', type: 'datetime', precision: 6 })
  public actualizadoEn!: Date;
}
