import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CorreoElectronico } from '../../../domain/identidad/correo-electronico.vo';
import { Cuenta } from '../../../domain/identidad/cuenta.entity';
import { ErrorDominioIdentidad } from '../../../domain/identidad/errores-identidad';
import { RepositorioCuenta } from '../../../domain/identidad/repositorio-cuenta.interface';
import { RolCuenta } from '../../../domain/identidad/rol-cuenta.enum';
import { CuentaOrmEntity } from './cuenta.orm-entity';

@Injectable()
export class RepositorioCuentaMysql implements RepositorioCuenta {
  constructor(
    @InjectRepository(CuentaOrmEntity)
    private readonly ormRepo: Repository<CuentaOrmEntity>,
  ) {}

  public async buscarPorId(id: string): Promise<Cuenta | null> {
    const fila = await this.ormRepo.findOne({ where: { id } });
    return fila ? this.aDominio(fila) : null;
  }

  public async buscarPorCorreo(correo: CorreoElectronico): Promise<Cuenta | null> {
    const fila = await this.ormRepo.findOne({
      where: { correoNormalizado: correo.valor },
    });
    return fila ? this.aDominio(fila) : null;
  }

  public async buscarAdministradorInicial(): Promise<Cuenta | null> {
    const fila = await this.ormRepo.findOne({
      where: { esAdministradorInicial: true },
    });
    return fila ? this.aDominio(fila) : null;
  }

  public async listarProfesores(): Promise<Cuenta[]> {
    const filas = await this.ormRepo.find({
      where: { rol: RolCuenta.PROFESOR },
      order: { nombre: 'ASC', id: 'ASC' },
    });
    return filas.map((fila) => this.aDominio(fila));
  }

  public async guardarNuevaConCredencial(cuenta: Cuenta, hashContrasena: string): Promise<void> {
    const ahora = new Date();
    const entidadOrm = this.ormRepo.create({
      id: cuenta.id,
      nombre: cuenta.nombre,
      correoNormalizado: cuenta.correo.valor,
      hashContrasena,
      rol: cuenta.rol,
      estado: cuenta.estado,
      esAdministradorInicial: cuenta.esAdministradorInicial,
      creadaEn: ahora,
      actualizadaEn: ahora,
    });

    try {
      await this.ormRepo.insert(entidadOrm);
    } catch (error) {
      if (this.esViolacionUnicidad(error)) {
        throw new ErrorDominioIdentidad(
          'CORREO_DUPLICADO',
          'El correo electrónico ya está registrado en otra cuenta.',
        );
      }
      throw error;
    }
  }

  public async actualizarIdentidad(cuenta: Cuenta): Promise<void> {
    try {
      await this.ormRepo.update(
        { id: cuenta.id },
        {
          nombre: cuenta.nombre,
          correoNormalizado: cuenta.correo.valor,
          actualizadaEn: new Date(),
        },
      );
    } catch (error) {
      if (this.esViolacionUnicidad(error)) {
        throw new ErrorDominioIdentidad(
          'CORREO_DUPLICADO',
          'El correo electrónico ya está registrado en otra cuenta.',
        );
      }
      throw error;
    }
  }

  public async actualizarEstado(cuenta: Cuenta): Promise<void> {
    await this.ormRepo.update(
      { id: cuenta.id },
      {
        estado: cuenta.estado,
        actualizadaEn: new Date(),
      },
    );
  }

  public async obtenerHashContrasena(cuentaId: string): Promise<string | null> {
    const fila = await this.ormRepo.findOne({
      where: { id: cuentaId },
      select: ['id', 'hashContrasena'],
    });
    return fila ? fila.hashContrasena : null;
  }

  public async actualizarHashContrasena(cuentaId: string, nuevoHash: string): Promise<void> {
    await this.ormRepo.update(
      { id: cuentaId },
      {
        hashContrasena: nuevoHash,
        actualizadaEn: new Date(),
      },
    );
  }

  private aDominio(fila: CuentaOrmEntity): Cuenta {
    return Cuenta.reconstruir({
      id: fila.id,
      nombre: fila.nombre,
      correo: fila.correoNormalizado,
      rol: fila.rol,
      estado: fila.estado,
      esAdministradorInicial: Boolean(fila.esAdministradorInicial),
    });
  }

  private esViolacionUnicidad(error: unknown): boolean {
    if (error instanceof QueryFailedError) {
      const driverError = error.driverError as { code?: string; errno?: number } | undefined;
      return driverError?.code === 'ER_DUP_ENTRY' || driverError?.errno === 1062;
    }
    return false;
  }
}
