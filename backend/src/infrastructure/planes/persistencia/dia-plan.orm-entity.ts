import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ name: 'dias_plan' })
@Index('uq_dias_plan_plan_orden', ['planId', 'orden'], { unique: true })
export class DiaPlanOrmEntity {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  public id!: string;

  @Column({ name: 'plan_id', type: 'varchar', length: 36 })
  public planId!: string;

  @Column({ name: 'orden', type: 'int' })
  public orden!: number;
}
