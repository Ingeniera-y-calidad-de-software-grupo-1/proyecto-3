import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { ConvencionCarga } from '../../../domain/catalogo/convencion-carga.enum';
import { Ejercicio } from '../../../domain/catalogo/ejercicio.entity';
import { ModalidadEjercicio } from '../../../domain/catalogo/modalidad-ejercicio.enum';
import { normalizarTextoParaBusqueda } from '../../../domain/catalogo/normalizador-texto.util';
import { ReferenciaVideo } from '../../../domain/catalogo/referencia-video.vo';
import {
  FiltroCatalogoEjercicios,
  RepositorioEjercicio,
  VistaEjercicioCatalogo,
} from '../../../domain/catalogo/repositorio-ejercicio.interface';
import { EjercicioOrmEntity } from './ejercicio.orm-entity';

@Injectable()
export class RepositorioEjercicioMysql implements RepositorioEjercicio {
  private readonly repo: Repository<EjercicioOrmEntity>;

  constructor(
    @InjectRepository(EjercicioOrmEntity)
    repoOpcional: Repository<EjercicioOrmEntity>,
    manager?: EntityManager,
  ) {
    this.repo = manager ? manager.getRepository(EjercicioOrmEntity) : repoOpcional;
  }

  public async guardar(ejercicio: Ejercicio): Promise<void> {
    const entidad = this.repo.create({
      id: ejercicio.id,
      nombre: ejercicio.nombre,
      nombreNormalizado: ejercicio.nombreNormalizado,
      grupoMuscular: ejercicio.grupoMuscular,
      grupoMuscularNormalizado: ejercicio.grupoMuscularNormalizado,
      modalidad: ejercicio.modalidad,
      admiteCarga: ejercicio.admiteCarga,
      convencionCarga: ejercicio.convencionCarga,
      indicaciones: ejercicio.indicaciones,
      videoId: ejercicio.video ? ejercicio.video.videoId : null,
      activo: ejercicio.activo,
      usadoEnPlanPublicado: ejercicio.usadoEnPlanPublicado,
    });

    await this.repo.save(entidad);
  }

  public async buscarPorId(id: string): Promise<Ejercicio | null> {
    const fila = await this.repo.findOne({ where: { id } });
    if (!fila) {
      return null;
    }
    return this.mapearADominio(fila);
  }

  public async buscarCatalogo(
    filtro?: FiltroCatalogoEjercicios,
  ): Promise<VistaEjercicioCatalogo[]> {
    const qb = this.repo.createQueryBuilder('e');

    if (filtro?.soloActivos) {
      qb.andWhere('e.activo = :activo', { activo: true });
    }

    const busquedaNorm = normalizarTextoParaBusqueda(filtro?.busquedaNombre ?? '');
    if (busquedaNorm.length > 0) {
      const patronEscapado = this.escaparComodinesLike(busquedaNorm);
      qb.andWhere("e.nombre_normalizado LIKE :patron ESCAPE '\\\\'", {
        patron: `%${patronEscapado}%`,
      });
    }

    const grupoNorm = normalizarTextoParaBusqueda(filtro?.grupoMuscular ?? '');
    if (grupoNorm.length > 0) {
      qb.andWhere('e.grupo_muscular_normalizado = :grupoNorm', {
        grupoNorm,
      });
    }

    // Orden estable por nombre ascendente e ID ascendente (HU-03 / MCA-03.2)
    qb.orderBy('e.nombre', 'ASC').addOrderBy('e.id', 'ASC');

    const filas = await qb.getMany();
    return filas.map((fila) => this.mapearAVista(fila));
  }

  public async listarGruposMusculares(): Promise<string[]> {
    const filas = await this.repo
      .createQueryBuilder('e')
      .select('MIN(e.grupo_muscular)', 'grupoMuscular')
      .groupBy('e.grupo_muscular_normalizado')
      .orderBy('MIN(e.grupo_muscular)', 'ASC')
      .getRawMany<{ grupoMuscular: string }>();

    return filas.map((f) => f.grupoMuscular).filter((g): g is string => Boolean(g));
  }

  private escaparComodinesLike(texto: string): string {
    return texto.replace(/[\\%_]/g, '\\$&');
  }

  private mapearADominio(fila: EjercicioOrmEntity): Ejercicio {
    const video = ReferenciaVideo.desdeIdPersistido(fila.videoId);
    return Ejercicio.reconstruir({
      id: fila.id,
      nombre: fila.nombre,
      grupoMuscular: fila.grupoMuscular,
      modalidad: fila.modalidad as ModalidadEjercicio,
      admiteCarga: Boolean(fila.admiteCarga),
      convencionCarga: (fila.convencionCarga as ConvencionCarga | null) ?? null,
      indicaciones: fila.indicaciones ?? null,
      video,
      activo: Boolean(fila.activo),
      usadoEnPlanPublicado: Boolean(fila.usadoEnPlanPublicado),
    });
  }

  private mapearAVista(fila: EjercicioOrmEntity): VistaEjercicioCatalogo {
    const refVideo = ReferenciaVideo.desdeIdPersistido(fila.videoId);
    return {
      id: fila.id,
      nombre: fila.nombre,
      grupoMuscular: fila.grupoMuscular,
      modalidad: fila.modalidad as ModalidadEjercicio,
      admiteCarga: Boolean(fila.admiteCarga),
      convencionCarga: (fila.convencionCarga as ConvencionCarga | null) ?? null,
      indicaciones: fila.indicaciones ?? null,
      videoId: refVideo ? refVideo.videoId : null,
      videoUrlEmbed: refVideo ? refVideo.urlEmbed : null,
      videoUrlExterna: refVideo ? refVideo.urlCanonicaWatch : null,
      activo: Boolean(fila.activo),
      usadoEnPlanPublicado: Boolean(fila.usadoEnPlanPublicado),
    };
  }
}
