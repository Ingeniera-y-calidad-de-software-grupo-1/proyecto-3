import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ name: 'plan_semanas_prescripcion' })
@Index('uq_plan_semanas_plan_estructura_semana', ['planId', 'estructura', 'semana'], {
  unique: true,
})
export class PlanSemanaPrescripcionOrmEntity {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  public id!: string;

  @Column({ name: 'plan_id', type: 'varchar', length: 36 })
  public planId!: string;

  @Column({ name: 'estructura', type: 'varchar', length: 10 })
  public estructura!: string;

  @Column({ name: 'semana', type: 'int' })
  public semana!: number;

  @Column({ name: 'vueltas', type: 'int', nullable: true })
  public vueltas!: number | null;

  @Column({ name: 'repeticiones', type: 'int', nullable: true })
  public repeticiones!: number | null;

  @Column({ name: 'segundos', type: 'int', nullable: true })
  public segundos!: number | null;

  @Column({ name: 'rir_objetivo', type: 'int', nullable: true })
  public rirObjetivo!: number | null;
}
