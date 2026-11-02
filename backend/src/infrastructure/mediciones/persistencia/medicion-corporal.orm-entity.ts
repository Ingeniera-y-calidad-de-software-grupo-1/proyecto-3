import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity({ name: 'mediciones_corporales' })
@Index('uq_mediciones_alumno_fecha', ['alumnoId', 'fecha'], { unique: true })
@Index('idx_mediciones_alumno_fecha_asc', ['alumnoId', 'fecha'])
export class MedicionCorporalOrmEntity {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  public id!: string;

  @Column({ name: 'alumno_id', type: 'varchar', length: 36 })
  public alumnoId!: string;

  @Column({ name: 'fecha', type: 'varchar', length: 10 })
  public fecha!: string;

  @Column({ name: 'peso_kg', type: 'decimal', precision: 5, scale: 2 })
  public pesoKg!: string | number;

  @CreateDateColumn({ name: 'creada_en', type: 'datetime', precision: 6 })
  public creadaEn!: Date;

  @UpdateDateColumn({ name: 'actualizada_en', type: 'datetime', precision: 6 })
  public actualizadaEn!: Date;
}
