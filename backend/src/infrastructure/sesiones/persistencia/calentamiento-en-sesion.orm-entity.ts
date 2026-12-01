import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ name: 'calentamiento_en_sesion' })
@Index('uq_calentamiento_sesion_orden', ['sesionId', 'orden'], { unique: true })
@Index('idx_calentamiento_sesion_ocurrencia', ['ocurrenciaPlanId'])
export class CalentamientoEnSesionOrmEntity {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  public id!: string;

  @Column({ name: 'sesion_id', type: 'varchar', length: 36 })
  public sesionId!: string;

  @Column({ name: 'ocurrencia_plan_id', type: 'varchar', length: 36 })
  public ocurrenciaPlanId!: string;

  @Column({ name: 'ejercicio_id', type: 'varchar', length: 36 })
  public ejercicioId!: string;

  @Column({ name: 'orden', type: 'int' })
  public orden!: number;

  @Column({ name: 'ficha_nombre', type: 'varchar', length: 100 })
  public fichaNombre!: string;

  @Column({ name: 'ficha_grupo_muscular', type: 'varchar', length: 100 })
  public fichaGrupoMuscular!: string;

  @Column({ name: 'ficha_modalidad', type: 'varchar', length: 20 })
  public fichaModalidad!: string;

  @Column({ name: 'ficha_admite_carga', type: 'tinyint', width: 1 })
  public fichaAdmiteCarga!: boolean;

  @Column({ name: 'ficha_convencion_carga', type: 'varchar', length: 20, nullable: true })
  public fichaConvencionCarga!: string | null;

  @Column({ name: 'ficha_indicaciones', type: 'varchar', length: 1000, nullable: true })
  public fichaIndicaciones!: string | null;

  @Column({ name: 'ficha_video_id', type: 'varchar', length: 11, nullable: true })
  public fichaVideoId!: string | null;

  @Column({ name: 'cantidad_series', type: 'int' })
  public cantidadSeries!: number;

  @Column({ name: 'repeticiones_prescritas', type: 'int', nullable: true })
  public repeticionesPrescritas!: number | null;

  @Column({ name: 'segundos_prescritos', type: 'int', nullable: true })
  public segundosPrescritos!: number | null;

  @Column({ name: 'nota_calentamiento', type: 'varchar', length: 500, nullable: true })
  public notaCalentamiento!: string | null;
}
