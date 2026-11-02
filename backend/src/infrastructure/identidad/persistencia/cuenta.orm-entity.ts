import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import { EstadoCuenta } from '../../../domain/identidad/estado-cuenta.enum';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';

@Entity({ name: 'cuentas' })
@Index('UQ_cuentas_correo_normalizado', ['correoNormalizado'], { unique: true })
export class CuentaOrmEntity {
  @PrimaryColumn({ type: 'varchar', length: 36 })
  id!: string;

  @Column({ name: 'nombre', type: 'varchar', length: 100 })
  nombre!: string;

  @Column({ name: 'correo_normalizado', type: 'varchar', length: 254 })
  correoNormalizado!: string;

  @Column({ name: 'hash_contrasena', type: 'varchar', length: 255 })
  hashContrasena!: string;

  @Column({ name: 'rol', type: 'varchar', length: 20 })
  rol!: RolCuenta;

  @Column({ name: 'estado', type: 'varchar', length: 20 })
  estado!: EstadoCuenta;

  @Column({ name: 'es_administrador_inicial', type: 'boolean', default: false })
  esAdministradorInicial!: boolean;

  @Column({ name: 'creada_en', type: 'datetime' })
  creadaEn!: Date;

  @Column({ name: 'actualizada_en', type: 'datetime' })
  actualizadaEn!: Date;
}
