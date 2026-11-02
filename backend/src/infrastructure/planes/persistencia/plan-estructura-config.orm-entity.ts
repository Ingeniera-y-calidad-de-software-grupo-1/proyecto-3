import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ name: 'plan_estructuras_config' })
@Index('uq_plan_estructuras_plan_estructura', ['planId', 'estructura'], {
  unique: true,
})
export class PlanEstructuraConfigOrmEntity {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  public id!: string;

  @Column({ name: 'plan_id', type: 'varchar', length: 36 })
  public planId!: string;

  @Column({ name: 'estructura', type: 'varchar', length: 10 })
  public estructura!: string;

  @Column({ name: 'micropausa_segundos', type: 'int', nullable: true })
  public micropausaSegundos!: number | null;

  @Column({ name: 'macropausa_segundos', type: 'int', nullable: true })
  public macropausaSegundos!: number | null;
}
