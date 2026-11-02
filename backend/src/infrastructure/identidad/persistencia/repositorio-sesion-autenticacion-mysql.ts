import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  DatosSesionAutenticacion,
  RepositorioSesionAutenticacion,
} from '../../../application/identidad/contratos/repositorio-sesion-autenticacion.interface';
import { SesionAutenticacionOrmEntity } from './sesion-autenticacion.orm-entity';

@Injectable()
export class RepositorioSesionAutenticacionMysql implements RepositorioSesionAutenticacion {
  constructor(
    @InjectRepository(SesionAutenticacionOrmEntity)
    private readonly ormRepo: Repository<SesionAutenticacionOrmEntity>,
  ) {}

  public async guardar(sesion: DatosSesionAutenticacion): Promise<void> {
    const entidad = this.ormRepo.create({
      id: sesion.id,
      cuentaId: sesion.cuentaId,
      tokenCsrf: sesion.tokenCsrf,
      creadaEn: sesion.creadaEn,
      expiraEn: sesion.expiraEn,
    });
    await this.ormRepo.insert(entidad);
  }

  public async buscarPorId(sesionId: string): Promise<DatosSesionAutenticacion | null> {
    const fila = await this.ormRepo.findOne({ where: { id: sesionId } });
    if (!fila) {
      return null;
    }
    return {
      id: fila.id,
      cuentaId: fila.cuentaId,
      tokenCsrf: fila.tokenCsrf,
      creadaEn: fila.creadaEn instanceof Date ? fila.creadaEn : new Date(fila.creadaEn),
      expiraEn: fila.expiraEn instanceof Date ? fila.expiraEn : new Date(fila.expiraEn),
    };
  }

  public async eliminarPorId(sesionId: string): Promise<void> {
    await this.ormRepo.delete({ id: sesionId });
  }

  public async eliminarPorCuentaId(cuentaId: string): Promise<void> {
    await this.ormRepo.delete({ cuentaId });
  }
}
