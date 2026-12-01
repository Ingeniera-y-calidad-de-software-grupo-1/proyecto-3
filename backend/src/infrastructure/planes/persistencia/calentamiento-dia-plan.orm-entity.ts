import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ name: 'calentamiento_dia_plan' })
@Index('uq_calentamiento_dia_plan_orden', ['diaPlanId', 'orden'], { unique: true })
@Index('idx_calentamiento_dia_plan_ejercicio', ['ejercicioId'])
export class CalentamientoDiaPlanOrmEntity {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  public id!: string;

  @Column({ name: 'dia_plan_id', type: 'varchar', length: 36 })
  public diaPlanId!: string;

  @Column({ name: 'ejercicio_id', type: 'varchar', length: 36 })
  public ejercicioId!: string;

  @Column({ name: 'orden', type: 'int' })
  public orden!: number;

  @Column({ name: 'modalidad_referencia', type: 'varchar', length: 20 })
  public modalidadReferencia!: string;

  @Column({ name: 'admite_carga_referencia', type: 'tinyint', width: 1 })
  public admiteCargaReferencia!: boolean;

  @Column({ name: 'convencion_carga_referencia', type: 'varchar', length: 20, nullable: true })
  public convencionCargaReferencia!: string | null;

  @Column({ name: 'cantidad_series', type: 'int', nullable: true })
  public cantidadSeries!: number | null;

  @Column({ name: 'repeticiones_prescritas', type: 'int', nullable: true })
  public repeticionesPrescritas!: number | null;

  @Column({ name: 'segundos_prescritos', type: 'int', nullable: true })
  public segundosPrescritos!: number | null;

  @Column({ name: 'nota_calentamiento', type: 'varchar', length: 500, nullable: true })
  public notaCalentamiento!: string | null;

  // Snapshot inmutable FichaEjercicio copiado al publicar
  @Column({ name: 'ficha_nombre', type: 'varchar', length: 100, nullable: true })
  public fichaNombre!: string | null;

  @Column({ name: 'ficha_grupo_muscular', type: 'varchar', length: 100, nullable: true })
  public fichaGrupoMuscular!: string | null;

  @Column({ name: 'ficha_modalidad', type: 'varchar', length: 20, nullable: true })
  public fichaModalidad!: string | null;

  @Column({ name: 'ficha_admite_carga', type: 'tinyint', width: 1, nullable: true })
  public fichaAdmiteCarga!: boolean | null;

  @Column({ name: 'ficha_convencion_carga', type: 'varchar', length: 20, nullable: true })
  public fichaConvencionCarga!: string | null;

  @Column({ name: 'ficha_indicaciones', type: 'varchar', length: 1000, nullable: true })
  public fichaIndicaciones!: string | null;

  @Column({ name: 'ficha_video_id', type: 'varchar', length: 11, nullable: true })
  public fichaVideoId!: string | null;
}
