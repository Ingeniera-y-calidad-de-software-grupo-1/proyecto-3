import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'ejercicios' })
@Index('idx_ejercicios_nombre_norm_id', ['nombreNormalizado', 'id'])
@Index('idx_ejercicios_grupo_nombre_norm_id', [
  'grupoMuscularNormalizado',
  'nombreNormalizado',
  'id',
])
export class EjercicioOrmEntity {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  public id!: string;

  @Column({ name: 'nombre', type: 'varchar', length: 100 })
  public nombre!: string;

  @Column({ name: 'nombre_normalizado', type: 'varchar', length: 100 })
  public nombreNormalizado!: string;

  @Column({ name: 'grupo_muscular', type: 'varchar', length: 100 })
  public grupoMuscular!: string;

  @Column({ name: 'grupo_muscular_normalizado', type: 'varchar', length: 100 })
  public grupoMuscularNormalizado!: string;

  @Column({ name: 'modalidad', type: 'varchar', length: 20 })
  public modalidad!: string;

  @Column({ name: 'admite_carga', type: 'tinyint', width: 1 })
  public admiteCarga!: boolean;

  @Column({ name: 'convencion_carga', type: 'varchar', length: 20, nullable: true })
  public convencionCarga!: string | null;

  @Column({ name: 'indicaciones', type: 'varchar', length: 1000, nullable: true })
  public indicaciones!: string | null;

  @Column({ name: 'video_id', type: 'varchar', length: 11, nullable: true })
  public videoId!: string | null;

  @Column({ name: 'activo', type: 'tinyint', width: 1, default: 1 })
  public activo!: boolean;

  @Column({ name: 'usado_en_plan_publicado', type: 'tinyint', width: 1, default: 0 })
  public usadoEnPlanPublicado!: boolean;

  @CreateDateColumn({ name: 'creado_en', type: 'datetime', precision: 6 })
  public creadoEn!: Date;

  @UpdateDateColumn({ name: 'actualizado_en', type: 'datetime', precision: 6 })
  public actualizadoEn!: Date;
}
