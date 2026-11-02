import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, QueryFailedError, Repository } from 'typeorm';
import { MedicionCorporal } from '../../../domain/mediciones/medicion-corporal.entity';
import { ErrorDominioMedicion } from '../../../domain/mediciones/errores-medicion';
import { PesoCorporalKg } from '../../../domain/mediciones/peso-corporal-kg.vo';
import {
  FiltroPeriodoMediciones,
  RepositorioMedicion,
} from '../../../domain/mediciones/repositorio-medicion.interface';
import { MedicionCorporalOrmEntity } from './medicion-corporal.orm-entity';

@Injectable()
export class RepositorioMedicionMysql implements RepositorioMedicion {
  private readonly repo: Repository<MedicionCorporalOrmEntity>;

  constructor(
    @InjectRepository(MedicionCorporalOrmEntity)
    repoOpcional: Repository<MedicionCorporalOrmEntity>,
    manager?: EntityManager,
  ) {
    this.repo = manager ? manager.getRepository(MedicionCorporalOrmEntity) : repoOpcional;
  }

  public async guardar(medicion: MedicionCorporal): Promise<void> {
    const entidad = this.repo.create({
      id: medicion.id,
      alumnoId: medicion.alumnoId,
      fecha: medicion.fecha,
      pesoKg: medicion.peso.toFixed(2),
      creadaEn: medicion.creadaEn,
      actualizadaEn: medicion.actualizadaEn,
    });

    try {
      await this.repo.save(entidad);
    } catch (error) {
      if (this.esViolacionUnicidad(error)) {
        throw new ErrorDominioMedicion(
          'MEDICION_DUPLICADA',
          `Ya existe una medición de peso registrada para la fecha ${medicion.fecha}. Puede editar la existente.`,
        );
      }
      throw error;
    }
  }

  private esViolacionUnicidad(error: unknown): boolean {
    if (error instanceof QueryFailedError) {
      const driverError = error.driverError as { code?: string; errno?: number } | undefined;
      return driverError?.code === 'ER_DUP_ENTRY' || driverError?.errno === 1062;
    }
    return false;
  }

  public async buscarPorId(id: string): Promise<MedicionCorporal | null> {
    const fila = await this.repo.findOne({ where: { id } });
    if (!fila) {
      return null;
    }
    return this.mapearADominio(fila);
  }

  public async buscarPorAlumnoYFecha(
    alumnoId: string,
    fecha: string,
  ): Promise<MedicionCorporal | null> {
    const fila = await this.repo.findOne({ where: { alumnoId, fecha } });
    if (!fila) {
      return null;
    }
    return this.mapearADominio(fila);
  }

  public async listarPorAlumnoYPeriodo(
    filtro: FiltroPeriodoMediciones,
  ): Promise<MedicionCorporal[]> {
    const qb = this.repo
      .createQueryBuilder('m')
      .where('m.alumnoId = :alumnoId', { alumnoId: filtro.alumnoId });

    if (filtro.inicio) {
      qb.andWhere('m.fecha >= :inicio', { inicio: filtro.inicio });
    }
    if (filtro.fin) {
      qb.andWhere('m.fecha <= :fin', { fin: filtro.fin });
    }

    qb.orderBy('m.fecha', 'ASC').addOrderBy('m.id', 'ASC');

    const filas = await qb.getMany();
    return filas.map((f) => this.mapearADominio(f));
  }

  public async eliminar(id: string): Promise<void> {
    await this.repo.delete({ id });
  }

  public async contarPorAlumnoYFecha(
    alumnoId: string,
    fecha: string,
    excluirId?: string,
  ): Promise<number> {
    const qb = this.repo
      .createQueryBuilder('m')
      .where('m.alumnoId = :alumnoId', { alumnoId })
      .andWhere('m.fecha = :fecha', { fecha });

    if (excluirId) {
      qb.andWhere('m.id != :excluirId', { excluirId });
    }

    return await qb.getCount();
  }

  private mapearADominio(fila: MedicionCorporalOrmEntity): MedicionCorporal {
    return MedicionCorporal.reconstruir({
      id: fila.id,
      alumnoId: fila.alumnoId,
      fecha: fila.fecha,
      peso: PesoCorporalKg.crear(Number(fila.pesoKg)),
      creadaEn: new Date(fila.creadaEn),
      actualizadaEn: new Date(fila.actualizadaEn),
    });
  }
}
