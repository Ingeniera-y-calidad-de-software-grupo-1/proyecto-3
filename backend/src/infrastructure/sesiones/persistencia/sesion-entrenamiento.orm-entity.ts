import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ name: 'sesiones_entrenamiento' })
@Index('idx_sesiones_alumno_iniciada', ['alumnoId', 'iniciadaEn'])
@Index('idx_sesiones_alumno_estado', ['alumnoId', 'estado'])
export class SesionEntrenamientoOrmEntity {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  public id!: string;

  @Column({ name: 'alumno_id', type: 'varchar', length: 36 })
  public alumnoId!: string;

  @Column({ name: 'plan_id', type: 'varchar', length: 36 })
  public planId!: string;

  @Column({ name: 'version_plan', type: 'int' })
  public versionPlan!: number;

  @Column({ name: 'nombre_plan', type: 'varchar', length: 100 })
  public nombrePlan!: string;

  @Column({ name: 'dia_plan_id', type: 'varchar', length: 36 })
  public diaPlanId!: string;

  @Column({ name: 'orden_dia', type: 'int' })
  public ordenDia!: number;

  @Column({ name: 'nombre_dia', type: 'varchar', length: 100 })
  public nombreDia!: string;

  @Column({ name: 'estado', type: 'varchar', length: 20 })
  public estado!: string;

  @Column({ name: 'modalidad', type: 'varchar', length: 30, default: 'INDIVIDUAL' })
  public modalidad!: string;

  @Column({ name: 'semana_seleccionada', type: 'int', nullable: true })
  public semanaSeleccionada!: number | null;

  @Column({ name: 'revision', type: 'int', default: 1 })
  public revision!: number;

  @Column({ name: 'motivo_cancelacion', type: 'varchar', length: 500, nullable: true })
  public motivoCancelacion!: string | null;

  @Column({ name: 'wellness_fatiga', type: 'int', nullable: true })
  public wellnessFatiga!: number | null;

  @Column({ name: 'wellness_calidad_sueno', type: 'int', nullable: true })
  public wellnessCalidadSueno!: number | null;

  @Column({ name: 'wellness_dolor_muscular', type: 'int', nullable: true })
  public wellnessDolorMuscular!: number | null;

  @Column({ name: 'wellness_nivel_estres', type: 'int', nullable: true })
  public wellnessNivelEstres!: number | null;

  @Column({ name: 'wellness_estado_animico', type: 'int', nullable: true })
  public wellnessEstadoAnimico!: number | null;

  @Column({ name: 'wellness_puntaje_total', type: 'int', nullable: true })
  public wellnessPuntajeTotal!: number | null;

  @Column({ name: 'wellness_promedio', type: 'decimal', precision: 4, scale: 2, nullable: true })
  public wellnessPromedio!: number | null;

  @Column({ name: 'wellness_nivel_alerta', type: 'varchar', length: 10, nullable: true })
  public wellnessNivelAlerta!: string | null;

  @Column({ name: 'wellness_registrada_en', type: 'datetime', precision: 6, nullable: true })
  public wellnessRegistradaEn!: Date | null;

  @Column({ name: 'iniciada_en', type: 'datetime', precision: 6 })
  public iniciadaEn!: Date;

  @Column({ name: 'actualizada_en', type: 'datetime', precision: 6 })
  public actualizadaEn!: Date;

  @Column({ name: 'cerrada_en', type: 'datetime', precision: 6, nullable: true })
  public cerradaEn!: Date | null;
}
