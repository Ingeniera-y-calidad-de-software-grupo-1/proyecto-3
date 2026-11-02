import { Column, Entity, Index, PrimaryColumn } from 'typeorm';

@Entity({ name: 'registros_reasignacion' })
@Index('IDX_registros_reasignacion_alumno_instante', ['alumnoId', 'instante'])
@Index('IDX_registros_reasignacion_instante', ['instante'])
export class RegistroReasignacionOrmEntity {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ name: 'alumno_id', type: 'varchar', length: 36 })
  alumnoId!: string;

  @Column({ name: 'profesor_origen_id', type: 'varchar', length: 36 })
  profesorOrigenId!: string;

  @Column({ name: 'profesor_destino_id', type: 'varchar', length: 36 })
  profesorDestinoId!: string;

  @Column({ name: 'administrador_id', type: 'varchar', length: 36 })
  administradorId!: string;

  @Column({ name: 'instante', type: 'datetime', precision: 3 })
  instante!: Date;
}
