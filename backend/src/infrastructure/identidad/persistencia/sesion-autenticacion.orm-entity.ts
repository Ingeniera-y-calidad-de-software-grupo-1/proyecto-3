import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ name: 'sesiones_autenticacion' })
@Index('IDX_sesiones_autenticacion_cuenta_id', ['cuentaId'])
export class SesionAutenticacionOrmEntity {
  @PrimaryColumn({ type: 'varchar', length: 128 })
  id!: string;

  @Column({ name: 'cuenta_id', type: 'varchar', length: 36 })
  cuentaId!: string;

  @Column({ name: 'token_csrf', type: 'varchar', length: 128 })
  tokenCsrf!: string;

  @Column({ name: 'creada_en', type: 'datetime' })
  creadaEn!: Date;

  @Column({ name: 'expira_en', type: 'datetime' })
  expiraEn!: Date;
}
