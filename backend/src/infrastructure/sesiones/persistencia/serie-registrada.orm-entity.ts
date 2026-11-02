import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ name: 'series_registradas' })
@Index('uq_series_ejercicio_ordinal', ['ejercicioEnSesionId', 'ordinal'], { unique: true })
export class SerieRegistradaOrmEntity {
  @PrimaryColumn({ name: 'ejercicio_en_sesion_id', type: 'varchar', length: 36 })
  public ejercicioEnSesionId!: string;

  @PrimaryColumn({ name: 'ordinal', type: 'int' })
  public ordinal!: number;

  @Column({ name: 'estado', type: 'varchar', length: 20 })
  public estado!: string;

  @Column({ name: 'cumplio_objetivo', type: 'tinyint', width: 1, nullable: true })
  public cumplioObjetivo!: boolean | null;

  @Column({
    name: 'carga_utilizada_kg',
    type: 'decimal',
    precision: 8,
    scale: 2,
    nullable: true,
  })
  public cargaUtilizadaKg!: string | null;

  @Column({ name: 'motivo_omision', type: 'varchar', length: 500, nullable: true })
  public motivoOmision!: string | null;
}
